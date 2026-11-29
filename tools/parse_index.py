#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""parse_index.py —— 解析工位商店页 index*.png：每个产物 + 是否带「↑35%」绿箭头。

    python tools/parse_index.py screenshots/tempdir-link --csv tools/out/index_flags.csv
    python tools/parse_index.py screenshots/tempdir-link --apply    # 直接把涨后价折成原价

原理：
  1. OCR 拿到每张卡片的产物名与坐标（5 列网格，按行列聚类）
  2. 卡片右上角有一枚亮绿色箭头 = 当前行情涨价；用颜色阈值统计该窗口里的绿像素
  3. 命中的产物，其记录价若来自制作界面（source=rec_screen），就是涨后价，
     按 floor(价/1.35) 折回原价
"""
from __future__ import annotations

import argparse
import csv
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shot_parse as sp  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
RATE = 0.35
# 亮绿箭头：H 约 50~75，饱和度高；品质盾牌是青绿/蓝紫，饱和度和色相都不同
GREEN_LO = (48, 130, 100)
GREEN_HI = (78, 255, 255)
ARROW_PIXELS = 90


def rows_of(anchors, tol=40):
    out, cur = [], []
    for a in sorted(anchors, key=lambda d: d["y"]):
        if not cur or abs(a["y"] - cur[-1]["y"]) <= tol:
            cur.append(a)
        else:
            out.append(cur)
            cur = [a]
    if cur:
        out.append(cur)
    return out


def has_arrow(img, anchor):
    h, w = img.shape[:2]
    x1 = max(0, int(anchor["x"] - 70))
    x2 = min(w, int(anchor["x"] + 70))
    y1 = max(0, int(anchor["y"] - 130))
    y2 = max(1, int(anchor["y"] - 55))
    crop = img[y1:y2, x1:x2]
    if crop.size == 0:
        return False, 0
    hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
    mask = cv2.inRange(hsv, np.array(GREEN_LO), np.array(GREEN_HI))
    n = int(mask.sum() / 255)
    return n >= ARROW_PIXELS, n


def grid_of(anchors, xtol=45, ytol=40):
    """把 OCR 到的名字坐标聚成 列/行 中心。名字偶尔会被 OCR 连成一行，靠网格拆开。"""
    xs, ys = [], []
    for a in sorted(anchors, key=lambda d: d["x"]):
        if not xs or a["x"] - xs[-1] > xtol:
            xs.append(a["x"])
    for a in sorted(anchors, key=lambda d: d["y"]):
        if not ys or a["y"] - ys[-1] > ytol:
            ys.append(a["y"])
    return xs, ys


def cell_name(engine, img, cx, cy, w=150, h=42):
    """按格子裁出名字条单独 OCR，避免多张卡片被连成一行。"""
    x1, x2 = max(0, int(cx - w / 2)), min(img.shape[1], int(cx + w / 2))
    y1, y2 = max(0, int(cy - h / 2)), min(img.shape[0], int(cy + h / 2))
    crop = img[y1:y2, x1:x2]
    if crop.size == 0:
        return ""
    big = cv2.resize(crop, None, fx=2.2, fy=2.2, interpolation=cv2.INTER_CUBIC)
    res, _ = engine(big)
    best, best_score = "", 0.0
    for item in (res or []):
        text, score = str(item[1]).strip(), float(item[2])
        if sp.CJK.search(text) and len(text) >= 2 and score > best_score:
            best, best_score = text, score
    return best


def card_clusters(anchors, dx=70, dy=95):
    """把 OCR 名字框聚成「一张卡片」。名字换行时会被拆成两段，这里按邻近关系合并。"""
    cards = []
    for a in sorted(anchors, key=lambda d: (d["y"], d["x"])):
        hit = None
        for c in cards:
            if abs(a["x"] - c["x"]) <= dx and abs(a["y"] - c["y"]) <= dy:
                hit = c
                break
        if hit is None:
            cards.append({"x": a["x"], "y": a["y"], "boxes": [a]})
        else:
            hit["boxes"].append(a)
            n = len(hit["boxes"])
            hit["x"] = sum(b["x"] for b in hit["boxes"]) / n
            hit["y"] = sum(b["y"] for b in hit["boxes"]) / n
    return cards


def card_name(engine, img, card):
    boxes = sorted(card["boxes"], key=lambda d: (d["y"], d["x"]))
    x1 = max(0, int(min(b["left"] for b in boxes)) - 8)
    x2 = min(img.shape[1], int(max(b["right"] for b in boxes)) + 8)
    y1 = max(0, int(min(b["top"] for b in boxes)) - 6)
    y2 = min(img.shape[0], int(max(b["bottom"] for b in boxes)) + 6)
    crop = img[y1:y2, x1:x2]
    if crop.size == 0:
        return "".join(b["text"] for b in boxes)
    big = cv2.resize(crop, None, fx=2.5, fy=2.5, interpolation=cv2.INTER_CUBIC)
    res, _ = engine(big)
    parts = [str(it[1]).strip() for it in (res or []) if sp.CJK.search(str(it[1]))]
    return "".join(parts) if parts else "".join(b["text"] for b in boxes)


def axis_centers(values, gap, limit):
    """一维聚类得到列/行中心（不做外推，避免把表头也算成一行）。"""
    vals = sorted(values)
    centers = []
    for v in vals:
        if not centers or v - centers[-1] > gap:
            centers.append(v)
    return centers


def parse_one(engine, path: Path):
    items = sp.ocr(engine, path)
    img = sp.imread(path)
    if img is None:
        return []
    h, w = img.shape[:2]
    anchors = [d for d in items
               if sp.CJK.search(d["text"]) and "%" not in d["text"] and len(d["text"]) >= 2]
    if not anchors:
        return []
    # 只用「宽度正常」的名字框定网格，被并成一行的超宽框不参与
    reliable = [a for a in anchors if (a["right"] - a["left"]) < 170]
    xs = axis_centers([a["x"] for a in reliable], 45, w)
    ys = axis_centers([a["y"] for a in reliable], 70, h)
    out = []
    for cy in ys:
        for cx in xs:
            name = cell_name(engine, img, cx, cy, w=150, h=64)
            if not name:
                continue
            flag, n = has_arrow(img, {"x": cx, "y": cy - 20})
            out.append({"name": name, "risen": flag, "green_px": n,
                        "x": round(cx), "y": round(cy), "image": path.name})
    return out


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("dir", nargs="?", default="screenshots/tempdir-link")
    ap.add_argument("--csv")
    ap.add_argument("--apply", action="store_true", help="把命中产物的涨后价折成原价写回 items.csv")
    args = ap.parse_args()

    target = ROOT / args.dir if not Path(args.dir).is_absolute() else Path(args.dir)
    engine = sp.get_engine()
    rows = []
    for p in sorted(target.rglob("index*.png")):
        got = parse_one(engine, p)
        # 名字换行会被切成两段（如「森镜木鼓」/「镜木鼓」），同列里只保留最长的那个
        for g in got:
            dup = next((o for o in got
                        if o is not g and o["name"] != g["name"]
                        and g["name"] in o["name"] and abs(o["x"] - g["x"]) < 60), None)
            if dup is not None:
                if g["risen"]:
                    dup["risen"] = True
                continue
            rows.append(g)
        hit = [g["name"] for g in got if g["risen"]]
        print(f"{p.parent.name}/{p.name}: {len(got)} 个产物，带箭头 {len(hit)} 个 -> {'、'.join(hit) if hit else '无'}")

    if args.csv:
        out = ROOT / args.csv
        with out.open("w", encoding="utf-8-sig", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            w.writeheader()
            w.writerows(rows)
        print(f"\n[csv] -> {out.relative_to(ROOT)}")
    if not args.apply:
        return 0

    risen = {r["name"] for r in rows if r["risen"]}
    item_path = ROOT / "data" / "items.csv"
    with item_path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        fields = reader.fieldnames
        items = list(reader)

    changed = []
    for it in items:
        base = it["name"]
        bare = base
        for t in ("普通", "优质", "卓越", "完美", "臻品"):
            if bare.startswith(t) and len(bare) > len(t):
                bare = bare[len(t):]
                break
        if bare not in risen:
            continue
        if it.get("source") != "rec_screen":
            continue          # 背包图来的价格已按徽标判定过，不重复折算
        try:
            price = int(float(it["price"]))
        except (TypeError, ValueError):
            continue
        new = int(price / (1 + RATE))
        if new <= 0 or new == price:
            continue
        changed.append((it["name"], price, new))
        it["price"] = str(new)
        it["note"] = (it.get("note") or "") + f"；{price} 为涨后价，index 箭头确认"

    print(f"\n命中并从涨后价折回原价：{len(changed)} 条")
    for name, old, new in changed:
        print(f"  {name:14s} {old} -> {new}")
    with item_path.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        for r in items:
            w.writerow({k: r.get(k, "") for k in fields})
    print("[apply] 已写回 data/items.csv")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
