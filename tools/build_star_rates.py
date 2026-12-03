#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""build_star_rates.py —— 用 items.csv 的同族标价反算星级倍率，生成 data/star_rates.json。

    python tools/build_star_rates.py             # 只看报告（默认）
    python tools/build_star_rates.py --apply     # 写回 data/star_rates.json（自动备份）

口径（与 build.py / assets/engine.js 一致）：
  1. 同族不同星只差原料星级，所以「该档标价 ÷ 同族 1★ 标价」就是该族的星级倍率；
  2. 只有 price_basis=原价 的行参与反算（涨后价要先折回原价，否则倍率会被抬高一档）；
  3. 实测到的档写实测值，没实测到的档沿用 rates 里的通用阶梯（1 / 1.25 / 1.5 / 2 / 2.5）；
  4. 至少有两档标价的族才进 override —— 单档无从反算，交给引擎的通用阶梯兜底。

产物只写 data/star_rates.json；shop-data.json / shop-data.js 由 build.py 再生成。
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import shutil
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
CONFIG = DATA / "config.json"
STAR = DATA / "star_rates.json"

DEFAULT_RATES = {"1": 1.0, "2": 1.25, "3": 1.5, "4": 2.0, "5": 2.5}
VALID_BASIS = {"原价", "涨后", "未知"}
CATEGORY_ORDER = {"原材料": 0, "半成品": 1, "成品": 2}


def read_csv(path: Path) -> list[dict]:
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    return [{k.strip(): (v.strip() if isinstance(v, str) else v) for k, v in row.items()} for row in rows]


def to_number(value) -> float | None:
    if value is None:
        return None
    value = str(value).strip().replace(",", "")
    if value == "" or value in {"-", "?", "未知"}:
        return None
    try:
        return float(value)
    except ValueError:
        return None


def round4(x: float) -> float:
    """四舍五入到 4 位（不用 round()，避免银行家舍入把 1.55555 舍错方向）。"""
    return math.floor(x * 10000 + 0.5) / 10000


