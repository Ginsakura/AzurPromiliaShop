#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""list_unresolved.py —— 把所有「没认全」的配方列成清单，附材料图标切片，供人工补。

    python tools/list_unresolved.py

产物：
    tools/out/unresolved/         每个未识别槽位的图标切片（<产物>_槽N.png）
    tools/out/unresolved.md       清单（Markdown 表格，可直接照着填）
"""
from __future__ import annotations

import csv
import sys
from collections import defaultdict
from pathlib import Path

import cv2

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shot_parse as sp  # noqa: E402
import parse_recipes as pr  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "tools" / "out" / "unresolved"
RATE = 0.35


def family(name: str) -> str:
    for t in ("普通", "优质", "卓越", "完美", "臻品"):
        if name.startswith(t) and len(name) > len(t):
            return name[len(t):]
    return name


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    OUT.mkdir(parents=True, exist_ok=True)
    engine = sp.get_engine()
    matcher = pr.Matcher(ROOT / "data" / "templates" / "materials")
    inv = pr.load_inventory(ROOT / "tools" / "out" / "tempdir_draft.csv")

    files = [p for p in sorted((ROOT / "screenshots" / "tempdir-link").rglob("*.png"))
             if not p.name.lower().startswith("index")]
    bad = []          # (产物, 槽位, need, owned, 次选, 分数, 切片路径, 截图)
    for path in files:
        items = sp.ocr(engine, path)
        img = sp.imread(path)
        if img is None or not any("售价" in d["text"] for d in items):
            continue
        res = pr.parse_one(engine, matcher, path, inv)
        if not res:
            continue
        for m in res["materials"]:
            if m["ingredient"] != "?":
                continue
            # 重新按槽位裁一次图标存图，方便人工认
            labels = [d for d in sp_items(items) if d["y"] > 0]
            icon_path = None
            for d in labels:
                got = pr.read_count(engine, img, d)
                if got and got == (m["owned"], m["need"]):
                    icon = sp.crop_ingredient_icon(img, d)
                    if icon is not None:
                        name = f"{res['product']}_槽{m['slot']}.png".replace("/", "_")
                        sp.imwrite(OUT / name, icon)
                        icon_path = name
                    break
            bad.append((res["product"], m["slot"], m["need"], m["owned"],
                        m["cand2"], m["score"], icon_path, str(path.relative_to(ROOT))))

    # 物品库里完全没有配方的成品/半成品（含同族继承后仍无）
    with (ROOT / "data/items.csv").open(encoding="utf-8-sig", newline="") as f:
        items_all = list(csv.DictReader(f))
    with (ROOT / "data/recipes.csv").open(encoding="utf-8-sig", newline="") as f:
        recipes = list(csv.DictReader(f))
    have = {r["product"] for r in recipes}
    have_fam = {family(p) for p in have}
    no_recipe = [i["name"] for i in items_all
                 if i["category"] in ("成品", "半成品")
                 and i["name"] not in have and family(i["name"]) not in have_fam]

    lines = ["# 未识别 / 未入库的配方清单", ""]
    lines.append(f"共 {len(bad)} 处材料没认出来（对应 {len({b[0] for b in bad})} 个产物），"
                 f"另有 {len(no_recipe)} 个产物完全没有配方。")
    lines.append("")
    if bad:
        lines.append("## 一、材料没认出来（整道菜暂不入库）")
        lines.append("")
        lines.append("| 产物 | 槽位 | 需要 | 拥有 | 次选（可能是它） | 分数 | 图标切片 | 截图 |")
        lines.append("| --- | --- | --- | --- | --- | --- | --- | --- |")
        for prod, slot, need, owned, cand2, score, icon, image in sorted(bad):
            lines.append(f"| {prod} | #{slot} | ×{need} | {owned} | {cand2 or '—'} | {score:.2f} | "
                         f"{icon or '切不出'} | `{Path(image).name}` |")
        lines.append("")
    if no_recipe:
        lines.append("## 二、完全没配方的产物")
        lines.append("")
        for n in sorted(no_recipe):
            lines.append(f"- {n}")
        lines.append("")
    lines.append("## 怎么补")
    lines.append("")
    lines.append("1. 对着 `tools/out/unresolved/` 里的图标切片，认出是什么材料")
    lines.append("2. 如果模板库里没有这个贴图：把切片改名成 `<编号>_<材料名>.png` 放进 `data/templates/materials/`")
    lines.append("3. 重跑：`parse_recipes.py` → `finalize_recipes.py --apply --replace` → `build.py`")
    lines.append("4. 或者直接在 `data/recipes.csv` 里手写：`产物,材料,数量,高,手填`")

    (ROOT / "tools/out/unresolved.md").write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines))


def sp_items(items):
    return items


if __name__ == "__main__":
    raise SystemExit(main())
