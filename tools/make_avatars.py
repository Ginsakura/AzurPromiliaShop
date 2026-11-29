#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""make_avatars.py —— 把 data/icons 里的物品贴图整理成网页用小方图（avatar）。

背景：
    data/icons/<物品名>.png 是从背包截图里切的，切的时候把背包界面的
    「↑35%」涨价角标也一起框进去了。那个角标是截图当天的行情，落到网页上
    会误导（看起来像每件东西都在涨价），所以在生成 avatar 时去掉。

去角标的做法：
    按颜色找出角标那块（青绿、低饱和、贴着卡片右边缘的圆章），
    然后把图片裁到角标左边界为止 —— 物品贴图本来就画在卡片左半边，
    裁剪不动它的像素尺寸，只是后面补一圈底色把方图补齐。

产物：
    data/avatars/<图标名>.png     96×96 方图
    data/avatars/manifest.json    每个文件是否去过角标、原始来源

用法：
    python tools/make_avatars.py            # 生成／刷新
    python tools/make_avatars.py --sheet    # 顺便出核对表 tools/out/avatars_sheet.png
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
ICON_DIR = ROOT / "data" / "icons"
RECIPE_DIR = ICON_DIR / "recipe"
TPL_DIR = ROOT / "data" / "templates" / "materials"
OUT_DIR = ROOT / "data" / "avatars"
SIZE = 96

# 角标那枚青绿圆章的 HSV 区间（实测：H 72~77 / S 60~100 / V 144~176）
BADGE_HSV = ((62, 92), (30, 120), (120, 215))


def read_png(path: Path):
    data = np.fromfile(str(path), dtype=np.uint8)
    if data.size == 0:
        return None
    return cv2.imdecode(data, cv2.IMREAD_COLOR)


def write_png(path: Path, img) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    ok, buf = cv2.imencode(".png", img, [cv2.IMWRITE_PNG_COMPRESSION, 9])
    if ok:
        buf.tofile(str(path))


def find_badge(img) -> tuple[int, int] | None:
    """返回角标的左边界与上边界；找不到返回 None。

    校验四件事，避免把青绿色的物品自己当成角标：
      面积 400~2600、外接框接近正方形、右边贴着图边、整体落在右半边。
    """
    h, w = img.shape[:2]
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    hh, ss, vv = hsv[..., 0].astype(int), hsv[..., 1].astype(int), hsv[..., 2].astype(int)
    mask = (((hh >= BADGE_HSV[0][0]) & (hh <= BADGE_HSV[0][1]))
            & ((ss >= BADGE_HSV[1][0]) & (ss <= BADGE_HSV[1][1]))
            & ((vv >= BADGE_HSV[2][0]) & (vv <= BADGE_HSV[2][1]))).astype(np.uint8) * 255
    mask[:, :int(w * 0.42)] = 0
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, _lab, stats, _cent = cv2.connectedComponentsWithStats(mask, 8)
    if n <= 1:
        return None
    i = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    x, y, bw, bh, area = (int(v) for v in stats[i])
    if not (400 <= area <= 2600):
        return None
    if not (0.6 <= bw / max(bh, 1) <= 1.7):
        return None
    if x + bw < w * 0.92:          # 角标被卡片右边裁掉，一定顶到右边缘
        return None
    if bh < h * 0.2:
        return None
    return x, y


def border_color(img) -> np.ndarray:
    """用四周一圈像素的中位数当补边色，比整图均值更接近背景。"""
    ring = np.concatenate([
        img[0, :], img[-1, :], img[:, 0], img[:, -1],
    ])
    return np.median(ring, axis=0).astype(np.uint8)


def square(img, size: int = SIZE):
    h, w = img.shape[:2]
    s = max(h, w)
    canvas = np.zeros((s, s, 3), np.uint8)
    canvas[:] = border_color(img)
    oy, ox = (s - h) // 2, (s - w) // 2
    canvas[oy:oy + h, ox:ox + w] = img
    if s != size:
        canvas = cv2.resize(canvas, (size, size), interpolation=cv2.INTER_AREA)
    return canvas


def process(img):
    """去角标 + 补方图。返回 (图, 是否去过角标)。"""
    h, w = img.shape[:2]
    box = find_badge(img)
    cropped = False
    if box is not None and box[0] >= int(w * 0.42):
        img = img[:, :max(24, box[0] - 2)]
        cropped = True
    return square(img), cropped


def contact_sheet(entries, out: Path) -> None:
    from PIL import Image, ImageDraw, ImageFont
    cell, cols = 104, 10
    rows = (len(entries) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * (cell + 18)), (246, 242, 234))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 11)
    for i, (name, flagged) in enumerate(entries):
        img = read_png(OUT_DIR / f"{name}.png")
        if img is None:
            continue
        r, c = divmod(i, cols)
        sheet.paste(Image.fromarray(img[:, :, ::-1]), (c * cell + 4, r * (cell + 18) + 4))
        draw.text((c * cell + 4, r * (cell + 18) + 100), name[:12], font=font,
                  fill=(190, 60, 40) if flagged else (40, 38, 34))
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out)


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for stale in OUT_DIR.glob("*.png"):     # 名字变了就别留旧图
        stale.unlink()

    manifest: dict[str, dict] = {}
    made = flagged = 0
    order: list[tuple[str, bool]] = []

    def put(dest: Path, img, source: str, badge: bool = False) -> None:
        nonlocal made
        write_png(dest, img)
        manifest[dest.name] = {"source": source, "badge_removed": badge}
        made += 1

    # 1) 配方屏里抠出来的成品大图：干净、没有行情角标，优先用
    for path in sorted(RECIPE_DIR.glob("*.png")):
        img = read_png(path)
        if img is None:
            continue
        put(OUT_DIR / path.name, square(img), "recipe")

    # 2) 背包截图切出来的贴图：要先把「↑35%」角标裁掉
    for path in sorted(ICON_DIR.glob("*.png")):
        if path.name in manifest:
            continue
        img = read_png(path)
        if img is None:
            print(f"[WARN] 读不到 {path.name}")
            continue
        out, cropped = process(img)
        put(OUT_DIR / path.name, out, "icons", cropped)
        order.append((path.stem, cropped))
        flagged += int(cropped)

    # 3) 配方屏的材料模板：背包里没拍到的材料靠它兜底
    for path in sorted(TPL_DIR.glob("*.png")):
        name = path.stem.split("_", 1)[-1]
        if f"{name}.png" in manifest:
            continue
        img = read_png(path)
        if img is None:
            continue
        put(OUT_DIR / f"{name}.png", square(img), "templates")

    OUT_DIR.joinpath("manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")

    by_src: dict[str, int] = {}
    for v in manifest.values():
        by_src[v["source"]] = by_src.get(v["source"], 0) + 1
    print(f"avatar 库：{made} 张（" + "  ".join(f"{k} {v}" for k, v in sorted(by_src.items()))
          + f"；裁掉角标 {flagged} 张）")
    print(f"  产物 {OUT_DIR}")
    if "--sheet" in sys.argv:
        entries = [(p.stem, manifest.get(p.name, {}).get("badge_removed", False))
                   for p in sorted(OUT_DIR.glob("*.png"))]
        contact_sheet(entries, ROOT / "tools" / "out" / "avatars_sheet.png")
        print("  核对表 tools/out/avatars_sheet.png")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
