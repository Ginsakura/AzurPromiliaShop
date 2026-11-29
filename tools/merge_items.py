#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""merge_items.py —— 把截图解析出来的价格并进 data/items.csv。

    python tools/merge_items.py tools/out/tempdir_draft.csv            # 只看报告
    python tools/merge_items.py tools/out/tempdir_draft.csv --apply    # 真写（自动备份）

规则：
  1. 带 35% 徽标的标价 = 涨后价，原价 = 标价 / (1 + 倍率)，四舍五入
  2. 同一物品多次观测：取「无徽标」的那次当原价；只有涨后观测才反算
  3. 和库里已有的价格不一致 -> 只报告，不覆盖（人工确认后再改）
  4. 新物品按来源文件夹定类别（料理 -> 成品，原料/ss -> 原材料），分组按关键词猜
"""
from __future__ import annotations

import argparse
import csv
import re
import shutil
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
RATE = 0.35

GROUP_RULES = [
    (("矿",), "矿物"),
    (("锭",), "金属"),
    (("玉", "晶", "原石", "原液"), "矿物"),
    (("石",), "石"),
    (("木", "炭"), "木"),
    (("皮", "革"), "皮"),
    (("肉", "蛋", "奶", "鳞", "羽", "角", "喙", "壳", "软绒", "凝脂", "蜕", "轮盘"), "兽材"),
    (("花",), "花材"),
    (("草", "叶", "藤"), "植物"),
    (("菜", "瓜", "椒", "茄", "薯", "麦", "玉米", "果", "子", "萝", "菇", "荔"), "作物"),
]


def guess_group(name: str, category: str) -> str:
    if category == "成品":
        return "料理"
    for keys, group in GROUP_RULES:
        if any(k in name for k in keys):
            return group
    return "未分类"


def category_from_source(source: str) -> str:
    s = source.replace("\\", "/")
    if "料理" in s:
        return "成品"
    return "原材料"


def tier_of(name: str) -> int:
    for i, p in enumerate(("普通", "优质", "卓越", "稀有")):
        if name.startswith(p):
            return i + 1
    return 0


def load_draft(path: Path):
    rows = []
    with path.open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            if not r.get("price"):
                rows.append({"name": r["name"], "price": None, "badge": r.get("badge", ""),
                             "images": r.get("images", "")})
                continue
            price = int(float(r["price"]))
            badge = (r.get("badge") or "").strip()
            rows.append({"name": r["name"], "price": price, "badge": badge, "images": r.get("images", "")})
    return rows


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("draft")
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--rate", type=float, default=RATE)
    args = ap.parse_args()

    draft = load_draft(ROOT / args.draft)
    items_path = DATA / "items.csv"
    with items_path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        fieldnames = reader.fieldnames
        existing = {r["name"]: r for r in reader}

    # 同一物品可能有多条观测：优先无徽标的，其次反算
    observed: dict[str, dict] = {}
    for r in draft:
        if r["price"] is None:
            observed.setdefault(r["name"], {"name": r["name"], "base": None, "raw": None, "badge": r["badge"]})
            continue
        base = r["price"] if r["badge"] != "Y" else int(r["price"] / (1 + args.rate))  # 游戏是 ceil(base×1.35)，反算取 floor
        cur = observed.get(r["name"])
        if cur is None or (cur["raw"] is not None and r["badge"] != "Y" and cur["badge"] == "Y"):
            observed[r["name"]] = {"name": r["name"], "base": base, "raw": r["price"],
                                   "badge": r["badge"], "images": r["images"]}
        elif cur.get("base") is None:
            observed[r["name"]] = {"name": r["name"], "base": base, "raw": r["price"],
                                   "badge": r["badge"], "images": r["images"]}

    added, filled, conflicts, unmatched = [], [], [], []
    basis_fixed = []
    for name, obs in sorted(observed.items()):
        row = existing.get(name)
        if row is None:
            cat = category_from_source(obs.get("images", ""))
            new_row = {
                "name": name,
                "category": cat,
                "tier": str(tier_of(name)),
                "group": guess_group(name, cat),
                "price": "" if obs["base"] is None else str(obs["base"]),
                "price_basis": "原价" if obs["base"] is not None else "未知",
                "confidence": "中",
                "source": "tempdir",
                "alias": "",
                "note": "" if obs["badge"] != "Y" else f"截图标价 {obs['raw']} 含35%",
            }
            existing[name] = new_row
            added.append(name)
            continue
        old_price = row.get("price") or ""
        if obs["base"] is None:
            continue
        if not old_price:
            row["price"] = str(obs["base"])
            row["price_basis"] = "原价"
            filled.append((name, obs["base"]))
            continue
        old = float(old_price)
        old_basis = row.get("price_basis") or "原价"
        old_base = old if old_basis != "涨后" else int(old / (1 + args.rate))
        if abs(old_base - obs["base"]) <= 1:
            # 折算成原价后一致：顺手把口径改成原价，避免以后再反算
            if old_basis == "涨后":
                row["price"] = str(obs["base"])
                row["price_basis"] = "原价"
                basis_fixed.append((name, old, obs["base"]))
            continue
        # 比值正好是 1.35：库里记的其实是涨后价，采纳截图的原价
        if obs["base"] and abs(old / obs["base"] - (1 + args.rate)) < 0.06:
            row["price"] = str(obs["base"])
            row["price_basis"] = "原价"
            basis_fixed.append((name, old, obs["base"]))
            continue
        conflicts.append((name, old_price, obs["base"], obs["raw"], obs["badge"]))

    print(f"草稿观测 {len(draft)} 条 / 去重后 {len(observed)} 个物品")
    print(f"新增 {len(added)} 个 | 补价 {len(filled)} 个 | 口径修正 {len(basis_fixed)} 个 | 价格冲突 {len(conflicts)} 个")
    if filled:
        print("\n[补价]")
        for name, p in filled:
            print(f"  {name:12s} -> {p}")
    if basis_fixed:
        print("\n[口径修正：库里是涨后价 -> 截图原价]")
        for name, old, new in basis_fixed:
            print(f"  {name:12s} 涨后 {old:g} -> 原价 {new}")
    if conflicts:
        print("\n[价格冲突·未覆盖]")
        for name, old, new, raw, badge in conflicts:
            tag = f"（截图 {raw} 含徽标）" if badge == "Y" else ""
            print(f"  {name:12s} 库={old}  截图折算={new} {tag}")

    if not args.apply:
        print("\n[dry-run] 加 --apply 才会写入 data/items.csv")
        return 0

    backup = DATA / f"items.backup-{datetime.now():%Y%m%d-%H%M%S}.csv"
    shutil.copyfile(items_path, backup)
    with items_path.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        for name in sorted(existing, key=lambda n: (existing[n].get("category", ""), n)):
            w.writerow({k: existing[name].get(k, "") for k in fieldnames})
    print(f"\n[apply] 已写入 {items_path.relative_to(ROOT)}（备份 {backup.name}）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
