#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""icon_probe.py —— 试验：从背包截图抠一个图标，去配方截图里找同款。

用法：
    python tools/icon_probe.py screenshots/bag_mat.png 226 96 292 188 screenshots/rec_wood.png
"""
import sys
from pathlib import Path

import cv2
import numpy as np


def crop(path, box):
    img = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if img is None:
        raise SystemExit(f"读不到：{path}")
    x1, y1, x2, y2 = box
    return img[y1:y2, x1:x2]


def match_multi_scale(template, scene, scales, topk=5):
    th, tw = template.shape[:2]
    hits = []
    scene_gray = cv2.cvtColor(scene, cv2.COLOR_BGR2GRAY) if scene.ndim == 3 else scene
    tpl_gray = cv2.cvtColor(template, cv2.COLOR_BGR2GRAY) if template.ndim == 3 else template
    for s in scales:
        w, h = int(tw * s), int(th * s)
        if w < 8 or h < 8 or w >= scene_gray.shape[1] or h >= scene_gray.shape[0]:
            continue
        t = cv2.resize(tpl_gray, (w, h), interpolation=cv2.INTER_AREA)
        res = cv2.matchTemplate(scene_gray, t, cv2.TM_CCOEFF_NORMED)
        _, maxv, _, maxloc = cv2.minMaxLoc(res)
        hits.append((maxv, s, maxloc[0], maxloc[1], w, h))
    hits.sort(reverse=True)
    return hits[:topk]


def main():
    if len(sys.argv) < 7:
        print(__doc__)
        return 1
    bag, x1, y1, x2, y2, recipe = sys.argv[1], *map(int, sys.argv[2:6]), sys.argv[6]
    tpl = crop(bag, (x1, y1, x2, y2))
    scene = cv2.imread(recipe, cv2.IMREAD_UNCHANGED)
    print(f"template {tpl.shape[1]}x{tpl.shape[0]} from {Path(bag).name}")
    print(f"scene    {scene.shape[1]}x{scene.shape[0]} {Path(recipe).name}")
    for score, s, x, y, w, h in match_multi_scale(tpl, scene, np.arange(0.35, 1.35, 0.05)):
        print(f"  score={score:.3f} scale={s:.2f} at ({x},{y}) size {w}x{h}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
