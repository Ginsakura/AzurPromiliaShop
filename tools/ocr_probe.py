#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""ocr_probe.py —— 快速看清一张截图里 OCR 到底读出了什么。

    python tools/ocr_probe.py screenshots/bag_food_a.png
    python tools/ocr_probe.py screenshots/*.png --min-score 0.5

输出按版面顺序（先上下、再左右）排列：坐标 / 置信度 / 文本。
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_engine():
    try:
        from rapidocr_onnxruntime import RapidOCR
    except ImportError:  # pragma: no cover
        raise SystemExit("缺少 rapidocr_onnxruntime：pip install rapidocr_onnxruntime")
    return RapidOCR()


def normalize(result):
    """兼容不同版本的返回结构，统一成 [(box, text, score), ...]。"""
    if result is None:
        return []
    out = []
    for item in result:
        if not isinstance(item, (list, tuple)) or len(item) < 2:
            continue
        box, text = item[0], item[1]
        score = float(item[2]) if len(item) > 2 and item[2] is not None else 0.0
        out.append((box, str(text), score))
    return out


def sort_reading_order(items):
    def key(it):
        box = it[0]
        ys = [p[1] for p in box]
        xs = [p[0] for p in box]
        cy = sum(ys) / len(ys)
        cx = sum(xs) / len(xs)
        # 行高约 40px，用行带做二级排序
        return (round(cy / 32), cx)
    return sorted(items, key=key)


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="+")
    ap.add_argument("--min-score", type=float, default=0.0)
    args = ap.parse_args()

    engine = load_engine()
    for image in args.images:
        path = Path(image)
        if not path.exists():
            print(f"[skip] 不存在：{path}")
            continue
        result, elapse = engine(str(path))
        items = [it for it in sort_reading_order(normalize(result)) if it[2] >= args.min_score]
        print("=" * 72)
        print(f"{path.name}  识别 {len(items)} 段  "
              f"耗时 {sum(elapse) if elapse else 0:.2f}s")
        for box, text, score in items:
            xs = [p[0] for p in box]
            ys = [p[1] for p in box]
            cx, cy = sum(xs) / len(xs), sum(ys) / len(ys)
            flag = "  " if score >= 0.9 else ("~ " if score >= 0.75 else "? ")
            print(f"{flag}({cx:6.1f},{cy:6.1f})  {score:.2f}  {text}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
