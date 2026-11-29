# -*- coding: utf-8 -*-
"""cluster_repo.py —— 从仓库截图里切图标，聚成新模板（缺名字的留待人工命名）。

    python tools/cluster_repo.py screenshots/tempdir-repo

仓库界面：深色底 + 一排排浅色方形图标卡，卡片下方是数量。
切法：找亮色方形轮廓 -> 裁卡面 -> 只保留中间图标区 -> 与现有模板比对，
      已经认识的不重复入库，只把「没见过」的聚成新簇并导出一张命名表。
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shot_parse as sp  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
TPL_DIR = ROOT / "data" / "templates" / "materials"
OUT_DIR = ROOT / "data" / "templates" / "repo_pending"
MERGE = 0.94
KNOWN = 0.80


def cells(path: Path):
    img = sp.imread(path)
    if img is None:
        return [], None
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    bright = (hsv[..., 2] > 195).astype(np.uint8) * 255
    bright = cv2.morphologyEx(bright, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    cnts, _ = cv2.findContours(bright, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    boxes = []
    for c in cnts:
        x, y, w, h = cv2.boundingRect(c)
        if w < 60 or h < 60 or w > 200 or h > 200:
            continue
        if not (0.75 < w / h < 1.35):
            continue
        boxes.append((x, y, w, h))
    boxes.sort(key=lambda b: (round(b[1] / 60), b[0]))
    return boxes, img


def icon_of(img, box):
    x, y, w, h = box
    pad = int(w * 0.12)
    sub = img[y + pad:y + h - pad, x + pad:x + w - pad]
    if sub.size == 0:
        return None
    side = max(sub.shape[:2])
    can = np.full((side, side, 3), 236, np.uint8)
    oy, ox = (side - sub.shape[0]) // 2, (side - sub.shape[1]) // 2
    can[oy:oy + sub.shape[0], ox:ox + sub.shape[1]] = sub
    return cv2.resize(can, (96, 96), interpolation=cv2.INTER_AREA)


def hist(img):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 1] > 55) & (hsv[..., 2] > 35)) | (hsv[..., 2] < 110)
    px = img[m]
    h = np.zeros(512, np.float32)
    if len(px):
        q = (px // 32).astype(np.int32)
        idx = q[:, 0] * 64 + q[:, 1] * 8 + q[:, 2]
        np.add.at(h, idx, 1)
        h /= h.sum()
    return h.reshape(-1, 1)


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "screenshots" / "tempdir-repo"
    if not target.is_absolute():
        target = ROOT / target

    known = []
    for p in sorted(TPL_DIR.glob("*.png")):
        img = sp.imread(p)
        if img is not None:
            known.append((p.stem.partition("_")[2], hist(img)))

    crops = []
    for path in sorted(target.rglob("*.png")):
        boxes, img = cells(path)
        for b in boxes:
            ic = icon_of(img, b)
            if ic is not None:
                crops.append(ic)
    print(f"仓库截图里切出 {len(crops)} 个图标")

    clusters = []
    for ic in crops:
        h = hist(ic)
        best, best_s = None, -1.0
        for cl in clusters:
            s = float(cv2.compareHist(h, cl["hist"], cv2.HISTCMP_CORREL))
            if s > best_s:
                best, best_s = cl, s
        if best is not None and best_s >= MERGE:
            best["n"] += 1
        else:
            clusters.append({"hist": h, "ic": ic, "n": 1})

    unknown = []
    for cl in clusters:
        best_name, best_s = None, -1.0
        for name, h in known:
            s = float(cv2.compareHist(cl["hist"], h, cv2.HISTCMP_CORREL))
            if s > best_s:
                best_name, best_s = name, s
        cl["known"] = best_name if best_s >= KNOWN else None
        cl["known_score"] = round(best_s, 3)
        if cl["known"] is None:
            unknown.append(cl)

    print(f"聚成 {len(clusters)} 簇，其中 {len(unknown)} 簇在现有模板里找不到")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for i, cl in enumerate(sorted(unknown, key=lambda c: -c["n"]), 1):
        sp.imwrite(OUT_DIR / f"repo{i:02d}.png", cl["ic"])
    if unknown:
        print("新簇代表图 -> " + str(OUT_DIR.relative_to(ROOT)))
        print("（命名方式和 materials 一样：把文件名改成 <编号>_<名称>.png 再跑 sync_labels）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
