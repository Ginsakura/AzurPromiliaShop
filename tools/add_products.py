# -*- coding: utf-8 -*-
"""add_products.py —— 把配方解析出的产物（items.csv 里还没有的）补进物品库。

    python tools/add_products.py tools/out/recipes_all.csv            # 只看要加什么
    python tools/add_products.py tools/out/recipes_all.csv --apply

价格取自制作界面显示的售价；注意它可能是「涨后价」，
所以 confidence 记成「中」并在 note 里注明，等 index 箭头校对后再改。
"""
from __future__ import annotations

import argparse
import csv
import shutil
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
TIERS = ("普通", "优质", "卓越", "稀有")

GROUP_RULES = [
    (("矿",), "矿物"), (("锭",), "金属"), (("玉", "晶", "原石", "原液"), "矿物"),
    (("石",), "石"), (("木", "炭"), "木"), (("皮", "革"), "皮"),
    (("肉", "蛋", "奶", "鳞", "羽", "角", "喙", "壳", "软绒", "凝脂", "蜕", "轮盘"), "兽材"),
    (("花",), "花材"), (("草", "叶", "藤"), "植物"),
    (("菜", "瓜", "椒", "茄", "薯", "麦", "玉米", "果", "子", "萝", "菇", "荔"), "作物"),
]


def strip_tier(name: str) -> str:
    for t in TIERS:
        if name.startswith(t) and len(name) > len(t):
            return name[len(t):]
    return name


def guess_group(name: str, category: str) -> str:
    if category == "成品":
        return "料理"
    for keys, group in GROUP_RULES:
        if any(k in name for k in keys):
            return group
    return "未分类"


def tier_of(name: str) -> int:
    for i, t in enumerate(TIERS):
        if name.startswith(t):
            return i + 1
    return 0


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("csv")
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()

    rows = list(csv.DictReader((ROOT / args.csv).open(encoding="utf-8-sig", newline="")))
    products = {}
    for r in rows:
        p = (r.get("product") or "").strip()
        if not p:
            continue
        try:
            sell = int(float(r["sell"])) if r.get("sell") else None
        except ValueError:
            sell = None
        if p not in products or (sell and not products[p]):
            products[p] = sell

    path = DATA / "items.csv"
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        fields = reader.fieldnames
        items = list(reader)
    names = {r["name"] for r in items}
    fams = {strip_tier(n) for n in names}

    added = []
    for p, sell in sorted(products.items()):
        if p in names:
            continue
        cat = "成品"
        items.append({
            "name": p, "category": cat, "tier": str(tier_of(p)),
            "group": guess_group(p, cat),
            "price": "" if sell is None else str(sell),
            "price_basis": "原价" if sell is not None else "未知",
            "confidence": "中", "source": "rec_screen", "alias": "",
            "note": "售价取自制作界面，可能含 35%，待 index 箭头核对",
        })
        added.append((p, sell))

    print(f"配方里出现 {len(products)} 个产物，items.csv 缺 {len(added)} 个：")
    for p, s in added:
        print(f"  + {p:14s} 售价 {s if s is not None else '—'}")

    # 配方里当材料用、但物品库里完全没有的（比如云棉）
    recipes = list(csv.DictReader((DATA / "recipes.csv").open(encoding="utf-8-sig", newline="")))
    missing = []
    for r in recipes:
        ing = r["ingredient"]
        if ing not in names and strip_tier(ing) not in fams and ing not in {p for p, _ in added}:
            missing.append(ing)
    if missing:
        print("\n只当材料、库里完全没有的：" + "、".join(sorted(set(missing))))

    if not args.apply:
        print("\n[dry-run] 加 --apply 才会写")
        return 0

    backup = DATA / f"items.backup-{datetime.now():%Y%m%d-%H%M%S}.csv"
    shutil.copyfile(path, backup)
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        for r in items:
            w.writerow({k: r.get(k, "") for k in fields})
    print(f"\n[apply] items.csv 现有 {len(items)} 条（备份 {backup.name}）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
