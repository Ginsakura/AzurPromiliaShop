#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
build.py —— 把 data/*.csv 编译成页面可用的数据文件。

产出：
  data/shop-data.js  供 index.html 直接 <script> 引入（file:// 双击也能跑）
  data/shop-data.json 供其它脚本/服务使用
  shop.db            SQLite 数据库，便于用 SQL 查询/二次分析

用法：
  python build.py            # 校验 + 生成全部产物
  python build.py --check    # 只校验，不写文件
"""
from __future__ import annotations

import argparse
import csv
import json
import sqlite3
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
AVATAR_DIR = DATA / "avatars"

VALID_CATEGORIES = {"原材料", "半成品", "成品"}
VALID_BASIS = {"原价", "涨后", "未知"}
VALID_CONFIDENCE = {"高", "中", "低"}
SATIETY_GROUPS = {"料理", "食材", "药材"}


def log(msg: str) -> None:
    print(msg)


def read_csv(path: Path) -> list[dict]:
    if not path.exists():
        raise SystemExit(f"缺少数据文件：{path}")
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    return [{k.strip(): (v.strip() if isinstance(v, str) else v) for k, v in row.items()} for row in rows]


def to_number(value: str | None):
    if value is None:
        return None
    value = value.strip().replace(",", "")
    if value == "" or value in {"-", "?", "未知"}:
        return None
    try:
        num = float(value)
    except ValueError:
        return None
    return int(num) if num.is_integer() else round(num, 2)


def load_avatars() -> dict[str, str]:
    """物品贴图：data/avatars/<名字>.png（由 tools/make_avatars.py 生成）。"""
    if not AVATAR_DIR.exists():
        return {}
    return {p.stem: f"data/avatars/{p.name}" for p in sorted(AVATAR_DIR.glob("*.png"))}


def attach_avatars(items: list[dict], strip_tier) -> int:
    """给每个物品挂上贴图路径：先同名，再同族（去星级前缀），最后别名。"""
    avatars = load_avatars()
    if not avatars:
        return 0
    by_family = {}
    for name, url in avatars.items():
        by_family.setdefault(strip_tier(name), url)
    hit = 0
    for it in items:
        url = (avatars.get(it["name"])
               or by_family.get(strip_tier(it["name"]))
               or next((avatars[a] for a in it["alias"] if a in avatars), None))
        it["icon"] = url
        hit += int(url is not None)
    return hit


def load(config_path: Path):
    config = json.loads(config_path.read_text(encoding="utf-8-sig"))
    star_path = DATA / "star_rates.json"
    if star_path.exists():
        star = json.loads(star_path.read_text(encoding="utf-8-sig"))
        config["star_rates"] = star.get("rates", {})
        config["star_override"] = star.get("override", {})
    raw_items = read_csv(DATA / "items.csv")
    raw_recipes = read_csv(DATA / "recipes.csv")

    items, errors, warnings = [], [], []
    seen = set()
    for i, row in enumerate(raw_items, start=2):
        name = row.get("name", "")
        if not name:
            errors.append(f"items.csv 第 {i} 行：name 为空")
            continue
        if name in seen:
            errors.append(f"items.csv 第 {i} 行：物品重名「{name}」")
            continue
        seen.add(name)

        category = row.get("category", "") or "原材料"
        if category not in VALID_CATEGORIES:
            warnings.append(f"「{name}」category「{category}」不在 {'/'.join(sorted(VALID_CATEGORIES))} 内")
        basis = row.get("price_basis", "") or "未知"
        if basis not in VALID_BASIS:
            warnings.append(f"「{name}」price_basis「{basis}」非法，按「未知」处理")
            basis = "未知"
        conf = row.get("confidence", "") or "中"
        if conf not in VALID_CONFIDENCE:
            conf = "中"

        price = to_number(row.get("price"))
        if price is None:
            if basis != "未知":
                warnings.append(f"「{name}」有价格口径「{basis}」但没有价格，已按未知处理")
            basis = "未知"
        elif basis == "未知":
            basis = "原价"
        if price is not None and price <= 0:
            warnings.append(f"「{name}」价格 {price} 非正数")
            price, basis = None, "未知"

        group = row.get("group", "") or "未分类"
        satiety_raw = (row.get("satiety") or "").strip()
        satiety = to_number(satiety_raw)
        if satiety is None and satiety_raw not in {"", "-", "?", "未知"}:
            warnings.append(f"「{name}」satiety「{satiety_raw}」非法，按缺失处理")
        elif satiety is not None and group not in SATIETY_GROUPS:
            warnings.append(f"「{name}」group「{group}」不在饱食度允许清单（料理/食材/药材）内，satiety 按缺失处理")
            satiety = None
        elif satiety is not None and (not isinstance(satiety, int) or satiety < 0):
            warnings.append(f"「{name}」satiety {satiety} 不是非负整数（0 合法），按缺失处理")
            satiety = None

        items.append({
            "name": name,
            "category": category,
            "tier": int(to_number(row.get("tier")) or 0),
            "group": group,
            "station": row.get("station", "") or "",
            "kind": row.get("kind", "") or "",
            "satiety": satiety,
            "price": price,
            "basis": basis,
            "confidence": conf,
            "source": row.get("source", ""),
            "alias": [a for a in str(row.get("alias", "")).replace("、", ";").replace(",", ";").split(";") if a.strip()],
            "note": row.get("note", ""),
        })

    names = {it["name"] for it in items}
    tier_prefixes = config.get("tier_prefixes", ["普通", "优质", "卓越", "稀有"])

    def strip_tier(n: str) -> str:
        for t in tier_prefixes:
            if n.startswith(t) and len(n) > len(t):
                return n[len(t):]
        return n

    families = {strip_tier(n) for n in names}
    recipes, pair_seen = [], set()
    for i, row in enumerate(raw_recipes, start=2):
        product = row.get("product", "")
        ingredient = row.get("ingredient", "")
        qty = to_number(row.get("qty"))
        if not product or not ingredient:
            errors.append(f"recipes.csv 第 {i} 行：product/ingredient 为空")
            continue
        if product not in names:
            errors.append(f"recipes.csv 第 {i} 行：产物「{product}」不在 items.csv")
            continue
        if ingredient not in names and strip_tier(ingredient) not in families:
            warnings.append(f"recipes.csv 第 {i} 行：材料「{ingredient}」不在 items.csv（成本会算不全）")
        if qty is None or qty <= 0:
            errors.append(f"recipes.csv 第 {i} 行：{product} <- {ingredient} 的 qty 非法（{row.get('qty')!r}）")
            continue
        key = (product, ingredient)
        if key in pair_seen:
            errors.append(f"recipes.csv 第 {i} 行：重复配方项 {product} <- {ingredient}")
            continue
        pair_seen.add(key)
        conf = row.get("confidence", "") or "中"
        recipes.append({
            "product": product,
            "ingredient": ingredient,
            "qty": qty,
            "confidence": conf if conf in VALID_CONFIDENCE else "中",
            "note": row.get("note", ""),
        })

    attach_avatars(items, strip_tier)

    # 环检测
    graph: dict[str, list[str]] = {}
    for r in recipes:
        graph.setdefault(r["product"], []).append(r["ingredient"])
    state: dict[str, int] = {}
    cycles: list[list[str]] = []

    def walk(node: str, stack: list[str]) -> None:
        state[node] = 1
        stack.append(node)
        for nxt in graph.get(node, []):
            if state.get(nxt) == 1:
                cycles.append(stack[stack.index(nxt):] + [nxt])
            elif state.get(nxt, 0) == 0:
                walk(nxt, stack)
        stack.pop()
        state[node] = 2

    for node in list(graph):
        if state.get(node, 0) == 0:
            walk(node, [])
    for cyc in cycles:
        errors.append("配方存在环路：" + " -> ".join(cyc))

    # 覆盖度提示（同族任一变体有配方即算覆盖，引擎会按族继承）
    crafted = {r["product"] for r in recipes}
    crafted_fams = {strip_tier(p) for p in crafted}
    for it in items:
        if it["category"] in {"半成品", "成品"} and it["name"] not in crafted \
                and strip_tier(it["name"]) not in crafted_fams:
            warnings.append(f"「{it['name']}」是{it['category']}但缺配方（无法计算成本）")
        if it["price"] is None:
            warnings.append(f"「{it['name']}」缺价格")

    return config, items, recipes, errors, warnings


def write_js(payload: dict, path: Path) -> None:
    body = json.dumps(payload, ensure_ascii=False, indent=2)
    path.write_text(
        "/* 由 build.py 自动生成，请勿手改；改数据请编辑 data/items.csv、data/recipes.csv */\n"
        ";(function (root, factory) {\n"
        "  if (typeof module === 'object' && module.exports) module.exports = factory();\n"
        "  else { root.SHOP_DATA = factory(); }\n"
        "})(typeof globalThis !== 'undefined' ? globalThis : this, function () {\n"
        f"  return {body};\n"
        "});\n",
        encoding="utf-8",
    )


