# -*- coding: utf-8 -*-
"""fix_tiers.py —— 修「同族星级价格倒挂」：高星比低星还便宜，说明某档记成了涨后价。

    python tools/fix_tiers.py            # 只看报告
    python tools/fix_tiers.py --apply

原理：星级越高售价必然越高。若某档价格反而低于前一档，且 `floor(价格/1.35)`
后能落回合理区间，就判定它其实是带 35% 徽标的涨后价，折回原价。
"""
from __future__ import annotations

import argparse
import csv
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
TIERS = ("普通", "优质", "卓越", "完美", "臻品")
RATE = 0.35


def strip_tier(name: str) -> str:
    for t in TIERS:
        if name.startswith(t) and len(name) > len(t):
            return name[len(t):]
    return name


def tier_index(name: str) -> int:
    for i, t in enumerate(TIERS):
        if name.startswith(t):
            return i + 1
    return 1


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()

    path = DATA / "items.csv"
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        fields = reader.fieldnames
        items = list(reader)

    fam = defaultdict(list)
    for r in items:
        if r.get("price"):
            fam[strip_tier(r["name"])].append(r)

    fixes = []
    for name, rows in fam.items():
        rows.sort(key=lambda r: tier_index(r["name"]))
        if len(rows) < 2:
            continue
        prices = [float(r["price"]) for r in rows]
        if all(b > a for a, b in zip(prices, prices[1:])):
            continue
        # 逐个试：把哪一档折回原价后，整个序列才严格递增
        solved = None
        for i in range(len(prices)):
            cand = int(prices[i] / (1 + RATE))
            if cand <= 0 or cand == prices[i]:
                continue
            trial = prices[:i] + [cand] + prices[i + 1:]
            if all(b > a for a, b in zip(trial, trial[1:])):
                solved = (i, cand, trial)
                break
        if solved:
            i, cand, _trial = solved
            fixes.append((rows[i]["name"], prices[i], cand))
            rows[i]["price"] = str(cand)

    print(f"发现 {len(fixes)} 处溢价记录：")
    for name, old, new in fixes:
        print(f"  {name:10s} 涨后 {old:g} -> 原价 {new}")

    if not fixes:
        return 0
    if not args.apply:
        print("\n[dry-run] 加 --apply 才会写")
        return 0

    with path.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        for r in items:
            w.writerow({k: r.get(k, "") for k in fields})
    print(f"\n[apply] 已修正 {len(fixes)} 处")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
