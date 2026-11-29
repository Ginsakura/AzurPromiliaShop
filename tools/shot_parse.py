#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""shot_parse.py —— 把游戏截图解析成结构化数据（P0：只吃文字层）。

    python tools/shot_parse.py screenshots/bag_food_a.png            # 单张，打印
    python tools/shot_parse.py screenshots/*.png --json out.json     # 批量，落 JSON
    python tools/shot_parse.py screenshots/*.png --compare           # 与 items.csv 对账

能识别的版面：
  bag     我的背包（2 列 × N 行卡片）：物品名 / 数量N / 价格 / 35% 徽标
  recipe  制作界面：产物名 / 售价 / 每条材料的 拥有数/需求数（材料名靠图标，P1 再补）
  market  集市行情：今日 / 明日 涨价材料（从文本里抽「」里的词）

输出统一为 JSON：
  {"image": ..., "kind": "bag", "records": [...], "warnings": [...]}
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

CJK = re.compile(r"[\u4e00-\u9fff]")
NUM = re.compile(r"^\d{1,5}$")
QTY = re.compile(r"数量\s*(\d+)")
PRICE_LINE = re.compile(r"售价[：:]\s*(\d+)")
COUNT = re.compile(r"(\d+)\s*/\s*(\d+)")
QUOTED = re.compile(r"「([^」]+)」")
STAR = re.compile(r"^\d$")


def get_engine():
    from rapidocr_onnxruntime import RapidOCR
    return RapidOCR()


def ocr(engine, path: Path):
    result, _ = engine(str(path))
    items = []
    for item in result or []:
        if not isinstance(item, (list, tuple)) or len(item) < 2:
            continue
        box, text = item[0], str(item[1]).strip()
        score = float(item[2]) if len(item) > 2 and item[2] is not None else 0.0
        xs = [p[0] for p in box]
        ys = [p[1] for p in box]
        items.append({
            "text": text,
            "score": score,
            "x": sum(xs) / len(xs),
            "y": sum(ys) / len(ys),
            "left": min(xs), "right": max(xs), "top": min(ys), "bottom": max(ys),
        })
    items.sort(key=lambda d: (d["y"], d["x"]))
    return items


def classify(items) -> str:
    blob = " ".join(d["text"] for d in items)
    if "我的背包" in blob:
        return "bag"
    if "售价" in blob and ("制作" in blob or "升星" in blob):
        return "recipe"
    if "集市行情" in blob or "今日新闻" in blob or "明日预告" in blob:
        return "market"
    # 裁切过的截图没有「我的背包」标题，用「数量N」标签兜底判断背包卡片
    if sum(1 for d in items if QTY.search(d["text"])) >= 2:
        return "bag"
    return "unknown"


def cluster_rows(items, tolerance=55):
    rows, cur = [], []
    for d in items:
        if not cur or abs(d["y"] - cur[-1]["y"]) <= tolerance:
            cur.append(d)
        else:
            rows.append(cur)
            cur = [d]
    if cur:
        rows.append(cur)
    for r in rows:
        r.sort(key=lambda d: d["x"])
    return rows


_BADGE_TPL = None


def load_badge_template():
    """加载徽标模板（data/templates/badge.png），没有就返回 None 走颜色兜底。"""
    global _BADGE_TPL
    if _BADGE_TPL is None:
        path = ROOT / "data" / "templates" / "badge.png"
        _BADGE_TPL = imread(path) if path.exists() else False
    return _BADGE_TPL if _BADGE_TPL is not False else None