def write_db(payload: dict, path: Path) -> None:
    if path.exists():
        path.unlink()
    con = sqlite3.connect(path)
    cur = con.cursor()
    cur.executescript(
        """
        CREATE TABLE items (
            name        TEXT PRIMARY KEY,
            category    TEXT NOT NULL,
            tier        INTEGER NOT NULL DEFAULT 0,
            grp         TEXT,
            station     TEXT,
            kind        TEXT,
            satiety     INTEGER,
            price       REAL,
            price_basis TEXT,
            confidence  TEXT,
            source      TEXT,
            alias       TEXT,
            note        TEXT,
            icon        TEXT
        );
        CREATE TABLE recipes (
            product    TEXT NOT NULL,
            ingredient TEXT NOT NULL,
            qty        REAL NOT NULL,
            confidence TEXT,
            note       TEXT,
            PRIMARY KEY (product, ingredient)
        );
        CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);
        """
    )
    for it in payload["items"]:
        cur.execute(
            "INSERT INTO items(name,category,tier,grp,station,kind,satiety,price,price_basis,confidence,source,alias,note,icon)"
            " VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (it["name"], it["category"], it["tier"], it["group"], it.get("station", ""), it.get("kind", ""),
             it.get("satiety"),
             it["price"], it["basis"], it["confidence"], it["source"], "、".join(it["alias"]), it["note"], it.get("icon")),
        )
    for r in payload["recipes"]:
        cur.execute(
            "INSERT INTO recipes(product,ingredient,qty,confidence,note) VALUES(?,?,?,?,?)",
            (r["product"], r["ingredient"], r["qty"], r["confidence"], r["note"]),
        )
    cur.executemany("INSERT INTO meta(key,value) VALUES(?,?)", [
        ("built_at", payload["meta"]["builtAt"]),
        ("rise_rate", str(payload["config"]["riseRate"])),
        ("item_count", str(len(payload["items"]))),
        ("recipe_count", str(len(payload["recipes"]))),
        ("warnings", json.dumps(payload["meta"]["warnings"], ensure_ascii=False)),
    ])
    cur.executescript(
        """
        CREATE VIEW v_recipe AS
        SELECT r.product,
               p.category  AS product_category,
               r.ingredient,
               i.category  AS ingredient_category,
               r.qty,
               i.price     AS ingredient_price,
               i.price_basis,
               ROUND(r.qty * COALESCE(i.price, 0), 2) AS line_cost
        FROM recipes r
        LEFT JOIN items p ON p.name = r.product
        LEFT JOIN items i ON i.name = r.ingredient;
        """
    )
    con.commit()
    con.close()


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8-sig", errors="replace")
    except Exception:
        pass

    ap = argparse.ArgumentParser(description="把 CSV 数据编译成 shop.db / shop-data.js")
    ap.add_argument("--check", action="store_true", help="只校验，不写产物")
    args = ap.parse_args()

    config, items, recipes, errors, warnings = load(DATA / "config.json")

    log("=" * 64)
    log(f"物品 {len(items)} 条 | 配方项 {len(recipes)} 条")
    by_cat: dict[str, int] = {}
    for it in items:
        by_cat[it["category"]] = by_cat.get(it["category"], 0) + 1
    log("分类：" + "  ".join(f"{k} {v}" for k, v in by_cat.items()))
    missing_price = [it["name"] for it in items if it["price"] is None]
    no_recipe = [it["name"] for it in items
                 if it["category"] in {"半成品", "成品"} and it["name"] not in {r["product"] for r in recipes}]
    log(f"缺价格 {len(missing_price)} 条 | 缺配方 {len(no_recipe)} 条")
    with_icon = sum(1 for it in items if it.get("icon"))
    no_icon = [it["name"] for it in items if not it.get("icon")]
    log(f"有贴图 {with_icon} 条 | 无贴图 {len(no_icon)} 条"
        + (f"：{'、'.join(no_icon)}" if no_icon else ""))
    low = [it["name"] for it in items if it["confidence"] == "低"]
    log(f"低置信条目 {len(low)} 条：{'、'.join(low) if low else '无'}")

    for w in warnings:
        log(f"[WARN] {w}")
    for e in errors:
        log(f"[ERROR] {e}")

    if errors:
        log(f"\n校验失败：{len(errors)} 个错误，未生成产物。")
        return 1

    payload = {
        "meta": {
            "builtAt": datetime.now().strftime("%Y-%m-%d %H:%M"),
            "source": "data/items.csv + data/recipes.csv",
            "itemCount": len(items),
            "recipeCount": len(recipes),
            "warnings": warnings,
        },
        "config": {
            "title": config.get("title", "集市利润台"),
            "subtitle": config.get("subtitle", ""),
            "riseRate": float(config.get("rise_rate", 0.35)),
            "defaultRisenGroups": config.get("default_risen_groups", []),
            "presets": config.get("presets", []),
            "starRates": config.get("star_rates", {"1": 1.0, "2": 1.25, "3": 1.5, "4": 2.0, "5": 2.5}),
            "starOverride": config.get("star_override", {}),
            "tierPrefixes": config.get("tier_prefixes", ["普通", "优质", "卓越"]),
            "rise": config.get("rise", {}) or {},
        },
        "items": items,
        "recipes": recipes,
    }

    if args.check:
        log("\n[OK] 校验通过（--check 模式，未写产物）")
        return 0

    write_js(payload, DATA / "shop-data.js")
    (DATA / "shop-data.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    write_db(payload, ROOT / "shop.db")
    log("\n产物：")
    log(f"  {DATA / 'shop-data.js'}")
    log(f"  {DATA / 'shop-data.json'}")
    log(f"  {ROOT / 'shop.db'}")
    log(f"\n[OK] 生成完成（{len(warnings)} 条提醒）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
