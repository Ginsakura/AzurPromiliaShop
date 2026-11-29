#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""collect.py —— 对话内采集：截当前屏（或读一批图）→ 认版面 → 解析 → 报告。

数据入库一律交给 merge_items.py，不在这里重写一遍比对逻辑
（那边有「比值正好 1.35 就按涨后价处理」等规则，重复实现只会两边对不上）。

    python tools/collect.py                      # 截当前屏
    python tools/collect.py --file a.png         # 解析已有图片
    python tools/collect.py --batch screenshots/live    # 批量解析一个目录
    python tools/collect.py --apply              # 解析完直接写 items.csv（自动备份）

退出码：0 = 干净；2 = 有需要人看的地方。
"""
from __future__ import annotations

import argparse
import csv
import subprocess
import sys
from datetime import datetime
from pathlib import Path

import cv2

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))

import shot_parse as sp  # noqa: E402

LIVE = ROOT / "screenshots" / "live"
OUT = ROOT / "_collect"
DATA = ROOT / "data"

KIND_CN = {"bag": "背包", "recipe": "配方/制作", "market": "集市行情", "unknown": "没认出来"}
IMG_EXT = {".png", ".jpg", ".jpeg", ".webp"}

# 商店/背包界面里混进 OCR 的 UI 文案，不是物品名
SKIP_NAMES = {"声望", "行商手记", "订单看板", "最大模式", "定量模式", "我的背包", "货品出售"}


def plausible_item(name: str) -> bool:
    if not (2 <= len(name) <= 10):
        return False
    if name in SKIP_NAMES:
        return False
    return not any(k in name for k in ("选择", "售出", "模式", "按涨幅", "预计收入"))


def log(msg: str = "") -> None:
    print(msg, flush=True)


def rel(path: Path) -> str:
    try:
        return path.resolve().relative_to(ROOT).as_posix()
    except ValueError:
        return str(path)


def grab() -> Path:
    from PIL import ImageGrab
    LIVE.mkdir(parents=True, exist_ok=True)
    path = LIVE / f"live-{datetime.now():%Y%m%d-%H%M%S}.png"
    ImageGrab.grab().save(path)
    return path


def read_csv_rows(name: str) -> list[dict]:
    path = DATA / name
    if not path.exists():
        return []
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def pending() -> dict[str, list[str]]:
    items = {r["name"]: r for r in read_csv_rows("items.csv")}
    crafted = {r["product"] for r in read_csv_rows("recipes.csv") if r.get("product")}
    no_recipe = sorted(n for n, r in items.items()
                       if r.get("category") in {"成品", "半成品"} and n not in crafted)
    no_price = sorted(n for n, r in items.items() if not (r.get("price") or "").strip())
    icons = {p.stem for p in (DATA / "avatars").glob("*.png")} if (DATA / "avatars").exists() else set()
    no_icon = sorted(n for n in items if n not in icons)
    return {"recipe": no_recipe, "price": no_price, "icon": no_icon}


def parse_workshop(items, img, matcher) -> dict:
    """全屏「工作室 · 商品」界面：右边是产物详情，左边是货架。

    和裁切版配方屏的区别：产物名在右侧面板 y≈190（不是 y<110），
    材料计数在 x>50% 那一半，所以两边都按 x 分栏过滤，免得把左边货架上的数字当材料。
    """
    import parse_recipes as pr

    w = img.shape[1]
    right = w * 0.60          # 右边详情面板；左边货架最后一列的 x 能到 0.57w 左右
    sell, sell_y = None, None
    for d in items:
        m = sp.PRICE_LINE.search(d["text"])
        if m and d["x"] > right and sell is None:
            sell, sell_y = int(m.group(1)), d["y"]

    heads = [d for d in items
             if d["x"] > right and 195 < d["y"] < 250 and sp.CJK.search(d["text"])
             and not any(k in d["text"] for k in ("制作", "数量", "售价", "添加", "心愿"))]
    product = max(heads, key=lambda d: len(d["text"]))["text"] if heads else None

    mats = []
    for d in items:
        if d["x"] <= right:
            continue
        m = sp.COUNT.search(d["text"])
        if not m:
            continue
        if sell_y is not None and d["y"] < sell_y + 20:
            continue
        icon = sp.crop_ingredient_icon(img, d)
        cands = matcher.topk(icon, 3) if icon is not None else []
        name, _cid, score = cands[0] if cands else ("?", "-", 0.0)
        ok = score >= pr.ACCEPT and (len(cands) == 1 or score - cands[1][2] >= pr.MARGIN)
        mats.append({"slot": len(mats) + 1, "need": int(m.group(2)), "owned": int(m.group(1)),
                     "ingredient": name if ok else "?", "score": round(float(score), 3)})
    return {"product": product, "sell": sell, "materials": mats, "layout": "workshop"}


def parse_frame(engine, path: Path, matcher=None) -> dict:
    """一帧 -> 结构化结果。配方屏走 tools/parse_recipes.py 的模板匹配（149/149 认全的那条路）。"""
    img = sp.imread(path)
    if img is None:
        return {"path": path, "kind": "unreadable", "warns": ["解码失败"]}
    items = sp.ocr(engine, path)
    kind = sp.classify(items)
    out = {"path": path, "kind": kind, "ocr": len(items), "records": [], "recipe": None, "warns": []}

    if kind == "bag":
        records, warns = sp.parse_bag(items, img.shape[1], img, engine)
        kept = [r for r in records if plausible_item(r["name"])]
        dropped = len(records) - len(kept)
        if dropped:
            warns = list(warns) + [f"丢掉 {dropped} 条不像物品名的记录（界面文案）"]
        out["records"] = kept
        out["warns"] = warns
    elif kind == "recipe":
        import parse_recipes as pr
        if matcher is None:
            matcher = pr.Matcher(ROOT / "data" / "templates" / "materials")
        one = (parse_workshop(items, img, matcher) if img.shape[1] >= 1400
               else pr.parse_one(engine, matcher, path, {}))
        if one is None:
            out["warns"] = ["配方屏但没读到售价"]
        else:
            one.setdefault("image", rel(path))
            out["recipe"] = one
            unsure = [m for m in one["materials"] if m["ingredient"] == "?"]
            if unsure:
                out["warns"] = [f'{len(unsure)} 条材料没认出来']
    elif kind == "market":
        rec, _ = sp.parse_market(items)
        out["market"] = rec
    else:
        out["warns"] = ["版面不认识"]
    return out


def write_draft(frames: list[dict], path: Path) -> int:
    """背包记录 -> merge_items 认的草稿格式。"""
    path.parent.mkdir(parents=True, exist_ok=True)
    n = 0
    with path.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["name", "qty", "price", "badge", "images"])
        for fr in frames:
            for rec in fr["records"]:
                badge = "Y" if rec.get("badge35") else ("?" if rec.get("badge_state") == "unknown" else "")
                w.writerow([rec["name"], rec.get("qty"), rec.get("price") or "", badge, rel(fr["path"])])
                n += 1
    return n


def run_merge(draft: Path, apply: bool) -> tuple[int, list[str]]:
    cmd = [sys.executable, str(HERE / "merge_items.py"), str(draft.relative_to(ROOT))]
    if apply:
        cmd.append("--apply")
    res = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    lines = [ln.rstrip() for ln in (res.stdout or "").splitlines() if ln.strip()]
    return res.returncode, lines


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    ap = argparse.ArgumentParser(description="对话内采集：截屏/批量 -> 识别 -> 报告")
    ap.add_argument("--file", help="解析单张图片")
    ap.add_argument("--batch", help="批量解析目录里的图片")
    ap.add_argument("--apply", action="store_true", help="识别完直接写 items.csv（自动备份）")
    args = ap.parse_args()

    engine = sp.get_engine()
    if args.batch:
        target = Path(args.batch)
        if not target.is_absolute():
            target = (ROOT / target).resolve()
        paths = sorted(p for p in target.iterdir() if p.suffix.lower() in IMG_EXT)
        frames = []
        for p in paths:
            fr = parse_frame(engine, p)
            frames.append(fr)
            log(f"· {p.name}  {KIND_CN.get(fr['kind'], fr['kind'])}"
                + (f"  {len(fr['records'])} 张卡" if fr["records"] else "")
                + (f"  {fr['recipe']['product']}" if fr.get("recipe") else ""))
    else:
        path = Path(args.file) if args.file else grab()
        if not path.is_absolute():
            path = (ROOT / path).resolve()
        if not path.exists():
            log(f"[FAIL] 读不到：{path}")
            return 1
        fr = parse_frame(engine, path)
        frames = [fr]
        img = sp.imread(path)
        log(f"· {rel(path)}  {img.shape[1]}×{img.shape[0]}")
        log(f"· OCR {fr['ocr']} 段 → {KIND_CN.get(fr['kind'], fr['kind'])}")

    OUT.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    report = OUT / f"{stamp}.md"
    lines = [f"# 采集 {stamp}", ""]
    attention = False

    # 背包
    bag_frames = [f for f in frames if f["records"]]
    if bag_frames:
        draft = ROOT / "tools" / "out" / "live-draft.csv"
        n = write_draft(bag_frames, draft)
        log(f"· 背包：{len(bag_frames)} 帧 / {n} 条记录 → 交 merge_items 比对"
            + ("（--apply）" if args.apply else "（dry-run）"))
        code, out_lines = run_merge(draft, args.apply)
        for ln in out_lines:
            log("  " + ln)
        lines += [f"## 背包（{n} 条记录）", "", "```", *out_lines, "```", ""]
        attention = attention or any("冲突" in ln and not ln.endswith("0 个") for ln in out_lines[:2])

    # 配方
    recipes = [f["recipe"] for f in frames if f.get("recipe")]
    if recipes:
        seen, uniq = set(), []
        for r in recipes:
            key = r.get("product") or r["image"]
            if key in seen:
                continue
            seen.add(key)
            uniq.append(r)
        lines += [f"## 配方 {len(uniq)} 个", "",
                  "| 产物 | 售价 | 材料 |", "| --- | --- | --- |"]
        log(f"· 配方 {len(uniq)} 个：")
        for r in uniq:
            mats = "  ".join(f'{m["ingredient"]}×{m["need"]}' for m in r["materials"])
            lines.append(f'| {r["product"] or "?"} | {r["sell"]} | {mats} |')
            log(f'    {r["product"] or "?"}  售价 {r["sell"]}  {mats}')
        rows = ROOT / "tools" / "out" / "live-recipes.csv"
        with rows.open("w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f)
            w.writerow(["product", "ingredient", "qty", "confidence", "note", "image"])
            for r in uniq:
                for m in r["materials"]:
                    w.writerow([r["product"], m["ingredient"], m["need"], "高", "", r["image"]])
        log(f"  -> {rel(rows)}（可交 finalize_recipes.py --apply）")

    # 行情 / 未识别
    for fr in frames:
        if fr.get("market"):
            lines += ["## 集市行情", "", fr["market"]["raw_text"][:400], ""]
    bad = [f for f in frames if f["kind"] in {"unknown", "unreadable"}]
    warn_frames = [f for f in frames if f["warns"] and f["kind"] != "unknown"]
    if bad or warn_frames:
        attention = True
        lines += ["## 需要看一眼", ""]
        for fr in bad + warn_frames:
            lines.append(f"- `{fr['path'].name}`：{'；'.join(fr['warns']) or '版面不认识'}")
            log(f"  [注意] {fr['path'].name}：{'；'.join(fr['warns']) or '版面不认识'}")

    miss = pending()
    log(f"· 项目缺口：配方 {len(miss['recipe'])}　价格 {len(miss['price'])}　贴图 {len(miss['icon'])}")
    lines += ["", "## 项目缺口", "",
              f'- 缺配方 {len(miss["recipe"])}：{"、".join(miss["recipe"][:8]) or "无"}',
              f'- 缺价格 {len(miss["price"])}：{"、".join(miss["price"][:8]) or "无"}',
              f'- 缺贴图 {len(miss["icon"])}：{"、".join(miss["icon"][:8]) or "无"}']

    report.write_text("\n".join(lines) + "\n", encoding="utf-8")
    log(f"\n明细 {rel(report)}")
    log("RESULT " + ("attention" if attention else "ok"))
    return 2 if attention else 0


if __name__ == "__main__":
    raise SystemExit(main())
