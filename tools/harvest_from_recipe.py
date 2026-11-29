#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""harvest_from_recipe.py —— 从配方／制作截图里抠出产物贴图，补齐背包截图没拍到的成品。

背包截图（data/icons）只覆盖了 127 个物品，剩下的一批手工／烹饪成品只在
配方屏里出过镜：屏幕右侧那张白卡上印着产物的大图，而且没有行情角标，正好用。

做法：
    1. OCR 顶部标题拿到产物名（结果缓存在 tools/out/recipe_products.json，
       第二次跑不用重新 OCR）；
    2. 在白卡范围内按「有饱和度或偏暗」抠出最大的一块；
    3. 补成方图，存成 96×96。

产物：
    data/icons/recipe/<产物名>.png

用法：
    python tools/harvest_from_recipe.py                 # 用缓存
    python tools/harvest_from_recipe.py --refresh       # 重新 OCR
    python tools/harvest_from_recipe.py --only 雕花首饰盒
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shot_parse as sp  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "screenshots" / "tempdir-link"
OUT_DIR = ROOT / "data" / "icons" / "recipe"
CACHE = ROOT / "tools" / "out" / "recipe_products.json"
SIZE = 96

# 白卡在整个截图里的相对位置（实测各配方屏一致）
CARD_ROI = (0.47, 0.09, 0.97, 0.60)

SKIP_WORDS = ("制作", "加工", "添加", "心愿", "升星", "售价", "拥有", "数量", "库存")


def product_name(items) -> str | None:
    head = [d for d in items
            if d["y"] < 110 and sp.CJK.search(d["text"])
            and not any(k in d["text"] for k in SKIP_WORDS)]
    if not head:
        return None
    return max(head, key=lambda d: (d["bottom"] - d["top"]))["text"]


def scan(refresh: bool) -> dict[str, str]:
    """截图相对路径 -> 产物名"""
    if CACHE.exists() and not refresh:
        return json.loads(CACHE.read_text(encoding="utf-8"))
    engine = sp.get_engine()
    files = [p for p in sorted(SRC.rglob("*.png")) if not p.name.lower().startswith("index")]
    found: dict[str, str] = {}
    for path in files:
        name = product_name(sp.ocr(engine, path))
        if name:
            found[str(path.relative_to(SRC)).replace("\\", "/")] = name
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    CACHE.write_text(json.dumps(found, ensure_ascii=False, indent=2), encoding="utf-8")
    return found


def extract(img):
    """在白卡 ROI 里找出产物那一坨，补成方图。"""
    h, w = img.shape[:2]
    x1, y1, x2, y2 = CARD_ROI
    roi = img[int(h * y1):int(h * y2), int(w * x1):int(w * x2)]
    if roi.size == 0:
        return None
    hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)
    mask = (((hsv[..., 1] > 45) & (hsv[..., 2] > 40)) | (hsv[..., 2] < 120)).astype(np.uint8) * 255
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, _lab, stats, _cent = cv2.connectedComponentsWithStats(mask, 8)
    if n <= 1:
        return None
    i = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    x, y, bw, bh, area = (int(v) for v in stats[i])
    if area < 400 or bw < 16 or bh < 16:
        return None
    crop = roi[y:y + bh, x:x + bw]
    side = max(bh, bw)
    canvas = np.full((side, side, 3), (248, 246, 240), np.uint8)
    oy, ox = (side - bh) // 2, (side - bw) // 2
    canvas[oy:oy + bh, ox:ox + bw] = crop
    return cv2.resize(canvas, (SIZE, SIZE), interpolation=cv2.INTER_AREA)


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ap = argparse.ArgumentParser(description="从配方截图抠产物贴图")
    ap.add_argument("--refresh", action="store_true", help="重新 OCR（默认读缓存）")
    ap.add_argument("--only", nargs="*", help="只处理这些产物名")
    args = ap.parse_args()

    names = scan(args.refresh)
    wanted = set(args.only) if args.only else None
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    made, failed = 0, []
    seen: set[str] = set()
    for rel, name in sorted(names.items()):
        if wanted is not None and name not in wanted:
            continue
        if name in seen:
            continue
        img = sp.imread(SRC / rel)
        if img is None:
            failed.append((name, "读不到截图"))
            continue
        icon = extract(img)
        if icon is None:
            failed.append((name, "卡上没抠到产物"))
            continue
        sp.imwrite(OUT_DIR / f"{name}.png", icon)
        seen.add(name)
        made += 1

    print(f"配方屏产物贴图：{made} 张 -> {OUT_DIR.relative_to(ROOT)}")
    if failed:
        print(f"跳过 {len(failed)} 个：" + "、".join(f"{n}({w})" for n, w in failed[:8]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
