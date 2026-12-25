#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""apply_live.py —— 把对话内采集核对过的条目并进 items.csv / recipes.csv。

和 merge_items.py 的分工：
  merge_items  处理「背包截图读出来的价格」，会自动猜类别/分组，适合批量粗采；
  apply_live   处理「人已经看过的条目」，字段一律照单全收，不做任何猜测。

    python tools/apply_live.py --items _collect/live-items.csv --recipes _collect/live-recipes.csv

items.csv 需要的列（缺列按默认值，与 data/items.csv 表头顺序一致）：
    name,category,tier,group,station,kind,satiety,price,price_basis,confidence,source,alias,note
recipes.csv 需要的列：
    product,ingredient,qty,confidence,note

已存在的物品不覆盖价格（只在消息里报「已存在，价格 x -> y」）；
已存在的配方项跳过。写入前自动备份。
"""
from __future__ import annotations

import argparse
import csv
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

ITEM_FIELDS = ["name", "category", "tier", "group", "station", "kind", "satiety",
               "price", "price_basis", "confidence", "source", "alias", "note"]
RECIPE_FIELDS = ["product", "ingredient", "qty", "confidence", "note"]


def read_rows(path: Path, fields: list[str]) -> list[dict]:
    if not path.exists():
        return []
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        rows = [{k: (r.get(k) or "").strip() for k in reader.fieldnames or []} for r in reader]
    return rows


def backup(path: Path) -> Path:
    dst = DATA / f"{path.stem}.backup-{datetime.now():%Y%m%d-%H%M%S}.csv"
    dst.write_bytes(path.read_bytes())
    return dst


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    ap = argparse.ArgumentParser(description="把核对过的条目并进 CSV")
    ap.add_argument("--items")
    ap.add_argument("--recipes")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    if not args.items and not args.recipes:
        ap.error("至少给一个 --items / --recipes")

    if args.items:
        items_path = DATA / "items.csv"
        existing = read_rows(items_path, ITEM_FIELDS)
        index = {r["name"]: r for r in existing}
        incoming = read_rows(Path(args.items), ITEM_FIELDS)
        added, skipped = [], []
        for row in incoming:
            name = row.get("name", "")
            if not name:
                continue
            if name in index:
                old = index[name].get("price") or ""
                new = row.get("price") or ""
                skipped.append((name, old, new))
                continue
            filled = {k: row.get(k, "") for k in ITEM_FIELDS}
            filled["tier"] = filled["tier"] or "0"
            filled["price_basis"] = filled["price_basis"] or ("原价" if filled["price"] else "未知")
            filled["confidence"] = filled["confidence"] or "中"
            existing.append(filled)
            index[name] = filled
            added.append(filled)
        print(f"[items] 输入 {len(incoming)} 条 → 新增 {len(added)}，已存在 {len(skipped)}")
        for r in added:
            print(f"  + {r['name']:14s} {r['category']}/{r['group']}  价格 {r['price'] or '—'}")
        for name, old, new in skipped:
            if old != new:
                print(f"  = {name:14s} 已存在，价格 {old or '—'}（本次读数 {new or '—'}，未覆盖）")
        if added and not args.dry_run:
            bk = backup(items_path)
            with items_path.open("w", encoding="utf-8-sig", newline="") as f:
                w = csv.DictWriter(f, fieldnames=ITEM_FIELDS)
                w.writeheader()
                for r in existing:
                    w.writerow({k: r.get(k, "") for k in ITEM_FIELDS})
            print(f"  写入 {items_path.relative_to(ROOT)}（备份 {bk.name}）")

    if args.recipes:
        rec_path = DATA / "recipes.csv"
        existing = read_rows(rec_path, RECIPE_FIELDS)
        seen = {(r["product"], r["ingredient"]) for r in existing}
        incoming = read_rows(Path(args.recipes), RECIPE_FIELDS)
        added, dups = [], []
        for row in incoming:
            key = (row.get("product", ""), row.get("ingredient", ""))
            if not all(key) or not row.get("qty"):
                continue
            if key in seen:
                old = next(r for r in existing if (r["product"], r["ingredient"]) == key)
                dups.append((key[0], key[1], old.get("qty"), row["qty"]))
                continue
            existing.append({k: row.get(k, "") for k in RECIPE_FIELDS})
            seen.add(key)
            added.append(row)
        print(f"[recipes] 输入 {len(incoming)} 条 → 新增 {len(added)}，已存在 {len(dups)}")
        for r in added:
            print(f"  + {r['product']:14s} <- {r['ingredient']} ×{r['qty']}")
        for p, i, old, new in dups:
            flag = "" if str(old) == str(new) else "  ⚠ 数量不一致"
            print(f"  = {p:14s} <- {i} ×{old}（本次 ×{new}）{flag}")
        if added and not args.dry_run:
            bk = backup(rec_path)
            with rec_path.open("w", encoding="utf-8-sig", newline="") as f:
                w = csv.DictWriter(f, fieldnames=RECIPE_FIELDS)
                w.writeheader()
                for r in existing:
                    w.writerow({k: r.get(k, "") for k in RECIPE_FIELDS})
            print(f"  写入 {rec_path.relative_to(ROOT)}（备份 {bk.name}）")

    if args.dry_run:
        print("\n[dry-run] 没有写文件")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