def detect_badge(engine, img, anchor, scale):
    """逐格判断「↑XX%」徽标。

    难点：卡片被选中时整块背景是绿色光晕，光靠「绿色多不多」会把选中卡片误判成有徽标。
    可用判据：徽标是一枚**带白字**的绿章（↑35%），光晕里没有白字。所以：
      绿遮罩 -> 闭运算填洞 -> 洞（= 字/箭头）里有多少是近白色
      再结合绿块整体占比，双条件都满足才算徽标。
    返回 (百分比 or None, (绿占比, 白字占比))；百分比 -1 = 确认有徽标但没读出数字。
    """
    import cv2
    import numpy as np
    h, w = img.shape[:2]
    x1 = max(0, int(anchor["x"] - 110 * scale))
    x2 = min(w, int(anchor["x"] + 25 * scale))
    y1 = max(0, int(anchor["top"] + 18 * scale))
    y2 = min(h, int(anchor["top"] + 128 * scale))
    crop = img[y1:y2, x1:x2]
    if crop.size == 0:
        return None, (0.0, 0.0, 0.0)

    hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
    green = cv2.inRange(hsv, np.array((50, 55, 55)), np.array((108, 255, 255)))
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (max(5, int(25 * scale) | 1),) * 2)
    filled = cv2.morphologyEx(green, cv2.MORPH_CLOSE, k)

    area = float(crop.shape[0] * crop.shape[1])
    green_ratio = float(green.sum()) / 255.0 / area
    num, _, stats, _ = cv2.connectedComponentsWithStats(filled, 8)
    if num <= 1:
        return None, (round(green_ratio, 3), 0.0, 0.0)
    idx = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    bx, by, bw, bh = (stats[idx, cv2.CC_STAT_LEFT], stats[idx, cv2.CC_STAT_TOP],
                      stats[idx, cv2.CC_STAT_WIDTH], stats[idx, cv2.CC_STAT_HEIGHT])
    if bw < 4 or bh < 4:
        return None, (round(green_ratio, 3), 0.0, 0.0)

    # 只看这块绿章的外接框：框内「绿章填不上的洞」里有多少是近白色（= 白字/箭头）
    roi_filled = filled[by:by + bh, bx:bx + bw]
    roi_green = green[by:by + bh, bx:bx + bw]
    roi_hsv = hsv[by:by + bh, bx:bx + bw]
    holes = cv2.bitwise_and(roi_filled, cv2.bitwise_not(roi_green))
    white = cv2.inRange(roi_hsv, np.array((0, 0, 185)), np.array((180, 70, 255)))
    white_in_holes = cv2.bitwise_and(holes, white)
    white_ratio = float(white_in_holes.sum()) / 255.0 / float(bw * bh)

    # 主判据：和 data/templates/badge.png 做多尺度模板匹配（徽标是固定贴图，比颜色稳）
    tpl = load_badge_template()
    badge_tpl_ok = tpl is not None
    score = 0.0
    if badge_tpl_ok:
        gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
        tpl_gray = cv2.cvtColor(tpl, cv2.COLOR_BGR2GRAY)
        th, tw = tpl_gray.shape[:2]
        for f in (0.85, 0.95, 1.05, 1.15):
            w2 = max(8, int(tw * scale * f / 1.02))
            h2 = max(8, int(th * scale * f / 1.02))
            if w2 >= gray.shape[1] or h2 >= gray.shape[0]:
                continue
            t = cv2.resize(tpl_gray, (w2, h2), interpolation=cv2.INTER_AREA)
            res = cv2.matchTemplate(gray, t, cv2.TM_CCOEFF_NORMED)
            score = max(score, float(res.max()))

    stat = (round(green_ratio, 3), round(white_ratio, 3), round(score, 3))
    # 三条件同时满足才敢当「可疑徽标」：绿章够大 + 章里有白字 + 与模板够像
    if green_ratio < 0.05 or white_ratio < 0.17 or (badge_tpl_ok and score < 0.60):
        return None, stat

    pad = int(8 * scale)
    sub = crop[max(0, by - pad):min(crop.shape[0], by + bh + pad),
               max(0, bx - pad):min(crop.shape[1], bx + bw + pad)]
    if sub.size == 0:
        return -1, stat
    big = cv2.resize(sub, None, fx=4, fy=4, interpolation=cv2.INTER_LANCZOS4)
    res, _ = engine(big)
    text = "".join(str(t) for _, t, _ in (res or []))
    for n in [int(x) for x in re.findall(r"\d{2,3}", text)]:
        if 10 <= n <= 100:
            return n, stat
        if 100 < n < 200:  # 「↑」箭头常被读成前导 1
            return n - 100, stat
    return -1, stat


