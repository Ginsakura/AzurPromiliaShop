#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""parse_recipes.py —— 解析配方/制作截图：产物 + 售价 + 每条材料（靠模板库认）。

    python tools/parse_recipes.py screenshots/tempdir-link --csv tools/out/recipes_all.csv

识别路线：材料图标 = 固定贴图，配方屏之间背景一致，
所以拿 data/templates/materials/ 里人工命名过的模板直接比对（颜色直方图 + 灰度 NCC）。
"""
from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shot_parse as sp  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
TPL_DIR = ROOT / "data" / "templates" / "materials"
ACCEPT = 0.80          # 认定阈值
MARGIN = 0.06          # 与第二名的差距，太小就交人工
TIERS = ("普通", "优质", "卓越", "完美", "臻品")


def strip_tier(name: str) -> str:
    for t in TIERS:
        if name.startswith(t) and len(name) > len(t):
            return name[len(t):]
    return name


def gray96(img):
    g = cv2.resize(img, (96, 96), interpolation=cv2.INTER_AREA)
    return cv2.cvtColor(g, cv2.COLOR_BGR2GRAY).astype(np.float32)


def ncc(a, b):
    a = (a - a.mean()) / (a.std() + 1e-6)
    b = (b - b.mean()) / (b.std() + 1e-6)
    return float((a * b).mean())


def color_hist(img):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 1] > 55) & (hsv[..., 2] > 35)) | (hsv[..., 2] < 110)
    px = img[m]
    hist = np.zeros(512, np.float32)
    if len(px):
        q = (px // 32).astype(np.int32)
        idx = q[:, 0] * 64 + q[:, 1] * 8 + q[:, 2]
        np.add.at(hist, idx, 1)
        hist /= hist.sum()
    return hist.reshape(-1, 1)


class Matcher:
    def __init__(self, tpl_dir: Path):
        self.tpl = []
        for p in sorted(tpl_dir.glob("*.png")):
            img = sp.imread(p)
            if img is None:
                continue
            cid, _, name = p.stem.partition("_")
            self.tpl.append({"id": cid, "name": name, "g": gray96(img), "h": color_hist(img)})
        if not self.tpl:
            raise SystemExit("模板库是空的，先跑 tools/cluster_icons.py 并命名")

    def topk(self, icon, k=3):
        if icon is None:
            return []
        g, h = gray96(icon), color_hist(icon)
        scored = []
        for t in self.tpl:
            s = 0.55 * float(cv2.compareHist(h, t["h"], cv2.HISTCMP_CORREL)) + 0.45 * max(0.0, ncc(g, t["g"]))
            scored.append((t["name"], t["id"], s))
        scored.sort(key=lambda x: -x[2])
        return scored[:k]


def load_inventory(path: Path) -> dict:
    inv = {}
    if not path.exists():
        return inv
    with path.open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            q, n = (r.get("qty") or "").strip(), (r.get("name") or "").strip()
            if q and n:
                inv.setdefault(int(float(q)), []).append(n)
    return inv


def read_count(engine, img, d, hint=None, inv=None):
    """读「拥有数/需求数」。

    小字号时斜杠常被读成 7（93/2 -> 9372），而且放多大都还是 9372。
    所以：正则不中时，用「图标认出的材料名 + 背包数量表」反推切分点——
    找到某个切法让前段数字正好等于该材料的拥有数，就采用它。
    """
    m = sp.COUNT.search(d["text"])
    if m:
        return int(m.group(1)), int(m.group(2))

    raw = d["text"].strip()
    if raw.isdigit():
        known = set()
        if hint and inv:
            fam = strip_tier(hint)
            for qty, names in inv.items():
                if any(n == hint or n == fam or strip_tier(n) == fam or n.startswith(fam) for n in names):
                    known.add(qty)
        for k in range(1, len(raw) - 1):
            try:
                owned = int(raw[:k])
            except ValueError:
                continue
            if owned in known and raw[k + 1:].isdigit():
                return owned, int(raw[k + 1:])
        # 没对上背包就按「末位是需求数、倒数第二位是被读成 7 的斜杠」兜底
        if len(raw) >= 3 and raw[-2:].isdigit():
            return int(raw[:-2]), int(raw[-1])

    h, w = img.shape[:2]
    x1, x2 = max(0, int(d["left"]) - 8), min(w, int(d["right"]) + 8)
    y1, y2 = max(0, int(d["top"]) - 5), min(h, int(d["bottom"]) + 5)
    crop = img[y1:y2, x1:x2]
    if crop.size == 0:
        return None
    for f in (3.5, 5.0):
        big = cv2.resize(crop, None, fx=f, fy=f, interpolation=cv2.INTER_LANCZOS4)
        res, _ = engine(big)
        for item in (res or []):
            m = sp.COUNT.search(str(item[1]))
            if m:
                return int(m.group(1)), int(m.group(2))
    return None


def count_labels(items):
    """可能承载「拥有/需求」的文本：纯数字或带斜杠的那种。"""
    out = []
    for d in items:
        t = d["text"].strip()
        if sp.COUNT.search(t):
            out.append(d)
        elif t.isdigit() and 1 <= len(t) <= 9:
            out.append(d)      # 斜杠被吃掉的情况，交给 read_count 重认
    return out


def parse_one(engine, matcher, path: Path, inv: dict, topk=3):
    items = sp.ocr(engine, path)
    img = sp.imread(path)
    if img is None:
        return None
    blob = " ".join(d["text"] for d in items)
    if "售价" not in blob:
        return None

    sell = None
    for d in items:
        m = sp.PRICE_LINE.search(d["text"])
        if m:
            sell = int(m.group(1))
            break
    head = [d for d in items
            if d["y"] < 110 and sp.CJK.search(d["text"])
            and not any(k in d["text"] for k in
                        ("制作", "加工", "添加", "心愿", "升星", "售价", "拥有", "数量", "库存"))]
    product = max(head, key=lambda d: (d["bottom"] - d["top"]))["text"] if head else None

    mats = []
    h_img, w_img = img.shape[:2]
    sell_y = None
    for d in items:
        if sp.PRICE_LINE.search(d["text"]):
            sell_y = d["y"]
            break
    # 材料最多 4 条，斜向铺开（可能排到画面右侧），所以只按「售价下方」过滤，不限制左右
    counts = [d for d in count_labels(items)
              if (sell_y is None or d["y"] > sell_y + 20)]
    counts.sort(key=lambda d: (d["y"], d["x"]))
    counts = counts[:4]
    for d in counts:
        icon = sp.crop_ingredient_icon(img, d)
        cands = matcher.topk(icon, topk)
        name, cid, score = cands[0] if cands else ("?", "-", 0.0)
        second = cands[1][2] if len(cands) > 1 else 0.0
        ok = score >= ACCEPT and (score - second) >= MARGIN
        got = read_count(engine, img, d, hint=name if ok else None, inv=inv)
        if got is None:
            continue
        owned, need = got
        mats.append({
            "slot": len(mats) + 1,
            "need": need,
            "owned": owned,
            "ingredient": name if ok else "?",
            "template_id": cid,
            "score": round(score, 3),
            "margin": round(score - second, 3),
            "cand2": cands[1][0] if len(cands) > 1 else "",
            "qty_hint": "/".join(inv.get(owned, [])[:2]),
        })
    return {"image": str(path.relative_to(ROOT)), "product": product, "sell": sell, "materials": mats}


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "screenshots" / "tempdir-link"
    if not target.is_absolute():
        target = ROOT / target
    out_csv = None
    if "--csv" in sys.argv:
        out_csv = ROOT / sys.argv[sys.argv.index("--csv") + 1]

    matcher = Matcher(TPL_DIR)
    engine = sp.get_engine()
    inv = load_inventory(ROOT / "tools" / "out" / "tempdir_draft.csv")

    files = [p for p in sorted(target.rglob("*.png")) if not p.name.lower().startswith("index")]
    rows, done, skipped = [], 0, []
    for path in files:
        res = parse_one(engine, matcher, path, inv)
        if res is None:
            skipped.append(path.name)
            continue
        done += 1
        for m in res["materials"]:
            rows.append({
                "product": res["product"] or "",
                "sell": res["sell"] if res["sell"] is not None else "",
                "slot": m["slot"],
                "ingredient": m["ingredient"],
                "need": m["need"],
                "owned": m["owned"],
                "score": m["score"],
                "margin": m["margin"],
                "template_id": m["template_id"],
                "cand2": m["cand2"],
                "qty_hint": m["qty_hint"],
                "image": res["image"],
            })

    unsure = [r for r in rows if r["ingredient"] == "?"]
    agree = sum(1 for r in rows if r["ingredient"] != "?" and r["ingredient"] in r["qty_hint"].split("/"))
    checked = sum(1 for r in rows if r["qty_hint"])
    print(f"配方截图 {len(files)} 张 -> 解出 {done} 个产物，材料条目 {len(rows)} 条")
    print(f"  模板匹配通过 {len(rows) - len(unsure)} 条，待确认 {len(unsure)} 条")
    if checked:
        print(f"  与「拥有数量」反查交叉验证：可比的 {checked} 条里一致 {agree} 条（{agree / checked * 100:.0f}%）")
    for r in unsure:
        print(f"  ? {r['product']:12s} #{r['slot']} score {r['score']:.2f} (次选 {r['cand2']})")

    if out_csv:
        with out_csv.open("w", encoding="utf-8-sig", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            w.writeheader()
            w.writerows(rows)
        print(f"\n[csv] -> {out_csv.relative_to(ROOT)}")
    if skipped:
        print(f"\n跳过 {len(skipped)} 张（没识别到售价）：" + "、".join(skipped[:5]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
