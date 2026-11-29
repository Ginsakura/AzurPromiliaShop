#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""watch.py —— 你翻页，我抓帧：只在画面真的变了的时候存一张。

用在「对话内协作采集」：我先把它开成后台任务，你回到游戏按顺序翻界面，
停下来看两秒就够（默认 1.2s 采一次）；回到对话框说一声，我停掉它再批量解析。

    python tools/watch.py                       # 默认盯 AzurPromilia 这个窗口
    python tools/watch.py --seconds 240         # 最多跑 4 分钟
    python tools/watch.py --interval 0.8 --max 120

只认前台窗口标题含 `--title` 的帧，切回浏览器/编辑器时不录，省得把聊天窗口拍进去。
"""
from __future__ import annotations

import argparse
import ctypes
import time
from datetime import datetime
from pathlib import Path

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parent.parent
LIVE = ROOT / "screenshots" / "live"
STOP = ROOT / "_collect" / "stop"


def foreground_title() -> str:
    user32 = ctypes.windll.user32
    hwnd = user32.GetForegroundWindow()
    n = user32.GetWindowTextLengthW(hwnd)
    if n <= 0:
        return ""
    buf = ctypes.create_unicode_buffer(n + 1)
    user32.GetWindowTextW(hwnd, buf, n + 1)
    return buf.value


def grab():
    from PIL import ImageGrab
    return ImageGrab.grab()


def thumb(img) -> Image.Image:
    return img.convert("L").resize((64, 36), Image.BILINEAR)


def diff(a: Image.Image, b: Image.Image) -> float:
    if b is None:
        return 999.0
    hist = ImageChops.difference(a, b).histogram()
    total = sum(hist)
    mean = sum(i * v for i, v in enumerate(hist[:256])) / max(total, 1)
    return mean


def main() -> int:
    try:
        import sys
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    ap = argparse.ArgumentParser(description="画面变了就存一张")
    ap.add_argument("--title", default="", help="可选：只录前台标题包含这段字的帧（游戏在主屏常驻时不需要）")
    ap.add_argument("--interval", type=float, default=1.2)
    ap.add_argument("--max", type=int, default=80, help="最多存多少张")
    ap.add_argument("--seconds", type=int, default=600, help="最长跑多久")
    ap.add_argument("--threshold", type=float, default=2.0, help="灰度平均差超过这个就算换屏了")
    ap.add_argument("--quality", type=int, default=88)
    args = ap.parse_args()

    LIVE.mkdir(parents=True, exist_ok=True)
    STOP.parent.mkdir(parents=True, exist_ok=True)
    if STOP.exists():
        STOP.unlink()

    stamp = datetime.now().strftime("%H%M%S")
    last_t = None
    saved = 0
    t0 = time.time()
    print(f"watch: interval={args.interval}s max={args.max} "
          f"title={args.title or '(不过滤)'} 只抓主屏", flush=True)

    while saved < args.max and time.time() - t0 < args.seconds:
        if STOP.exists():
            print("watch: stop file", flush=True)
            break
        if args.title and args.title.lower() not in foreground_title().lower():
            time.sleep(args.interval)
            continue
        try:
            img = grab()
        except Exception as exc:  # noqa: BLE001
            print(f"watch: grab failed {exc}", flush=True)
            time.sleep(args.interval)
            continue
        t = thumb(img)
        d = diff(t, last_t)
        if d >= args.threshold:
            saved += 1
            path = LIVE / f"watch-{stamp}-{saved:02d}.jpg"
            img.convert("RGB").save(path, quality=args.quality)
            print(f"+ {path.name}  diff={d:.1f}  {img.width}x{img.height}", flush=True)
            last_t = t
        time.sleep(args.interval)

    print(f"watch: done, {saved} frames", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
