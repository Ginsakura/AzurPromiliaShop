#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""cluster_icons.py —— 配方屏材料图标聚类，形成「材料模板库」。

为什么这么做：跨屏（背包 vs 配方）模板匹配会被背景拖累——背包是米色卡面，
配方屏是浅蓝圆盘叠了个灰色刷新按钮。但**同一类屏幕内部的背景完全一致**，
所以先在配方屏之间聚类，同一材料必然聚成一簇；只给每簇命名一次，
以后所有配方屏都能纯靠贴图认出来。

    python tools/cluster_icons.py screenshots/tempdir-link

产物：
    data/templates/materials/<编号>_<名称>.png   每簇的代表图
    data/templates/materials.json                簇 -> 名称 / 成员数
    data/templates/materials_labels.csv          供人工补名字

重跑时会按外形把新簇对回旧编号，所以已经填好的名字不会丢。
"""
from __future__ import annotations

import csv
import json
import sys
from collections import Counter
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shot_parse as sp  # noqa: E402
import build_icons as bi  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
TPL_DIR = ROOT / "data" / "templates" / "materials"
LABEL_CSV = ROOT / "data" / "templates" / "materials_labels.csv"
MERGE_THRESHOLD = 0.94          # 同屏同背景，同一贴图的直方图相关度很高
REMAP_THRESHOLD = 0.80          # 新簇对回旧编号的阈值


def load_inventory():
    inv = {}
    p = ROOT / "tools" / "out" / "tempdir_draft.csv"
    if not p.exists():
        return inv
    with p.open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            q, n = (r.get("qty") or "").strip(), (r.get("name") or "").strip()
            if q and n:
                inv.setdefault(int(float(q)), []).append(n)
    return inv


def descriptor(crop):
    mask = bi.sprite_mask(crop)
    px = crop[mask]
    hist = np.zeros(512, np.float32)
    if len(px):
        q = (px // 32).astype(np.int32)
        idx = q[:, 0] * 64 + q[:, 1] * 8 + q[:, 2]
        np.add.at(hist, idx, 1)
        hist /= hist.sum()
    return hist


def load_old():
    """旧的模板图 + 已填的名字，用来把新簇对回旧编号。"""
    old = {}
    labels = {}
    if LABEL_CSV.exists():
        with LABEL_CSV.open(encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                labels[r["id"]] = (r.get("label") or "").strip()
    for p in sorted(TPL_DIR.glob("*.png")) if TPL_DIR.exists() else []:
        cid = p.stem.split("_")[0]
        img = sp.imread(p)
        if img is not None:
            old[cid] = (descriptor(img), p.stem)
    return old, labels


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "screenshots" / "tempdir-link"
    if not target.is_absolute():
        target = ROOT / target
    engine = sp.get_engine()
    inv = load_inventory()
    old_tpl, old_labels = load_old()

    clusters = []
    total = 0
    files = [p for p in sorted(target.rglob("*.png")) if not p.name.lower().startswith("index")]
    for path in files:
        items = sp.ocr(engine, path)
        img = sp.imread(path)
        if img is None:
            continue
        for d in [x for x in items if sp.COUNT.search(x["text"])]:
            owned = int(sp.COUNT.search(d["text"]).group(1))
            crop = sp.crop_ingredient_icon(img, d)
            if crop is None:
                continue
            total += 1
            hist = descriptor(crop).reshape(-1, 1)
            best, best_score = None, -1.0
            for cl in clusters:
                s = float(cv2.compareHist(hist, cl["hist"], cv2.HISTCMP_CORREL))
                if s > best_score:
                    best, best_score = cl, s
            if best is not None and best_score >= MERGE_THRESHOLD:
                best["members"].append({"image": path.name, "owned": owned})
                best["names"].update(inv.get(owned, []))
            else:
                clusters.append({"hist": hist, "crop": crop,
                                 "members": [{"image": path.name, "owned": owned}],
                                 "names": Counter(inv.get(owned, []))})

    # 新簇对回旧编号（按外形），保留已填名字
    used = set()
    for cl in clusters:
        cl["hist_flat"] = cl["hist"].reshape(-1, 1)
        best_id, best_score = None, -1.0
        for cid, (hist, _stem) in old_tpl.items():
            if cid in used:
                continue
            s = float(cv2.compareHist(cl["hist_flat"], hist.reshape(-1, 1), cv2.HISTCMP_CORREL))
            if s > best_score:
                best_id, best_score = cid, s
        if best_id is not None and best_score >= REMAP_THRESHOLD:
            cl["id"] = best_id
            used.add(best_id)
        else:
            cl["id"] = None

    next_id = max([int(c) for c in used] + [0]) + 1
    for cl in sorted(clusters, key=lambda c: -len(c["members"])):
        if cl["id"] is None:
            cl["id"] = f"{next_id:02d}"
            next_id += 1

    TPL_DIR.mkdir(parents=True, exist_ok=True)
    for p in TPL_DIR.glob("*.png"):
        p.unlink()

    meta, named = [], 0
    for cl in sorted(clusters, key=lambda c: c["id"]):
        cid = cl["id"]
        label = old_labels.get(cid, "")
        if not label:
            top = cl["names"].most_common(1)
            if top and top[0][1] >= max(3, len(cl["members"]) * 0.6):
                label = top[0][0]      # 数量反查只作「候选」，人工可改
        safe = (label or "unknown").replace("/", "_").replace("\\", "_").replace("?", "unknown")
        sp.imwrite(TPL_DIR / f"{cid}_{safe}.png", cl["crop"])
        named += 1 if label else 0
        meta.append({"id": cid, "file": f"{cid}_{safe}.png", "label": label,
                     "count": len(cl["members"]), "votes": dict(cl["names"].most_common(3))})

    (TPL_DIR.parent / "materials.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2),
                                                   encoding="utf-8")
    with LABEL_CSV.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "label", "template_file", "说明"])
        for m in meta:
            w.writerow([m["id"], m["label"], m["file"], "" if m["label"] else "待命名"])

    print(f"配方截图 {len(files)} 张 / 材料图标 {total} 个 -> {len(meta)} 个模板"
          f"（已命名 {named}，待命名 {len(meta) - named}）")
    for m in meta:
        flag = "  " if m["label"] else "? "
        print(f" {flag}#{m['id']} {m['label'] or '待命名':10s} x{m['count']}")
    print(f"\n代表图 -> {TPL_DIR.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
