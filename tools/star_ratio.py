# -*- coding: utf-8 -*-
"""star_ratio.py —— 统计「同族不同星级」的价格比。

    python tools/star_ratio.py

数据来源：
  1) data/items.csv      里同族多档的物品（商店页截到的 1~3 星价格）
  2) data/star_prices.csv 两个成品的 1~5 星样本
输出：各档相对 1 星的倍率、以及「相邻档」的倍率，看能不能凑出统一公式。
"""
from __future__ import annotations

import csv
import statistics
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TIERS = ("普通", "优质", "卓越", "完美", "臻品")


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

    # ---- 1) 物品库里的同族多档 ----
    items = list(csv.DictReader((ROOT / "data/items.csv").open(encoding="utf-8-sig", newline="")))
    fam = defaultdict(dict)
    for r in items:
        if not r.get("price"):
            continue
        if r.get("price_basis") == "涨后":
            continue
        fam[strip_tier(r["name"])][tier_index(r["name"])] = float(r["price"])

    rows = []
    for name, d in fam.items():
        if 1 not in d:
            continue
        base = d[1]
        for t in (2, 3, 4, 5):
            if t in d and base > 0:
                rows.append((name, t, d[t], d[t] / base))

    ratios = defaultdict(list)
    for _n, t, _p, ratio in rows:
        ratios[t].append(ratio)

    print(f"物品库：{len(rows)} 条跨星级记录，涉及 {len({r[0] for r in rows})} 个族")
    print("\n相对 1 星的倍率：")
    for t in (2, 3, 4, 5):
        vals = ratios.get(t, [])
        if not vals:
            continue
        print(f"  {t}★ x{len(vals):<3d}  中位 {statistics.median(vals):.3f}   "
              f"范围 {min(vals):.2f}~{max(vals):.2f}")

    print("\n逐族明细（1★ → 各档）：")
    for name in sorted(fam):
        d = fam[name]
        if len(d) < 2:
            continue
        line = "  ".join(f"{t}★{int(d[t])}" for t in sorted(d))
        print(f"  {name:12s} {line}")

    # ---- 2) 成品 5 档样本 ----
    sp_path = ROOT / "data" / "star_prices.csv"
    if sp_path.exists():
        sp = list(csv.DictReader(sp_path.open(encoding="utf-8-sig", newline="")))
        by = defaultdict(dict)
        for r in sp:
            price = float(r["price"])
            base = int(price / 1.35) if r.get("price_basis") == "涨后" else int(price)
            by[strip_tier(r["product"])][int(r["star"])] = base
        print("\n成品 5 档样本（已折原价）：")
        for name, d in by.items():
            if 1 not in d:
                continue
            base = d[1]
            line = "  ".join(f"{t}★{int(d[t])}(×{d[t] / base:.3f})" for t in sorted(d))
            print(f"  {name:12s} {line}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
