# -*- coding: utf-8 -*-
"""从一张确认有徽标的截图里，抠出「↑35%」绿章作为模板，存到 data/templates/badge.png。

用法：
    python tools/make_badge_template.py screenshots/bag_food_b.png 普通甘味酱菜
"""
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shot_parse as sp  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "templates"


def main() -> int:
    """导出徽标模板，供 detect_badge 做模板匹配。"""
    img_rel, target = sys.argv[1], sys.argv[2]
    engine = sp.get_engine()
    path = ROOT / img_rel if not Path(img_rel).is_absolute() else Path(img_rel)
    items = sp.ocr(engine, path)
    img = sp.imread(path)
    h, w = img.shape[:2]
    anchors = sorted([d for d in items if sp.QTY.search(d["text"])], key=lambda d: (d["y"], d["x"]))
    ys = sorted(a["y"] for a in anchors)
    diffs = [b - a for a, b in zip(ys, ys[1:]) if 40 < b - a < 400]
    pitch = sorted(diffs)[len(diffs) // 2] if diffs else 127.0
    scale = max(70.0, pitch * 0.95) / 118.0

    for a in anchors:
        side = a["x"] < w / 2
        label = next((d["text"] for d in items
                      if sp.CJK.search(d["text"]) and abs(d["y"] - a["y"]) < 30
                      and (d["x"] < w / 2) == side and "数量" not in d["text"]), "")
        if label != target:
            continue
        x1 = max(0, int(a["x"] - 110 * scale))
        x2 = min(w, int(a["x"] + 25 * scale))
        y1 = max(0, int(a["top"] + 18 * scale))
        y2 = min(h, int(a["top"] + 128 * scale))
        crop = img[y1:y2, x1:x2]
        hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
        green = cv2.inRange(hsv, np.array((50, 55, 55)), np.array((108, 255, 255)))
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (max(5, int(25 * scale) | 1),) * 2)
        filled = cv2.morphologyEx(green, cv2.MORPH_CLOSE, k)
        n, _, stats, _ = cv2.connectedComponentsWithStats(filled, 8)
        idx = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        bx, by, bw, bh = (stats[idx, 0], stats[idx, 1], stats[idx, 2], stats[idx, 3])
        pad = int(6 * scale)
        tpl = crop[max(0, by - pad):by + bh + pad, max(0, bx - pad):bx + bw + pad]
        OUT.mkdir(parents=True, exist_ok=True)
        dst = OUT / "badge.png"
        sp.imwrite(dst, tpl)
        print(f"template {tpl.shape[1]}x{tpl.shape[0]} -> {dst.relative_to(ROOT)}")
        return 0
    print(f"没找到「{target}」这张卡片")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
