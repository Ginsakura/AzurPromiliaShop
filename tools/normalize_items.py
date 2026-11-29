# -*- coding: utf-8 -*-
"""normalize_items.py —— 按「配方里扮演的角色」修正物品类别，并按工位给成品分组。

    python tools/normalize_items.py            # 只看报告
    python tools/normalize_items.py --apply

规则：
  既当产物又当材料 -> 半成品；只当产物 -> 成品；只当材料 -> 原材料；都没有 -> 保持原样。
分组：
  产物的 group 改成产线名（烹饪 / 纺织 / 制革 / 手工 / 磨坊 / 熔炉），原料不动。
"""
from __future__ import annotations

import argparse
import collections
import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
TIERS = ("普通", "优质", "卓越", "完美", "臻品")
STATION = {
    "cooking": "烹饪", "Textiles": "纺织", "Leather": "制革",
    "worktable": "手工", "mill": "磨坊", "furnace": "熔炉",
}


def strip_tier(name: str) -> str:
    for t in TIERS:
        if name.startswith(t) and len(name) > len(t):
            return name[len(t):]
    return name


def station_of(image: str) -> str:
    for key, station in STATION.items():
        if f"/{key}/" in image.replace("\\", "/"):
            return station
    return ""


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()

    item_path = DATA / "items.csv"
    with item_path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        fields = reader.fieldnames
        items = list(reader)
    recipes = list(csv.DictReader((DATA / "recipes.csv").open(encoding="utf-8-sig", newline="")))

    products = {r["product"] for r in recipes}
    product_fams = {strip_tier(p) for p in products}
    ingredients = {r["ingredient"] for r in recipes}
    ing_fams = {strip_tier(i) for i in ingredients}

    # 产物 -> 工位
    station = {}
    parsed = ROOT / "tools" / "out" / "recipes_all.csv"
    if parsed.exists():
        for r in csv.DictReader(parsed.open(encoding="utf-8-sig", newline="")):
            p = r.get("product")
            if p and p not in station:
                s = station_of(r.get("image", ""))
                if s:
                    station[p] = s

    changed = []
    for r in items:
        name, cat = r["name"], r.get("category", "")
        fam = strip_tier(name)
        is_prod = name in products or fam in product_fams
        is_ing = name in ingredients or fam in ing_fams
        new_cat = "半成品" if (is_prod and is_ing) else "成品" if is_prod else "原材料" if is_ing else cat
        if not is_prod and not is_ing:
            # 既不是产物也不是材料：价格个位数的基本是野外采集物，别当成菜
            try:
                cheap = float(r.get("price") or 0)
            except ValueError:
                cheap = 0
            if 0 < cheap <= 2:
                new_cat = "原材料"
        if new_cat != cat:
            changed.append((name, cat, new_cat))
            r["category"] = new_cat
        if is_prod:
            st = station.get(name) or station.get(next((p for p in station if strip_tier(p) == fam), ""), "")
            if st and r.get("group") != st:
                r["group"] = st

    print(f"类别修正 {len(changed)} 条：")
    for name, old, new in changed[:20]:
        print(f"  {name:12s} {old} -> {new}")
    dist = collections.Counter(r["group"] for r in items if r["category"] != "原材料")
    print("\n成品/半成品的工位分布：" + "  ".join(f"{k} {v}" for k, v in dist.most_common()))

    if not args.apply:
        print("\n[dry-run] 加 --apply 才会写")
        return 0
    with item_path.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        for r in items:
            w.writerow({k: r.get(k, "") for k in fields})
    print("[apply] 已写回 data/items.csv")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
