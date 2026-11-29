#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""rename_item.py —— 给物品改名（连带配方、贴图文件名一起跟上）。

    python tools/rename_item.py 硬木板 硬木 --category 原材料 --alias 硬木板

做四件事：
  1. items.csv 里改 name（可顺带改 category / alias），旧名自动并进 alias
  2. recipes.csv 里所有 product / ingredient 同步改名
  3. data/icons、data/icons/recipe、data/avatars、data/templates/materials 里的同名图改文件名
  4. 各写一份带时间戳的备份

只改名字，不碰价格。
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

ITEM_FIELDS = ["name", "category", "tier", "group", "price", "price_basis",
               "confidence", "source", "alias", "note"]
RECIPE_FIELDS = ["product", "ingredient", "qty", "confidence", "note"]


def read_csv(path: Path) -> tuple[list[dict], list[str]]:
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        fields = list(reader.fieldnames or [])
        return [{k: (r.get(k) or "").strip() for k in fields} for r in reader], fields


def backup(path: Path) -> Path:
    dst = DATA / f"{path.stem}.backup-{datetime.now():%Y%m%d-%H%M%S}.csv"
    shutil.copyfile(path, dst)
    return dst


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ap = argparse.ArgumentParser(description="给物品改名")
    ap.add_argument("old")
    ap.add_argument("new")
    ap.add_argument("--category", help="顺带改分类（原材料/半成品/成品）")
    ap.add_argument("--group", help="顺带改分组")
    ap.add_argument("--alias", action="append", default=[], help="追加别名（可多次）")
    args = ap.parse_args()

    if args.old == args.new and not (args.category or args.group or args.alias):
        print("没有要改的东西")
        return 0

    items_path = DATA / "items.csv"
    items, fields = read_csv(items_path)
    hit = None
    for row in items:
        if row["name"] == args.old:
            hit = row
            break
    if hit is None:
        print(f"[FAIL] items.csv 里没有「{args.old}」")
        return 1

    aliases = [a for a in (hit.get("alias") or "").replace(",", "、").split("、") if a.strip()]
    for extra in [args.old, *args.alias]:
        if extra and extra != args.new and extra not in aliases:
            aliases.append(extra)
    hit["name"] = args.new
    hit["alias"] = "、".join(a for a in aliases if a != args.new)
    if args.category:
        hit["category"] = args.category
    if args.group:
        hit["group"] = args.group
    bk1 = backup(items_path)
    with items_path.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        for row in items:
            w.writerow({k: row.get(k, "") for k in fields})
    print(f"[items] {args.old} -> {args.new}"
          + (f"  category={args.category}" if args.category else "")
          + (f"  group={args.group}" if args.group else "")
          + (f"  alias={hit['alias']}" if hit["alias"] else ""))
    print(f"  备份 {bk1.name}")

    rec_path = DATA / "recipes.csv"
    recipes, rfields = read_csv(rec_path)
    changed = 0
    for row in recipes:
        for key in ("product", "ingredient"):
            if row.get(key) == args.old:
                row[key] = args.new
                changed += 1
    if changed:
        bk2 = backup(rec_path)
        with rec_path.open("w", encoding="utf-8-sig", newline="") as f:
            w = csv.DictWriter(f, fieldnames=rfields)
            w.writeheader()
            for row in recipes:
                w.writerow({k: row.get(k, "") for k in rfields})
        print(f"[recipes] 改了 {changed} 处  备份 {bk2.name}")
    else:
        print("[recipes] 没有引用")

    renamed = []
    for folder in ("data/icons", "data/icons/recipe", "data/avatars", "data/templates/materials"):
        base = ROOT / folder
        if not base.exists():
            continue
        for p in base.rglob(f"{args.old}.png"):
            dst = p.with_name(f"{args.new}.png")
            p.rename(dst)
            renamed.append(dst.relative_to(ROOT).as_posix())
    for m in renamed:
        print(f"[image] {m}")
    if not renamed:
        print("[image] 没有同名图（靠 alias 也能查到）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