def fmt_num(x: float) -> str:
    s = f"{round4(x):.4f}".rstrip("0")
    return s + "0" if s.endswith(".") else s


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    ap = argparse.ArgumentParser(description="从 items.csv 反算星级倍率，生成 data/star_rates.json")
    ap.add_argument("--apply", action="store_true", help="写回 data/star_rates.json（自动备份）")
    args = ap.parse_args()

    # config.json 由手工编辑保存，通常是带 BOM 的 UTF-8；用 utf-8-sig 读才不会被 BOM 噎死
    config = json.loads(CONFIG.read_text(encoding="utf-8-sig")) if CONFIG.exists() else {}
    prefixes = config.get("tier_prefixes") or ["普通", "优质", "卓越", "完美", "臻品"]
    tiers = list(range(1, len(prefixes) + 1))

    old = {}
    rates = dict(DEFAULT_RATES)
    if STAR.exists():
        old_doc = json.loads(STAR.read_text(encoding="utf-8-sig"))
        rates.update({str(k): float(v) for k, v in (old_doc.get("rates") or {}).items()})
        old = old_doc.get("override") or {}
    generic = [float(rates[str(t)]) for t in tiers]

    def strip_tier(name: str) -> tuple[str, int]:
        for i, p in enumerate(prefixes):
            if name.startswith(p) and len(name) > len(p):
                return name[len(p):], i + 1
        return name, 0

    warnings: list[str] = []
    rows = read_csv(DATA / "items.csv")
    fam: dict[str, dict[int, dict]] = {}
    for row in rows:
        name = row.get("name", "")
        if not name:
            continue
        base, prefix_tier = strip_tier(name)
        tier = int(to_number(row.get("tier")) or 0) or prefix_tier
        if not tier:
            continue
        if tier not in tiers:
            warnings.append(f"「{name}」tier={tier} 超出前缀档位 1~{len(prefixes)}，已跳过")
            continue
        basis = row.get("price_basis", "") or "未知"
        price = to_number(row.get("price"))
        if basis not in VALID_BASIS:
            warnings.append(f"「{name}」price_basis「{basis}」非法（只认 {'/'.join(sorted(VALID_BASIS))}），不参与反算")
            basis = "未知"
        if price is not None and price <= 0:
            warnings.append(f"「{name}」价格 {price} 非正数，不参与反算")
            price = None
        if basis == "涨后" and price is not None:
            warnings.append(f"「{name}」是涨后价（{price:g}），需先折回原价才能反算，本档按未实测处理")
        bucket = fam.setdefault(base, {})
        if tier in bucket:
            warnings.append(f"「{base}」{tier}★ 重复：{bucket[tier]['name']} / {name}，取先出现的")
            continue
        bucket[tier] = {
            "name": name,
            "price": price if basis == "原价" else None,
            "basis": basis,
            "category": row.get("category", ""),
            "group": row.get("group", ""),
        }

    measured: dict[str, dict[int, float]] = {}
    override: dict[str, list[float]] = {}
    single: list[str] = []
    unpriced: list[str] = []
    errors: list[str] = []

    for base, bucket in fam.items():
        priced = {t: v["price"] for t, v in bucket.items() if v["price"] is not None}
        if len(priced) < 2:
            if priced:
                single.append(f"{base}({next(iter(priced))}★)")
            else:
                unpriced.append(base)
            continue
        if 1 not in priced:
            errors.append(f"「{base}」有 {len(priced)} 档标价但没有 1★，无法反算倍率")
            continue
        p1 = priced[1]
        ratios: list[float] = []
        for t in tiers:
            if t in priced:
                ratio = round4(priced[t] / p1)
                if round(p1 * ratio) != round(priced[t]):
                    errors.append(f"「{base}」{t}★ 倍率 {ratio} × {p1:g} 还原不出 {priced[t]:g}")
                ratios.append(ratio)
            else:
                ratios.append(generic[t - 1])
        for i in range(1, len(ratios)):
            if ratios[i] + 1e-9 < ratios[i - 1]:
                errors.append(f"「{base}」倍率不单调：{ratios}（检查 {i}★/{i + 1}★ 的标价）")
                break
        measured[base] = priced
        override[base] = ratios

    for base in old:
        if base not in override:
            warnings.append(f"「{base}」旧覆盖项已无可用实测数据，本次不再写入")

    def sort_key(base: str):
        b = fam[base]
        first = b[min(b)] if b else {"category": "", "group": ""}
        return (CATEGORY_ORDER.get(first.get("category", ""), 9), first.get("group", ""), base)

    order = sorted(override, key=sort_key)

    log = print
    log("=" * 78)
    log(f"items.csv {len(rows)} 行 | 可反算族 {len(override)} 个 | 只有单档 {len(single)} 个 | 全无标价 {len(unpriced)} 个")
    log("")
    for base in order:
        priced = measured[base]
        cells = []
        for i, t in enumerate(tiers):
            price = priced.get(t)
            cells.append(f"{price:g}" if price is not None else "—")
        deviates = any(abs(r - g) > 1e-9 for r, g in zip(override[base], generic))
        dev = max((abs(r - g) for r, g in zip(override[base], generic)), default=0)
        log(f"  {base:<10} {'  '.join(f'{c:>5}' for c in cells)}   "
            f"{'  '.join(fmt_num(r) for r in override[base]):<34} "
            f"{'实测偏离通用' if deviates else '与通用阶梯一致'}（最大偏差 {dev:.4f}）")

    if single:
        log("")
        log(f"只有一档标价（无法反算，交给通用阶梯）的族 {len(single)} 个：{'、'.join(single)}")
    if unpriced:
        log(f"一档标价都没有的族 {len(unpriced)} 个：{'、'.join(unpriced)}")
    for w in warnings:
        log(f"[WARN] {w}")
    for e in errors:
        log(f"[ERROR] {e}")

    added = [b for b in order if b not in old]
    changed = [b for b in order if b in old and [round(x, 4) for x in old[b]] != [round(x, 4) for x in override[b]]]
    dropped = [b for b in old if b not in override]
    log("")
    log(f"相对现有 star_rates.json：新增 {len(added)} 个、数值变化 {len(changed)} 个、移除 {len(dropped)} 个")
    if changed:
        log("  变化：" + "、".join(changed))
    if dropped:
        log("  移除：" + "、".join(dropped))

    if errors:
        log(f"\n反算失败：{len(errors)} 个错误，未写文件。")
        return 1

    payload = {
        "comment": "同族不同星只差原料星级，价格比即星级倍率。rates 是通用阶梯（未实测的档回落到它）；"
                   "override 是 items.csv 同族标价实测出来的按族倍率（1★→5★，由 tools/build_star_rates.py 生成）；"
                   "measured 是反算用的实测原价，供核对。",
        "updatedAt": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "rates": {str(t): float(rates[str(t)]) for t in tiers},
        "override": {b: [round4(x) for x in override[b]] for b in order},
        "measured": {b: {str(t): int(measured[b][t]) if float(measured[b][t]).is_integer() else measured[b][t]
                         for t in sorted(measured[b])} for b in order},
    }

    if not args.apply:
        log("\n[DRY-RUN] 未写文件；加 --apply 才会更新 data/star_rates.json")
        return 0

    STAR.parent.mkdir(parents=True, exist_ok=True)
    if STAR.exists():
        backup = STAR.with_name(f"star_rates.backup-{datetime.now():%Y%m%d-%H%M%S}.json")
        shutil.copy2(STAR, backup)
        log(f"\n备份：{backup.relative_to(ROOT)}")

    out = [
        "{",
        f'  "comment": {json.dumps(payload["comment"], ensure_ascii=False)},',
        f'  "updatedAt": "{payload["updatedAt"]}",',
        "  \"rates\": { " + ", ".join(f'"{k}": {fmt_num(v)}' for k, v in payload["rates"].items()) + " },",
        '  "override": {',
    ]
    lines = [f'    "{b}": [{", ".join(fmt_num(x) for x in payload["override"][b])}]' for b in order]
    out.append(",\n".join(lines))
    out.append("  },")
    out.append('  "measured": {')
    lines = []
    for b in order:
        inner = ", ".join(f'"{k}": {v}' for k, v in payload["measured"][b].items())
        lines.append(f'    "{b}": {{ {inner} }}')
    out.append(",\n".join(lines))
    out.append("  }")
    out.append("}")
    STAR.write_text("\n".join(out) + "\n", encoding="utf-8")
    log(f"写入：{STAR.relative_to(ROOT)}（{len(order)} 个族的倍率）")
    log("\n下一步：python build.py   # 重新生成 data/shop-data.json 与 data/shop-data.js")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