def read_price(engine, img, anchor, name_y, scale):
    """整图 OCR 漏掉价格时（多半是个位数贴近金币图标），单独裁价格区放大再认一次。"""
    import cv2
    import numpy as np
    h, w = img.shape[:2]
    tile_left = anchor["x"] - 300 * scale
    x1 = max(0, int(tile_left + 18 * scale))
    x2 = min(w, int(tile_left + 200 * scale))
    y1 = max(0, int(name_y + 22 * scale))
    y2 = min(h, int(name_y + 100 * scale))
    crop = img[y1:y2, x1:x2]
    if crop.size == 0:
        return None, None
    big = cv2.resize(crop, None, fx=3, fy=3, interpolation=cv2.INTER_LANCZOS4)
    res, _ = engine(big)
    best = None
    best_score = 0.0
    for _, text, score in (res or []):
        text = str(text).strip()
        if "%" in text or "数量" in text:
            continue
        for n in re.findall(r"\d{1,5}", text):
            if len(n) > 5:
                continue
            v = int(n)
            if float(score) > best_score:
                best, best_score = v, float(score)
    if best is None:
        return None, None
    return best, round(best_score, 2)


def sprite_bbox(crop, min_area=200):
    """在一小块图里找「有颜色的贴图本体」的外接框（跳过浅色底、阴影、灰色按钮）。"""
    import cv2
    import numpy as np
    hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
    mask = (((hsv[..., 1] > 55) & (hsv[..., 2] > 35)) | (hsv[..., 2] < 110)).astype(np.uint8) * 255
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, _, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
    if n <= 1:
        return None
    idx = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    x, y, w, h, area = stats[idx]
    if area < min_area or w < 10 or h < 10:
        return None
    return int(x), int(y), int(x + w), int(y + h)


def crop_ingredient_icon(img, label, size=96, pad=6):
    """配方屏里「拥有数/需求数」标签正上方就是材料图标。

    标签往上 3~80px 是图标范围，但图标会略微偏右，所以先切一块略宽的窗口，
    再用颜色把贴图本体框出来——这样不管分辨率怎么变，切出来的都居中且不裁边。
    """
    import cv2
    import numpy as np
    h, w = img.shape[:2]
    cx = int(label["x"] + 8)
    x1 = max(0, cx - 52)
    x2 = min(w, cx + 52)
    y1 = max(0, int(label["top"] - 92))
    y2 = min(h, int(label["top"] + 3))
    crop = img[y1:y2, x1:x2]
    if crop.size == 0:
        return None
    box = sprite_bbox(crop, min_area=150)
    if box is None:
        # 纯白/浅色贴图（比如云棉）没有饱和度，轮廓抓不到：退回窗口中心固定比例
        ch, cw = crop.shape[:2]
        side = int(min(ch, cw) * 0.78)
        cx0, cy0 = (cw - side) // 2, max(0, ch - side)
        sub = crop[cy0:cy0 + side, cx0:cx0 + side]
    else:
        bx1, by1, bx2, by2 = box
        sub = crop[max(0, by1 - pad):min(crop.shape[0], by2 + pad),
                   max(0, bx1 - pad):min(crop.shape[1], bx2 + pad)]
    if sub.size == 0:
        return None
    sh, sw = sub.shape[:2]
    side = max(sh, sw)
    canvas = np.full((side, side, 3), 238, np.uint8)
    oy, ox = (side - sh) // 2, (side - sw) // 2
    canvas[oy:oy + sh, ox:ox + sw] = sub
    return cv2.resize(canvas, (size, size), interpolation=cv2.INTER_AREA)


