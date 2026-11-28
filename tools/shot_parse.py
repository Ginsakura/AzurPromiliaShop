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


def parse_bag(items, width):
    """以「数量N」标签为锚点切卡片：名字在锚点下 ~15px，价格在下 ~80px。

    之前按行聚类会错位：同一卡片的 名字(y=120) 与 价格(y=187) 间距 67px，
    而相邻卡片的名字只隔 60px，任何单一容差都会串行。用锚点+卡片高度框更稳。
    """
    records, warnings = [], []
    anchors = [d for d in items if QTY.search(d["text"]) and d["score"] >= 0.5]
    for anchor in sorted(anchors, key=lambda d: (d["y"], d["x"])):
        side = "left" if anchor["x"] < width / 2 else "right"
        y0, y1 = anchor["y"] - 12, anchor["y"] + 118
        tile = [d for d in items
                if (d["x"] < width / 2) == (side == "left")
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
        for d in sorted(tile, key=lambda d: -d["y"]):
            if NUM.match(d["text"]) and d["score"] >= 0.85 and d["y"] > names[0]["y"] + 30:
                price, price_score = int(d["text"]), d["score"]
                break
        badge = any("35%" in d["text"] for d in tile)
        if price is None:
            warnings.append(f"{name}：没读到价格（卡片可能被裁）")
        records.append({
            "name": name,
            "qty": int(QTY.search(anchor["text"]).group(1)),
            "price": price,
            "badge35": badge,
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


def crop_image(path: Path, box):
    import cv2
    img = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if img is None:
        return None
    x1, y1, x2, y2 = box
    return img[y1:y2, x1:x2]


def save_image(img, path: Path):
    import cv2
    cv2.imwrite(str(path), img)


def parse_image(engine, path: Path, icon_dir: Path):
    items = ocr(engine, path)
    import cv2
    probe = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    width = probe.shape[1] if probe is not None else 1920
    kind = classify(items)
    out = {"image": str(path.relative_to(ROOT)), "kind": kind}
    if kind == "bag":
        records, warnings = parse_bag(items, width)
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
    for image in args.images:
        path = Path(image)
        if not path.is_absolute():
            path = ROOT / path
        if not path.exists():
            print(f"[skip] {image}")
            continue
        res = parse_image(engine, path, icon_dir)
        results.append(res)
        if res["kind"] == "bag":
            print(f"\n== {path.name}  bag  {len(res['records'])} 条 ==")
            for r in res["records"]:
                flag = "↑35%" if r["badge35"] else "    "
                print(f"  {r['name']:10s} 价 {str(r['price'] or '—'):>5s} 数量 {str(r['qty'] or '—'):>4s} {flag}"
                      f"  (name {r['name_score']} / price {r['price_score']})")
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
                w.writerow(["name", "price", "qty", "badge35", "price_conflict", "images"])
                for name, rec in sorted(merged.items()):
                    w.writerow([name, rec.get("price") or "", rec.get("qty") or "",
                                "Y" if rec.get("badge35") else "",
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
