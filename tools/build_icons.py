#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""build_icons.py —— 从物品截图的背包卡片里，给每个物品切出图标，建成图标库。

    python tools/build_icons.py screenshots/tempdir-item

产物：
    data/icons/<物品名>.png     裁好的图标（96×96，等比缩放居中）
    data/icons/index.json       每张图的 32×32 灰度描述子 + 色相直方图，供配方屏反查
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
ICON_DIR = ROOT / "data" / "icons"
SIZE = 96
DESC = 32


def sprite_bbox(crop):
    """在卡片里找出真正有颜色的那一坨（跳过米色背景和阴影）。"""
    hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
    sat = hsv[..., 1]
    val = hsv[..., 2]
    mask = (((sat > 55) & (val > 35)) | (val < 110)).astype(np.uint8) * 255
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, _, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
    if n <= 1:
        return None
    idx = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    x, y, w, h, area = stats[idx]
    if area < 200 or w < 12 or h < 12:
        return None
    return int(x), int(y), int(x + w), int(y + h)


def normalize_icon(img) -> np.ndarray:
    h, w = img.shape[:2]
    side = max(h, w)
    canvas = np.full((side, side, 3), img.reshape(-1, 3).mean(axis=0).astype(np.uint8), np.uint8)
    oy, ox = (side - h) // 2, (side - w) // 2
    canvas[oy:oy + h, ox:ox + w] = img
    return cv2.resize(canvas, (SIZE, SIZE), interpolation=cv2.INTER_AREA)


def sprite_mask(icon) -> np.ndarray:
    """贴图像素 = 有明显饱和度或偏暗的像素；米色卡底和浅蓝圆底盘都会被排除。"""
    hsv = cv2.cvtColor(icon, cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 1] > 60) & (hsv[..., 2] > 40)) | (hsv[..., 2] < 140)
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    return m.astype(bool)


def descriptor(icon) -> dict:
    """两路特征：颜色直方图（认材质/色系）+ 去背景后的灰度形状（认轮廓）。"""
    mask = sprite_mask(icon)
    px = icon[mask]
    hist = np.zeros(512, np.float32)
    if len(px):
        q = (px // 32).astype(np.int32)
        idx = q[:, 0] * 64 + q[:, 1] * 8 + q[:, 2]
        np.add.at(hist, idx, 1)
        hist /= hist.sum()

    shape = np.full((DESC, DESC), 128, np.uint8)
    ys, xs = np.where(mask)
    if len(xs) > 20:
        crop = icon[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        cm = mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
        gray = np.where(cm, gray, 128).astype(np.uint8)
        h, w = gray.shape
        s = max(h, w)
        can = np.full((s, s), 128, np.uint8)
        can[(s - h) // 2:(s - h) // 2 + h, (s - w) // 2:(s - w) // 2 + w] = gray
        shape = cv2.resize(can, (DESC, DESC), interpolation=cv2.INTER_AREA)
    sf = shape.astype(np.float32)
    sf = (sf - sf.mean()) / (sf.std() + 1e-6)
    return {"hist": [round(float(v), 5) for v in hist],
            "shape": [round(float(v), 3) for v in sf.flatten()]}


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "screenshots" / "tempdir-item"
    if not target.is_absolute():
        target = ROOT / target
    engine = sp.get_engine()
    files = sorted(target.rglob("*.png")) if target.is_dir() else [target]
    ICON_DIR.mkdir(parents=True, exist_ok=True)
    index = {}
    if (ICON_DIR / "index.json").exists():
        index = json.loads((ICON_DIR / "index.json").read_text(encoding="utf-8"))

    made, skipped = 0, []
    for path in files:
        img = sp.imread(path)
        if img is None:
            skipped.append((path.name, "读不到"))
            continue
        items = sp.ocr(engine, path)
        if sp.classify(items) != "bag":
            skipped.append((path.name, "不是背包卡片"))
            continue
        records, _ = sp.parse_bag(items, img.shape[1], img, engine)
        for rec in records:
            x1, y1, x2, y2 = rec["box"]
            # 图标在卡片右半边
            ix1 = int(x1 + (x2 - x1) * 0.52)
            crop = img[max(0, y1):y2, max(0, ix1):x2]
            if crop.size == 0:
                continue
            box = sprite_bbox(crop)
            if box is None:
                skipped.append((rec["name"], "切不出图标"))
                continue
            bx1, by1, bx2, by2 = box
            icon = normalize_icon(crop[by1:by2, bx1:bx2])
            sp.imwrite(ICON_DIR / f"{rec['name']}.png", icon)
            index[rec["name"]] = descriptor(icon)
            made += 1

    (ICON_DIR / "index.json").write_text(json.dumps(index, ensure_ascii=False), encoding="utf-8")
    print(f"图标库：{len(index)} 个物品（本次新增/覆盖 {made} 个，来自 {len(files)} 张截图）")
    if skipped:
        print(f"跳过 {len(skipped)} 处：")
        for name, why in skipped[:10]:
            print(f"  {name} - {why}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