def parse_bag(items, width, img=None, engine=None):
    """以「数量N」标签为锚点切卡片：名字在锚点下 ~15px，价格在下 ~80px。

    之前按行聚类会错位：同一卡片的 名字(y=120) 与 价格(y=187) 间距 67px，
    而相邻卡片的名字只隔 60px，任何单一容差都会串行。用锚点+卡片高度框更稳。
    卡片高度不写死：用同列相邻锚点的 y 差中位数估出「行距」，再按行距缩放窗口，
    这样换个窗口尺寸截图也不会切错。
    """
    records, warnings = [], []
    anchors = [d for d in items if QTY.search(d["text"]) and d["score"] >= 0.5]

    def side_of(x):
        return "left" if x < width / 2 else "right"

    # 估算行距（同一列相邻卡片的 y 差）
    diffs = []
    for side in ("left", "right"):
        ys = sorted(a["y"] for a in anchors if side_of(a["x"]) == side)
        diffs += [b - a for a, b in zip(ys, ys[1:]) if 40 < b - a < 400]
    pitch = sorted(diffs)[len(diffs) // 2] if diffs else 127.0
    tile_h = max(70.0, pitch * 0.95)
    scale = tile_h / 118.0

    for anchor in sorted(anchors, key=lambda d: (d["y"], d["x"])):
        side = side_of(anchor["x"])
        y0, y1 = anchor["y"] - 12 * scale, anchor["y"] + tile_h
        tile = [d for d in items
                if side_of(d["x"]) == side
                and y0 <= d["y"] <= y1
                and d is not anchor
                and d["score"] >= 0.5]

        names = sorted([d for d in tile
                        if CJK.search(d["text"]) and "数量" not in d["text"] and len(d["text"]) >= 2],
                       key=lambda d: d["y"])
        if not names:
            warnings.append(f"锚点 ({anchor['x']:.0f},{anchor['y']:.0f}) 上方没读到物品名")
            continue
        name = names[0]["text"]
        price = None
        price_score = None
        price_source = None
        for d in sorted(tile, key=lambda d: -d["y"]):
            if NUM.match(d["text"]) and d["score"] >= 0.85 and d["y"] > names[0]["y"] + tile_h * 0.25:
                price, price_score = int(d["text"]), d["score"]
                price_source = "tile"
                break
        if price is None and img is not None and engine is not None:
            price, price_score = read_price(engine, img, anchor, names[0]["y"], scale)
            if price is not None:
                price_source = "crop"
        badge_pct = None
        badge_ratio = None
        if img is not None and engine is not None:
            badge_pct, badge_ratio = detect_badge(engine, img, anchor, scale)
        else:  # 没有图像时的退路
            badge_pct = 35 if any("35%" in d["text"] for d in tile) else None
        if badge_pct is None:
            badge_state = "no"
        elif badge_pct == -1:
            badge_state = "unknown"
            warnings.append(f"{name}：看到绿色徽标但没读出百分比，待确认")
        else:
            badge_state = "yes"
        badge = badge_state == "yes"
        if price is None:
            warnings.append(f"{name}：没读到价格（卡片可能被裁）")
        records.append({
            "name": name,
            "qty": int(QTY.search(anchor["text"]).group(1)),
            "price": price,
            "price_source": price_source,
            "badge35": badge,
            "badge_state": badge_state,
            "badge_pct": badge_pct if badge else None,
            "box": [int(anchor["x"] - 300 * scale), int(anchor["y"] - 12 * scale),
                    int(anchor["x"] + 25 * scale), int(anchor["y"] + tile_h)],
            "badge_ratio": badge_ratio,
            "name_score": round(names[0]["score"], 2),
            "price_score": round(price_score, 2) if price_score else None,
            "row_y": round(anchor["y"], 1),
            "side": side,
        })
    return records, warnings


def parse_recipe(items, path: Path, icon_dir: Path):
    blob = " ".join(d["text"] for d in items)
    product = None
    sell = None
    mat_hint = None
    for d in items:
        if sell is None:
            m = PRICE_LINE.search(d["text"])
            if m:
                sell = int(m.group(1))
        if product is None and CJK.search(d["text"]) and d["y"] < 100 and "制作" not in d["text"]:
            product = d["text"]
        if "升星" in d["text"]:
            mat_hint = d["text"]
    counts = [d for d in items if COUNT.search(d["text"])]
    ingredients = []
    for i, d in enumerate(sorted(counts, key=lambda x: (x["y"], x["x"]))):
        owned, need = COUNT.search(d["text"]).groups()
        # 图标就在计数标签正上方 40~70px 处，先切一块出来留给 P1 匹配
        crop_box = (int(d["x"] - 40), int(d["top"] - 90), int(d["x"] + 40), int(d["top"] - 20))
        crop_box = tuple(max(0, v) for v in crop_box)
        crop = crop_image(path, crop_box)
        icon_path = None
        if crop is not None:
            icon_dir.mkdir(parents=True, exist_ok=True)
            icon_path = icon_dir / f"{path.stem}_slot{i + 1}.png"
            save_image(crop, icon_path)
        ingredients.append({
            "slot": i + 1,
            "owned": int(owned),
            "need": int(need),
            "count_score": round(d["score"], 2),
            "icon_crop": str(icon_path.relative_to(ROOT)) if icon_path else None,
            "icon_box": list(crop_box),
        })
    return {
        "product": product,
        "sell": sell,
        "star_hint": mat_hint,
        "ingredients": ingredients,
    }, []


def parse_market(items):
    text = " ".join(d["text"] for d in items)
    # 报价文本里「」经常被 OCR 吃掉，这里同时用书名号内的词和已知材料词兜底
    groups = QUOTED.findall(text)
    return {"quoted_terms": groups, "raw_text": text}, []


def imread(path):
    """cv2.imread 在 Windows 上读不了中文路径，必须走 imdecode。"""
    import cv2
    import numpy as np
    try:
        data = np.fromfile(str(path), dtype=np.uint8)
    except OSError:
        return None
    if data.size == 0:
        return None
    return cv2.imdecode(data, cv2.IMREAD_COLOR)


def imwrite(path, img) -> bool:
    import cv2
    ok, buf = cv2.imencode(Path(path).suffix or ".png", img)
    if not ok:
        return False
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    buf.tofile(str(path))
    return True


def crop_image(path: Path, box):
    img = imread(path)
    if img is None:
        return None
    x1, y1, x2, y2 = box
    return img[y1:y2, x1:x2]


def save_image(img, path: Path):
    return imwrite(path, img)


def parse_image(engine, path: Path, icon_dir: Path):
    items = ocr(engine, path)
    probe = imread(path)
    if probe is None:
        raise SystemExit(f"读不到图片：{path}")
    width = probe.shape[1]
    kind = classify(items)
    out = {"image": str(path.relative_to(ROOT)), "kind": kind}
    if kind == "bag":
        records, warnings = parse_bag(items, width, probe, engine)
        out["records"] = records
        out["warnings"] = warnings
    elif kind == "recipe":
        record, warnings = parse_recipe(items, path, icon_dir)
        out["record"] = record
        out["warnings"] = warnings
    elif kind == "market":
        out["record"], out["warnings"] = parse_market(items)
    else:
        out["records"] = []
        out["warnings"] = ["版面不认识，需要人工看一眼"]
    out["ocr_count"] = len(items)
    return out


def merge_bag(results):
    """同名物品合并，价格冲突时保留并标记。"""
    merged: dict[str, dict] = {}
    for res in results:
        for rec in res.get("records", []):
            name = rec["name"]
            old = merged.get(name)
            if old is None:
                merged[name] = dict(rec, images=[res["image"]])
                continue
            old["images"].append(res["image"])
            if rec["price"] and old.get("price") and rec["price"] != old["price"]:
                old.setdefault("price_conflict", []).append(rec["price"])
            if rec["price"] and not old.get("price"):
                old["price"] = rec["price"]
            if rec["qty"] is not None:
                old["qty"] = max(old.get("qty") or 0, rec["qty"])
            old["badge35"] = old.get("badge35") or rec.get("badge35", False)
            rank = {"yes": 2, "unknown": 1, "no": 0}
            if rank.get(rec.get("badge_state"), 0) > rank.get(old.get("badge_state"), 0):
                old["badge_state"] = rec.get("badge_state")
                old["badge_pct"] = rec.get("badge_pct")
    return merged


def compare_with_items(merged) -> int:
    path = DATA / "items.csv"
    if not path.exists():
        print("[compare] 没有 data/items.csv")
        return 0
    with path.open(encoding="utf-8-sig", newline="") as f:
        known = {r["name"]: r for r in csv.DictReader(f)}
    same = diff = new = 0
    for name, rec in sorted(merged.items()):
        if name not in known:
            new += 1
            print(f"  [新物品] {name:12s} 价格 {rec.get('price')}")
            continue
        want = known[name].get("price") or ""
        got = str(rec.get("price") or "")
        if want and got and want == got:
            same += 1
        elif want and got:
            diff += 1
            print(f"  [价格不一致] {name:12s} items.csv={want} 截图={got}")
        else:
            print(f"  [缺一边] {name:12s} items.csv={want or '空'} 截图={got or '空'}")
    print(f"\n[compare] 一致 {same} / 不一致 {diff} / 新物品 {new}")
    return 0


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="+")
    ap.add_argument("--json", help="把结果写到这个文件")
    ap.add_argument("--csv", help="把合并后的背包数据写成 CSV 草稿（name,price,qty,badge35,images）")
    ap.add_argument("--compare", action="store_true", help="与 data/items.csv 对账")
    ap.add_argument("--icons", default="data/icons/_pending", help="配方图标切片的落盘目录")
    args = ap.parse_args()

    engine = get_engine()
    icon_dir = ROOT / args.icons
    results = []

    # 传文件夹就递归收里面的截图，省得手写一长串路径
    targets = []
    for arg in args.images:
        p = Path(arg)
        if not p.is_absolute():
            p = ROOT / p
        if p.is_dir():
            targets.extend(sorted(p.rglob("*.png")))
        elif p.exists():
            targets.append(p)
        else:
            print(f"[skip] {arg}")

    for path in targets:
        res = parse_image(engine, path, icon_dir)
        results.append(res)
        if res["kind"] == "bag":
            print(f"\n== {path.name}  bag  {len(res['records'])} 条 ==")
            for r in res["records"]:
                flag = {"yes": "↑ 戳", "unknown": "↑ ?", "no": "   "}[r.get("badge_state", "no")]
                pct = f"{r['badge_pct']}%" if r.get("badge_pct") else "  "
                print(f"  {r['name']:10s} 价 {str(r['price'] or '—'):>5s} 数量 {str(r['qty'] or '—'):>4s} "
                      f"{flag}{pct:>4s} (name {r['name_score']} / price {r['price_score']} / {r['badge_ratio']})")
            for w in res["warnings"]:
                print(f"  [warn] {w}")
        elif res["kind"] == "recipe":
            rec = res["record"]
            print(f"\n== {path.name}  recipe ==")
            print(f"  产物 {rec['product']}  售价 {rec['sell']}")
            for ing in rec["ingredients"]:
                print(f"  材料#{ing['slot']}  有 {ing['owned']} / 需 {ing['need']}  图标切片 {ing['icon_crop']}")
        elif res["kind"] == "market":
            print(f"\n== {path.name}  market ==")
            print(f"  引号词：{res['record']['quoted_terms']}")
        else:
            print(f"\n== {path.name}  没认出版面 ==")

    bags = [r for r in results if r["kind"] == "bag"]
    if bags:
        merged = merge_bag(bags)
        print(f"\n[merge] 跨图合并后 {len(merged)} 个物品")
        if args.compare:
            compare_with_items(merged)
        if args.csv:
            out_csv = ROOT / args.csv
            out_csv.parent.mkdir(parents=True, exist_ok=True)
            with out_csv.open("w", encoding="utf-8-sig", newline="") as f:
                w = csv.writer(f)
                w.writerow(["name", "price", "qty", "badge", "badge_pct", "price_conflict", "images"])
                for name, rec in sorted(merged.items()):
                    state = rec.get("badge_state", "no")
                    w.writerow([name, rec.get("price") or "", rec.get("qty") or "",
                                {"yes": "Y", "unknown": "?"}.get(state, ""),
                                rec.get("badge_pct") or "",
                                "/".join(map(str, rec.get("price_conflict", []))),
                                ";".join(rec.get("images", []))])
            print(f"[csv] -> {out_csv.relative_to(ROOT)}")

    if args.json:
        out = ROOT / args.json
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"\n[json] -> {out.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
