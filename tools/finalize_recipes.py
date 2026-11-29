#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""finalize_recipes.py —— 把配方解析结果并进 data/recipes.csv。

    python tools/finalize_recipes.py tools/out/recipes_all.csv            # 只看报告
    python tools/finalize_recipes.py tools/out/recipes_all.csv --apply    # 真写

规则：同一产物的**所有**材料都被模板库认出来（不是 ?）才算确定；
只要有一条没认出，整道菜进待确认清单，宁缺勿错。
"""
from __future__ import annotations

import argparse
import collections
import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
TODO_CSV = ROOT / "tools" / "out" / "recipes_todo.csv"


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("csv")
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--replace", action="store_true", help="清空重建（只保留本次全认出的产物）")
    args = ap.parse_args()

    rows = list(csv.DictReader((ROOT / args.csv).open(encoding="utf-8-sig", newline="")))
    by_product = collections.defaultdict(list)
    for r in rows:
        if r["product"]:
            by_product[r["product"]].append(r)

    good, todo, conflicts = {}, {}, []
    for product, rs in sorted(by_product.items()):
        # 同一张截图一个槽位只算一次
        uniq = {}
        for r in rs:
            uniq[(r["slot"], r["ingredient"], r["need"])] = r
        rs = list(uniq.values())
        sig = tuple(sorted((r["ingredient"], r["need"]) for r in rs))
        if product in good or product in todo:
            prev = good.get(product) or todo.get(product)
            if tuple(sorted(prev)) != sig:
                conflicts.append((product, prev, sig))
            continue
        if all(r["ingredient"] != "?" for r in rs):
            good[product] = [(r["ingredient"], int(r["need"])) for r in rs]
        else:
            todo[product] = [(r["ingredient"], int(r["need"])) for r in rs]

    print(f"唯一产物 {len(good) + len(todo)} 个：可入库 {len(good)}，待确认 {len(todo)}")
    if conflicts:
        print(f"同产物不同截图材料不一致：{len(conflicts)}")
    for p, mats in sorted(good.items()):
        print(f"  ✓ {p:14s} " + "  ".join(f"{i}×{n}" for i, n in mats))
    for p, mats in sorted(todo.items()):
        print(f"  ? {p:14s} " + "  ".join(f"{i}×{n}" for i, n in mats))

    with TODO_CSV.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["product", "sell", "slot", "ingredient", "need", "owned", "score", "cand2", "image"])
        for p in todo:
            for r in by_product[p]:
                w.writerow([r["product"], r["sell"], r["slot"], r["ingredient"], r["need"],
                            r["owned"], r["score"], r["cand2"], r["image"]])
    print(f"\n[todo] -> {TODO_CSV.relative_to(ROOT)}")

    if not args.apply:
        print("[dry-run] 加 --apply 才会写进 data/recipes.csv")
        return 0

    path = DATA / "recipes.csv"
    existing = []
    if path.exists() and not args.replace:
        with path.open(encoding="utf-8-sig", newline="") as f:
            existing = list(csv.DictReader(f))
    have = {r["product"] for r in existing}
    added = 0
    kept = 0
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["product", "ingredient", "qty", "confidence", "note"])
        w.writeheader()
        for r in existing:
            w.writerow({k: r.get(k, "") for k in ["product", "ingredient", "qty", "confidence", "note"]})
            kept += 1
        for p, mats in sorted(good.items()):
            if p in have:
                continue
            for ing, qty in mats:
                w.writerow({"product": p, "ingredient": ing, "qty": qty,
                            "confidence": "高", "note": "截图模板匹配"})
                added += 1
    print(f"[apply] recipes.csv 现有 {kept + added} 行（新增 {added}）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
