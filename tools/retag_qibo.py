# -*- coding: utf-8 -*-
"""retag_qibo.py —— 把「奇波素材」相关的材料归到同一个 group。

用户说明：肉蛋奶 + 仓库图里的那批生物材料（晶体、鳞羽角壳等）都属于「奇波素材」；
其中肉蛋奶参与食品，其余基本只用于手工。

    python tools/retag_qibo.py --apply
"""
from __future__ import annotations

import argparse
import csv
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
QIBO = "奇波素材"
# 名字规则已经归到「兽材」的先整体改名；这几个是矿物组里其实属于奇波掉落的
MOVE_FROM_MINERAL = ["蓝晶", "星质原液", "元素凝质", "凝形晶核", "本质之砂"]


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

    changed = []
    for r in rows_of(items):
        g = r.get("group", "")
        if g == "兽材":
            r["group"] = QIBO
            changed.append((r["name"], g, QIBO))
        elif g == "矿物" and r["name"] in MOVE_FROM_MINERAL:
            r["group"] = QIBO
            changed.append((r["name"], g, QIBO))

    print(f"改分组 {len(changed)} 条：")
    for name, old, new in changed:
        print(f"  {name:12s} {old} -> {new}")
    total = sum(1 for r in items if r.get("group") == QIBO)
    print(f"\n归到「{QIBO}」的共 {total} 条")

    if not args.apply:
        print("[dry-run] 加 --apply 才会写")
        return 0
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        for r in items:
            w.writerow({k: r.get(k, "") for k in fields})
    print("[apply] 已写回")
    return 0


def rows_of(items):
    return items


if __name__ == "__main__":
    raise SystemExit(main())
