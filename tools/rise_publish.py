# -*- coding: utf-8 -*-
"""生成 shop-daily-rise 的 DNS TXT 记录载荷（base64）。

用法：
  python tools/rise_publish.py --today 糖心包菜,金沙南瓜,矿物 --tomorrow 金麦,丰盈玉米,奇波素材
  python tools/rise_publish.py --today ... --tomorrow ... --dry-run
  python tools/rise_publish.py --from-file _collect/rise.txt
  python tools/rise_publish.py --date 20261201 --today ...

  # 从游戏内新闻截图读（橙色高亮 = 涨价材料）
  python tools/rise_publish.py --shot _shot/rise.png --dry-run
  python tools/rise_publish.py --shot _shot/rise.png --ocr-debug --dry-run

  # 直接写阿里云 DNS（需 ALIYUN_ACCESS_KEY / ALIYUN_ACCESS_SECRET）
  python tools/rise_publish.py --shot _shot/rise.png --publish

  # 短名自动映射：石→石材、木→木材、矿→矿物（--today/--tomorrow/--from-file 都生效）
  python tools/rise_publish.py --today "石,木,矿" --dry-run

  # 只给明日：今日从历史表自动填充（上一次发布写下的次日预测）
  python tools/rise_publish.py --tomorrow 金麦,金沙南瓜,矿物
  python tools/rise_publish.py --today "" --tomorrow 金麦,金沙南瓜,矿物

  # 历史表（data/rise-history.csv，列固定为 date,item1,item2,group，date 为主键）
  python tools/rise_publish.py --import-archives     # 把 tools/out/rise-*.txt 导入历史表
  python tools/rise_publish.py --show-history        # 看最近 20 天

  # 离线自检：签名测试向量 + OCR 样本 + 短名映射 + 历史表读写，不联网不写文件
  python tools/rise_publish.py --self-test

默认取 UTC+8 当天为「今日键」，次日键由当日 +1 天生成。载荷形如
{"20261201":["糖心包菜","金沙南瓜","矿物"],"20261202":["金麦","丰盈玉米","奇波素材"]}，
紧凑 JSON（ensure_ascii=False, separators=(',',':')）→ UTF-8 → base64（标准字母表）。
把输出的值整段粘贴到阿里云 DNS 的 TXT 记录里即可（记录值超长时阿里云会自动切分，
读取端已按引号分段拼接）。
"""
from __future__ import annotations

import argparse
import base64
import csv
import json
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
DEFAULT_OUT_DIR = ROOT / "tools" / "out"
RECORD_LIMIT = 512          # 阿里云单条 TXT 记录值的字符上限
UTC8 = timezone(timedelta(hours=8))


# ---------- 基础 ----------

def log(msg: str = "") -> None:
    print(msg)


def fail(msg: str) -> "NoReturn":  # type: ignore[name-defined]
    print(f"[ERROR] {msg}", file=sys.stderr)
    raise SystemExit(2)


def utc8_today() -> date:
    """UTC+8 当天，不依赖本机时区。"""
    return datetime.now(UTC8).date()


def strip_tier(name: str, prefixes: list[str]) -> str:
    for p in prefixes:
        if name.startswith(p) and len(name) > len(p):
            return name[len(p):]
    return name


def load_name_sets() -> tuple[set[str], set[str], set[str], list[str]]:
    """返回 (合法名集合, 家族名集合, 大类名集合, 品质前缀)。"""
    path = DATA / "shop-data.json"
    if not path.exists():
        fail(f"缺少 {path}，请先执行 python build.py 生成数据")
    payload = json.loads(path.read_text(encoding="utf-8-sig"))
    prefixes = payload.get("config", {}).get("tierPrefixes") or ["普通", "优质", "卓越", "完美", "臻品"]
    families: set[str] = set()
    groups: set[str] = set()
    for it in payload.get("items", []):
        if it.get("category") != "原材料":
            continue
        families.add(strip_tier(it.get("name", ""), prefixes))
        grp = it.get("group") or ""
        if grp:
            groups.add(grp)
    families.discard("")
    return families | groups, families, groups, prefixes


# ---------- 名字校验 ----------

def edit_distance(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        cur = [i]
        for j, cb in enumerate(b, start=1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def suggest(name: str, legal: set[str], limit: int = 5) -> list[str]:
    """子串匹配优先，其次编辑距离，最多 5 个候选。"""
    subs = [n for n in legal if name in n or n in name]
    scored: list[tuple[int, int, str]] = []
    for n in legal:
        if n in subs:
            continue
        d = edit_distance(name, n)
        if d <= max(2, len(name) // 2):
            scored.append((d, abs(len(n) - len(name)), n))
    scored.sort()
    out = sorted(subs, key=lambda n: (abs(len(n) - len(name)), n))
    for _, _, n in scored:
        if len(out) >= limit:
            break
        out.append(n)
    return out[:limit]


def check_names(names: list[str], legal: set[str], label: str,
                families: set[str], groups: set[str]) -> list[str]:
    bad = [n for n in names if n not in legal]
    if bad:
        for n in bad:
            cands = suggest(n, legal)
            hint = "、".join(cands) if cands else "（无相近候选）"
            # 数量按当次实际集合生成：新增/删除原材料后文案自动跟上，不留写死的数字
            print(f"[ERROR] {label}「{n}」不在合法名集合内"
                  f"（当前 {len(families)} 个家族名 + {len(groups)} 个大类名）", file=sys.stderr)
            print(f"        近似候选：{hint}", file=sys.stderr)
        raise SystemExit(2)
    # 保序去重
    seen: set[str] = set()
    out: list[str] = []
    for n in names:
        if n not in seen:
            seen.add(n)
            out.append(n)
    return out


def parse_names(raw: str | None) -> list[str]:
    if not raw:
        return []
    parts: list[str] = []
    for chunk in raw.replace("，", ",").replace("、", ",").split(","):
        for piece in chunk.split():
            piece = piece.strip()
            if piece:
                parts.append(piece)
    return parts


# ---------- 日期 ----------

def parse_date(raw: str | None) -> date:
    if not raw:
        return utc8_today()
    text = raw.strip()
    if len(text) != 8 or not text.isdigit():
        fail(f"日期「{raw}」格式非法：需要 8 位 YYYYMMDD，例如 20261201")
    try:
        return date(int(text[0:4]), int(text[4:6]), int(text[6:8]))
    except ValueError:
        fail(f"日期「{raw}」不是有效日期（月份/日越界）")
    raise AssertionError  # 不可达


# ---------- 载荷 ----------

def encode_payload(obj: dict) -> str:
    raw = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    return base64.b64encode(raw.encode("utf-8-sig")).decode("ascii")


def decode_payload(value: str) -> str:
    return base64.b64decode(value.encode("ascii")).decode("utf-8-sig")


def check_capacity(value: str) -> None:
    if len(value) > RECORD_LIMIT:
        fail(f"载荷过长：base64 {len(value)} 字符，超过单条 TXT 记录上限 {RECORD_LIMIT} 字符；"
             f"请减少天数或材料数（当前超出 {len(value) - RECORD_LIMIT} 字符）")


def build_payload(day: date, today: list[str], tomorrow: list[str]) -> dict:
    obj: dict[str, list[str]] = {day.strftime("%Y%m%d"): today}
    if tomorrow:
        obj[(day + timedelta(days=1)).strftime("%Y%m%d")] = tomorrow
    return obj


# ---------- 留档 ----------

def write_archive(value: str, plain: str, record: str, out_dir: Path) -> Path:
    """把记录值与解码明文追加到 tools/out/rise-*.txt —— 必须先于打印记录值执行。"""
    out_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(UTC8).strftime("%Y%m%d-%H%M%S")
    path = out_dir / f"rise-{stamp}.txt"
    block = (
        f"# {datetime.now(UTC8).strftime('%Y-%m-%d %H:%M:%S')} UTC+8\n"
        f"# record: {record}\n"
        f"# base64 ({len(value)} 字符):\n"
        f"{value}\n"
        f"# decoded:\n"
        f"{plain}\n"
        f"{'-' * 72}\n"
    )
    with path.open("a", encoding="utf-8-sig") as f:
        f.write(block)
    return path


# ---------- 历史表 ----------
#
# data/rise-history.csv 是真源，列固定为 date,item1,item2,group，date 为主键：
#   date     UTC+8 的 YYYYMMDD
#   item1    第一个家族名
#   item2    第二个家族名
#   group    大类名（矿物 / 木材 / 石材 / 皮 / 奇波素材）
# 每天一行；不足 3 项时后面的列留空。
# data/rise.db 是由 CSV 重建的 sqlite 镜像（只读用途，不手改）。

HISTORY_CSV = DATA / "rise-history.csv"
HISTORY_DB = DATA / "rise.db"
HISTORY_HEADER = ["date", "item1", "item2", "group"]


def names_to_row(names: list[str], groups: set[str]) -> tuple[str, str, str]:
    """把一天的名字压成 (item1, item2, group)。

    形状固定为「2 个家族名 + 1 个大类名」，与 CSV 列一一对应；
    超出 2 个家族名时无法表达，直接报错而不是悄悄丢数据。
    """
    grp = ""
    items: list[str] = []
    for n in names:
        if n in groups and not grp:
            grp = n
        else:
            items.append(n)
    if len(items) > 2:
        fail(f"历史表列固定为 date,item1,item2,group，最多容纳 2 个家族名 + 1 个大类名；"
             f"当前有 {len(items)} 个家族名：{'、'.join(items)}（大类名：{grp or '无'}）")
    return (items[0] if items else "",
            items[1] if len(items) > 1 else "",
            grp)


def row_to_names(item1: str, item2: str, grp: str) -> list[str]:
    return [n for n in (item1, item2, grp) if n]


def read_history() -> dict[str, list[str]]:
    """读 data/rise-history.csv，返回 {date: [名字, ...]}（保序）。"""
    if not HISTORY_CSV.exists():
        return {}
    out: dict[str, list[str]] = {}
    with HISTORY_CSV.open("r", encoding="utf-8-sig", newline="") as fh:
        for row in csv.DictReader(fh):
            key = (row.get("date") or "").strip()
            if not key:
                continue
            names = row_to_names((row.get("item1") or "").strip(),
                                 (row.get("item2") or "").strip(),
                                 (row.get("group") or "").strip())
            if names:
                out[key] = names
    return out


def history_groups() -> set[str]:
    """已知大类名集合：优先取数据里的 groups，取不到就退回历史表里出现过的 group。"""
    try:
        _, _, groups, _ = load_name_sets()
        if groups:
            return groups
    except SystemExit:
        pass
    seen = set()
    if HISTORY_CSV.exists():
        with HISTORY_CSV.open("r", encoding="utf-8-sig", newline="") as fh:
            for row in csv.DictReader(fh):
                g = (row.get("group") or "").strip()
                if g:
                    seen.add(g)
    return seen


def save_history(data: dict[str, list[str]], groups: set[str] | None = None) -> None:
    """按日期升序整表重写 CSV，并重建 sqlite 镜像。"""
    HISTORY_CSV.parent.mkdir(parents=True, exist_ok=True)
    if groups is None:
        groups = history_groups()
    rows = []
    for key in sorted(data):
        names = data[key]
        if not names:
            continue
        item1, item2, grp = names_to_row(names, groups)
        rows.append({"date": key, "item1": item1, "item2": item2, "group": grp})
    tmp = HISTORY_CSV.with_suffix(".csv.tmp")
    with tmp.open("w", encoding="utf-8-sig", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=HISTORY_HEADER)
        writer.writeheader()
        writer.writerows(rows)
    tmp.replace(HISTORY_CSV)
    sync_history_db(rows)


def sync_history_db(rows: list[dict]) -> None:
    """用 CSV 的内容重建 data/rise.db，不保留任何手改。"""
    import sqlite3
    HISTORY_DB.parent.mkdir(parents=True, exist_ok=True)
    tmp = HISTORY_DB.with_suffix(".db.tmp")
    if tmp.exists():
        tmp.unlink()
    conn = sqlite3.connect(str(tmp))
    try:
        conn.execute(
            "CREATE TABLE rise ("
            " date TEXT PRIMARY KEY,"
            " item1 TEXT NOT NULL DEFAULT '',"
            " item2 TEXT NOT NULL DEFAULT '',"
            " grp   TEXT NOT NULL DEFAULT '')")
        conn.executemany(
            "INSERT INTO rise (date, item1, item2, grp) VALUES (?, ?, ?, ?)",
            [(r["date"], r["item1"], r["item2"], r["group"]) for r in rows])
        conn.execute("CREATE VIEW v_rise AS SELECT date, item1, item2, grp FROM rise")
        conn.commit()
    finally:
        conn.close()
    tmp.replace(HISTORY_DB)


def merge_history(rows: dict[str, list[str]], force: bool = False
                  ) -> tuple[list[str], list[str]]:
    """把 rows 合并进历史表：已存在的日期默认跳过（只补不存在的）。

    返回 (新增日期, 跳过日期)，均按日期升序。
    """
    data = read_history()
    added: list[str] = []
    skipped: list[str] = []
    for key in sorted(rows):
        names = rows[key]
        if not names:
            continue
        if key in data and not force:
            skipped.append(key)
            continue
        data[key] = list(names)
        added.append(key)
    if added or (force and rows):
        save_history(data)
    return added, skipped


def lookup_history(day: str) -> list[str]:
    """按 YYYYMMDD 取历史记录；没有就返回空列表。"""
    return list(read_history().get(day, []))


def show_history(limit: int = 20) -> None:
    data = read_history()
    if not data:
        log(f"历史表为空：{HISTORY_CSV}")
        return
    groups = history_groups()
    keys = sorted(data)[-limit:]
    log(f"历史表：{HISTORY_CSV}（共 {len(data)} 天，显示最近 {len(keys)} 天）")
    log("")
    log(f"{'date':<10} {'item1':<12} {'item2':<12} group")
    for key in keys:
        item1, item2, grp = names_to_row(data[key], groups)
        log(f"{key:<10} {item1:<12} {item2:<12} {grp}")


def import_archives(out_dir: Path) -> tuple[list[str], list[str]]:
    """从 tools/out/rise-*.txt 的 # decoded: 块重建历史表。

    同一日期出现多份留档时，按文件名里的时间戳升序处理，后写覆盖先写。
    """
    files = sorted(out_dir.glob("rise-*.txt"))
    if not files:
        fail(f"没找到留档：{out_dir / 'rise-*.txt'}")
    rows: dict[str, list[str]] = {}
    conflicts: list[str] = []
    for path in files:
        text = path.read_text(encoding="utf-8-sig", errors="replace")
        lines = text.splitlines()
        for i, line in enumerate(lines):
            if line.strip() != "# decoded:":
                continue
            # 明文是紧随其后的一行；到分隔线（整行连字符）或下一个 # 段为止
            for nxt in lines[i + 1:]:
                s = nxt.strip()
                if not s:
                    continue
                if s.startswith("-") or s.startswith("#"):
                    break
                try:
                    obj = json.loads(s)
                except json.JSONDecodeError:
                    break
                for key, names in obj.items():
                    key = str(key).strip()
                    if not key or not isinstance(names, list) or not names:
                        continue
                    if key in rows and rows[key] != names:
                        conflicts.append(f"{key}: {rows[key]} -> {names}（{path.name} 覆盖）")
                    rows[key] = [str(n) for n in names]
                break
    if not rows:
        fail(f"留档里没解析出任何记录：{out_dir}")
    for line in conflicts:
        log(f"[WARN] 同日多份留档，后写覆盖：{line}")
    added, skipped = merge_history(rows, force=True)
    return added, skipped


# ---------- 截图 OCR ----------
# ---------- 截图 OCR ----------

# 游戏内新闻面板的涨价材料是橙色高亮。实测（_shot/rise.png，519×159）：
#   高亮文字核心像素均值 ≈ RGB(216, 146, 95)
#   普通正文            ≈ RGB(158, 153, 143)
#   纸色背景            ≈ RGB(233, 230, 225)
HILIGHT_R_MIN = 175
HILIGHT_RG_MIN = 45
HILIGHT_RB_MIN = 55

TODAY_TITLES = ("今日新闻", "今日", "今天")
TOMORROW_TITLES = ("明日预告", "明日", "明天")

PUNCT_STRIP = "「」『』《》【】()（）[]<>〈〉!！?？,，.。、;；:：'\"“”‘’·…—-_ "


def _import_ocr():
    """延迟导入：只在真的要用 OCR 时才要求装依赖，--today 老用法不受影响。"""
    try:
        from PIL import Image
        from rapidocr_onnxruntime import RapidOCR
    except ImportError as exc:
        fail(f"缺少 OCR 依赖（{exc.name}）：请在 .venv 里执行 pip install -r requirements-tools.txt")
    return Image, RapidOCR


def highlight_mask(img):
    """橙色高亮掩码：红通道高且明显压过绿蓝。"""
    import numpy as np
    arr = np.asarray(img.convert("RGB")).astype(np.int16)
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    return (r > HILIGHT_R_MIN) & ((r - g) > HILIGHT_RG_MIN) & ((r - b) > HILIGHT_RB_MIN)


def highlight_bands(mask, gap: int = 4):
    """按 y 聚类成行带，返回 [(y0, y1, [x, ...]), ...]。"""
    import numpy as np
    ys, xs = np.nonzero(mask)
    if not len(ys):
        return []
    rows: dict[int, list[int]] = {}
    for y, x in zip(ys.tolist(), xs.tolist()):
        rows.setdefault(y, []).append(x)
    bands: list[list[int]] = []
    for y in sorted(rows):
        if bands and y - bands[-1][-1] <= gap:
            bands[-1].append(y)
        else:
            bands.append([y])
    return [(b[0], b[-1], sorted({x for y in b for x in rows[y]})) for b in bands]


def split_spans(xs: list[int], gap: int = 6):
    """行带内的 x 按间隙切成高亮段，返回 [(x0, x1), ...]。"""
    segs: list[list[int]] = []
    for x in sorted(set(xs)):
        if segs and x - segs[-1][-1] <= gap:
            segs[-1].append(x)
        else:
            segs.append([x])
    return [(s[0], s[-1]) for s in segs]


def clean_name(text: str) -> str:
    return "".join(ch for ch in text if ch not in PUNCT_STRIP).strip()


def ocr_image(engine, img, scale: int = 3):
    """整图识别一次，返回 [{text, score, x0, x1, y0, y1}]，坐标已还原到原图。

    为什么不裁高亮小图单独识别：实测裁剪过紧会丢版面信息，
    「丰盈玉米」被切成「玉米！」、「石」被识别成「[石]」。整图识别有完整版面，
    再按几何位置把高亮区间映射回字符下标即可。
    """
    import os
    import tempfile
    big = img.resize((img.width * scale, img.height * scale))
    fd, tmp = tempfile.mkstemp(suffix=".png")
    os.close(fd)
    try:
        big.save(tmp)
        result, _ = engine(tmp)
    finally:
        try:
            os.unlink(tmp)
        except OSError:
            pass
    blocks = []
    for item in (result or []):
        if not isinstance(item, (list, tuple)) or len(item) < 2:
            continue
        poly, text = item[0], item[1]
        score = float(item[2]) if len(item) > 2 and item[2] is not None else 0.0
        xs = [p[0] / scale for p in poly]
        ys = [p[1] / scale for p in poly]
        blocks.append({
            "text": str(text), "score": score,
            "x0": min(xs), "x1": max(xs), "y0": min(ys), "y1": max(ys),
        })
    blocks.sort(key=lambda b: (b["y0"], b["x0"]))
    return blocks


def spans_to_names(text: str, x0: float, x1: float, segs, tol: float = 1.5):
    """把高亮 x 区间映射成该行文本的字符下标，返回 (names, spans)。

    游戏字体全角中文近似等宽，按「行框宽 / 字符数」线性映射即可；
    映射结果最终还要过合法名校验，映射偏了会立刻暴露。
    """
    n = len(text)
    if not n or x1 <= x0:
        return [], []
    cw = (x1 - x0) / n
    names, spans = [], []
    for sx0, sx1 in segs:
        if sx1 < x0 - tol or sx0 > x1 + tol:
            continue
        i0 = max(0, min(n, int(round((sx0 - x0) / cw))))
        i1 = max(0, min(n, int(round((sx1 - x0) / cw))))
        if i1 <= i0:
            i1 = min(n, i0 + 1)
        spans.append((i0, i1))
        name = clean_name(text[i0:i1])
        if name:
            names.append(name)
    return names, spans


def classify_band(y_center: float, title_marks: list[tuple[float, str]]) -> str:
    """按标题位置判定该行属于今日还是明日；没有标题时一律归今日。"""
    if not title_marks:
        return "today"
    kind = "today"
    for y, k in sorted(title_marks):
        if y_center >= y:
            kind = k
        else:
            break
    return kind


def complete_prefix(name: str, legal: set[str]) -> tuple[str, bool]:
    """唯一前缀补全：'石' -> '石材'、'木' -> '木材'。多义或无匹配时原样返回。"""
    if name in legal:
        return name, False
    hits = [n for n in legal if n.startswith(name) and len(n) > len(name)]
    if len(hits) == 1:
        return hits[0], True
    return name, False


def read_shot(path: Path, engine, debug: bool = False):
    """读一张新闻截图，返回 (今日名列表, 明日名列表)。"""
    Image, _ = _import_ocr()
    if not path.exists():
        fail(f"--shot 指定的截图不存在：{path}")
    img = Image.open(path)
    mask = highlight_mask(img)
    bands = highlight_bands(mask)
    if not bands:
        fail(f"未在截图中找到涨价材料高亮：{path}")

    blocks = ocr_image(engine, img)
    if debug:
        log(f"[ocr] {path.name} 整图识别 {len(blocks)} 行")

    # 标题定位：用 OCR 文本里含「今日新闻 / 明日预告」的块确定分界 y
    title_marks: list[tuple[float, str]] = []
    for b in blocks:
        flat = clean_name(b["text"])
        if any(t in flat for t in TODAY_TITLES):
            title_marks.append(((b["y0"] + b["y1"]) / 2, "today"))
        elif any(t in flat for t in TOMORROW_TITLES):
            title_marks.append(((b["y0"] + b["y1"]) / 2, "tomorrow"))
    if not title_marks:
        log("[WARN] 未找到「今日新闻 / 明日预告」标题，全部材料按今日处理")

    today: list[str] = []
    tomorrow: list[str] = []
    for y0, y1, xs in bands:
        segs = split_spans(xs)
        # 找与该行带 y 重叠最多的 OCR 块
        best, best_ov = None, 0.0
        for b in blocks:
            ov = min(y1, b["y1"]) - max(y0, b["y0"])
            if ov > best_ov:
                best, best_ov = b, ov
        if not best:
            if debug:
                log(f"[ocr] 行带 y{y0}-{y1} 没有匹配到 OCR 行，跳过")
            continue
        names, spans = spans_to_names(best["text"], best["x0"], best["x1"], segs)
        bucket = classify_band((y0 + y1) / 2, title_marks)
        if debug:
            log(f"[ocr] y{y0}-{y1} [{bucket}] {best['text']!r} "
                f"score={best['score']:.2f} spans={spans} -> {names}")
        (today if bucket == "today" else tomorrow).extend(names)
    return today, tomorrow

# ---------- 阿里云 DNS ----------

ALIYUN_ENDPOINT = "https://dns.aliyuncs.com/"
ALIYUN_API_VERSION = "2015-01-09"
DEFAULT_TTL = 600

# 云解析里当前承载行情的 TXT 记录（可在 data/config.json 的 rise.record / rise.zone 覆盖）。
# 注意：zone 是阿里云云解析控制台里那个「域名」（RAM 资源粒度也是它），
# 记录名 shop-daily-rise.azurpromilia.gakutada.cn 在 gakutada.cn 这个域名下，
# RR = shop-daily-rise.azurpromilia，不是 shop-daily-rise。
DEFAULT_RISE_RECORD = "shop-daily-rise.azurpromilia.gakutada.cn"
DEFAULT_RISE_ZONE = "gakutada.cn"

# 官方文档的签名测试向量（DescribeRegions 示例）。实现必须能算出这个值，
# 否则签名细节（编码规则 / 参数排序）一定写错了。
SIGN_TEST_PARAMS = {
    "AccessKeyId": "testid",
    "Action": "DescribeRegions",
    "Format": "XML",
    "SignatureMethod": "HMAC-SHA1",
    "SignatureNonce": "3ee8c1b8-83d3-44af-a94f-4e0ad82fd6cf",
    "SignatureVersion": "1.0",
    "Timestamp": "2016-02-23T12:46:24Z",
    "Version": "2014-05-26",
}
SIGN_TEST_SECRET = "testsecret"
SIGN_TEST_EXPECT = "OLeaidS1JvxuMvnyHOwuJ+uX5qY="


def pct(value) -> str:
    """阿里云要求的 RFC 3986 编码：只保留 A-Z a-z 0-9 - _ . ~。"""
    import urllib.parse
    return urllib.parse.quote(str(value), safe="~")


def sign_params(params: dict, secret: str) -> tuple[str, str]:
    """返回 (signature, string_to_sign)。GET 请求的 RPC 签名。"""
    import base64
    import hashlib
    import hmac
    canon = "&".join(f"{pct(k)}={pct(v)}" for k, v in sorted(params.items()))
    sts = "GET&%2F&" + pct(canon)
    digest = hmac.new((secret + "&").encode("utf-8"), sts.encode("utf-8"), hashlib.sha1).digest()
    return base64.b64encode(digest).decode("ascii"), sts


def self_test_signature() -> None:
    sig, sts = sign_params(SIGN_TEST_PARAMS, SIGN_TEST_SECRET)
    if sig != SIGN_TEST_EXPECT:
        fail(f"签名自检失败：算出 {sig}，期望 {SIGN_TEST_EXPECT}\nStringToSign: {sts}")
    log("[OK] 阿里云 RPC 签名测试向量通过")


def aliyun_credentials() -> tuple[str, str]:
    """读阿里云长期 AccessKey：优先 ALIYUN_ACCESS_KEY / ALIYUN_ACCESS_SECRET，兼容旧名 ALIYUN_API_KEY / ALIYUN_API_SECRET。"""
    import os
    key = (os.environ.get("ALIYUN_ACCESS_KEY") or os.environ.get("ALIYUN_API_KEY") or "").strip()
    secret = (os.environ.get("ALIYUN_ACCESS_SECRET") or os.environ.get("ALIYUN_API_SECRET") or "").strip()
    missing = [n for n, v in (("ALIYUN_ACCESS_KEY", key), ("ALIYUN_ACCESS_SECRET", secret)) if not v]
    if missing:
        fail("缺少环境变量：" + "、".join(missing) +
             "（--publish 需要阿里云 AccessKey，请先设置再运行；凭据不会写进任何文件）")
    return key, secret


def aliyun_call(action: str, params: dict, key: str, secret: str, endpoint: str) -> dict:
    """调用一个阿里云 RPC 接口，返回解析后的 JSON。"""
    import json as _json
    import urllib.parse
    import urllib.request
    import uuid
    from datetime import datetime as _dt

    full = dict(params)
    full.update({
        "Action": action,
        "Format": "JSON",
        "Version": ALIYUN_API_VERSION,
        "AccessKeyId": key,
        "SignatureMethod": "HMAC-SHA1",
        "SignatureVersion": "1.0",
        "SignatureNonce": str(uuid.uuid4()),
        "Timestamp": _dt.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"),
    })
    sig, _sts = sign_params(full, secret)
    full["Signature"] = sig
    url = endpoint.rstrip("/") + "/?" + urllib.parse.urlencode(full)
    req = urllib.request.Request(url, headers={"User-Agent": "azurpromilia-shop/rise_publish"})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            body = resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        fail(f"阿里云 {action} 失败（HTTP {exc.code}）：{detail[:400]}")
    except urllib.error.URLError as exc:
        fail(f"阿里云 {action} 网络失败：{exc.reason}")
    try:
        return _json.loads(body)
    except ValueError:
        fail(f"阿里云 {action} 返回的不是 JSON：{body[:300]}")
    raise AssertionError  # 不可达


def split_record(record: str, zone: str = "") -> tuple[str, str]:
    """把完整记录名拆成 (RR, DomainName)。

    给了 zone（云解析里实际托管该记录的域名）时按 zone 切：
      'shop-daily-rise.azurpromilia.gakutada.cn' + 'gakutada.cn'
        -> ('shop-daily-rise.azurpromilia', 'gakutada.cn')
    记录名不在 zone 下直接拒绝——保证脚本只会碰配置里这一条记录。
    没给 zone 才退回旧口径（第一段当 RR），只对单级 RR 成立。
    """
    record = record.strip().strip(".").lower()
    zone = zone.strip().strip(".").lower()
    if not record:
        fail("记录名为空")
    if zone:
        suffix = "." + zone
        if record == zone or not record.endswith(suffix):
            fail(f"记录名「{record}」不在云解析域名「{zone}」下：脚本只允许改配置里的这一条记录")
        rr = record[: -len(suffix)]
        if not rr:
            fail(f"记录名「{record}」拆不出主机记录 RR")
        return rr, zone
    parts = record.split(".")
    if len(parts) < 3:
        fail(f"记录名「{record}」无法拆出 RR 与域名：至少需要三段，例如 shop-daily-rise.example.com")
    return parts[0], ".".join(parts[1:])


def find_record(rr: str, domain: str, key: str, secret: str, endpoint: str):
    """返回既有 TXT 记录 dict，没有则 None。"""
    data = aliyun_call("DescribeDomainRecords", {
        "DomainName": domain,
        "RRKeyWord": rr,
        "Type": "TXT",
        "PageSize": 100,
    }, key, secret, endpoint)
    for rec in ((data.get("DomainRecords") or {}).get("Record") or []):
        if rec.get("RR") == rr and (rec.get("Type") or "").upper() == "TXT":
            return rec
    return None


def publish_record(record: str, value: str, key: str, secret: str, endpoint: str,
                   zone: str = "") -> str:
    """写入 TXT 记录，返回 'created' 或 'updated'。只动 record 指定的那一条。"""
    rr, domain = split_record(record, zone)
    log(f"目标记录：RR={rr} / DomainName={domain} / Type=TXT（{rr}.{domain}）")
    existing = find_record(rr, domain, key, secret, endpoint)
    if existing:
        aliyun_call("UpdateDomainRecord", {
            "RecordId": existing.get("RecordId"),
            "RR": rr,
            "Type": "TXT",
            "Value": value,
            "TTL": str(existing.get("TTL") or DEFAULT_TTL),
        }, key, secret, endpoint)
        return "updated"
    aliyun_call("AddDomainRecord", {
        "DomainName": domain,
        "RR": rr,
        "Type": "TXT",
        "Value": value,
        "TTL": str(DEFAULT_TTL),
    }, key, secret, endpoint)
    return "created"


def readback_doh(record: str) -> str | None:
    """用 DoH 回读记录值，返回剥离外层引号后的字符串；失败返回 None。"""
    import json as _json
    import urllib.parse
    import urllib.request
    endpoints = [
        "https://dns.alidns.com/resolve",
        "https://cloudflare-dns.com/dns-query",
    ]
    for base in endpoints:
        url = base + "?" + urllib.parse.urlencode({"name": record, "type": "TXT"})
        headers = {"User-Agent": "azurpromilia-shop/rise_publish"}
        if "alidns" not in base:
            headers["accept"] = "application/dns-json"
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = _json.loads(resp.read().decode("utf-8", errors="replace"))
        except Exception:
            continue
        answers = [a for a in (data.get("Answer") or []) if a.get("type") == 16]
        if not answers:
            continue
        raw = "".join(a.get("data") or "" for a in answers)
        # 阿里云与 Cloudflare 返回带外层引号的字符串，Google 返回裸值
        if raw.startswith('"'):
            import re
            parts = re.findall(r'"((?:[^"\\]|\\.)*)"', raw)
            raw = "".join(p.replace('\\"', '"').replace("\\\\", "\\") for p in parts)
        return raw
    return None

def _complete_list(names: list[str], legal: set[str]) -> list[str]:
    """对输入做唯一前缀补全（OCR、手工 --today/--tomorrow、--from-file 共用），并打印补全提示。"""
    out: list[str] = []
    for n in names:
        full, changed = complete_prefix(n, legal)
        if changed:
            log(f"[补全] 「{n}」→「{full}」")
        out.append(full)
    return out


def run_self_test() -> int:
    """离线自检：签名测试向量 + OCR 样本。不联网、不写文件。"""
    self_test_signature()
    sample = ROOT / "_shot" / "rise.png"
    if sample.exists():
        _Image, RapidOCR = _import_ocr()
        today, tomorrow = read_shot(sample, RapidOCR())
        expect_today = ["丰盈玉米", "水灵瓜", "石"]
        expect_tomorrow = ["脆心红萝", "派派", "木"]
        if today != expect_today or tomorrow != expect_tomorrow:
            fail(f"OCR 样本自检失败：\n  今日 {today}（期望 {expect_today}）\n"
                 f"  明日 {tomorrow}（期望 {expect_tomorrow}）")
        log(f"[OK] OCR 样本自检通过：今日 {today} / 明日 {tomorrow}")
    else:
        log(f"[SKIP] 找不到 OCR 样本 {sample}，跳过样本断言")
    self_test_short_names()
    self_test_history()
    self_test_record_target()
    log("[OK] 自检完成")
    return 0


def self_test_short_names() -> None:
    """短名补全自检：石/木/矿 → 石材/木材/矿物；全名不变，歧义/无匹配不猜。"""
    legal, _families, _groups, _prefixes = load_name_sets()
    for short, full in {"石": "石材", "木": "木材", "矿": "矿物"}.items():
        got, changed = complete_prefix(short, legal)
        if got != full or not changed:
            fail(f"短名补全自检失败：{short} 得到 {got}（changed={changed}），期望 {full}")
        if complete_prefix(full, legal) != (full, False):
            fail(f"短名补全自检失败：全名 {full} 不应再被改写")
    # 多义前缀：合法名首字若命中多个名字，必须原样返回、交给校验报候选
    firsts: dict[str, int] = {}
    for n in legal:
        firsts[n[0]] = firsts.get(n[0], 0) + 1
    for first, cnt in firsts.items():
        if cnt > 1:
            if complete_prefix(first, legal) != (first, False):
                fail(f"短名补全自检失败：多义前缀 {first}（{cnt} 个候选）不应被补全")
            break
    log("[OK] 短名补全自检通过：石→石材、木→木材、矿→矿物（全名与多义前缀不受影响）")


def self_test_record_target() -> None:
    """发布目标自检：记录名按 zone 切出的 RR / DomainName 必须与 config.json 一致。"""
    rr, dom = split_record("shop-daily-rise.azurpromilia.gakutada.cn", "gakutada.cn")
    if (rr, dom) != ("shop-daily-rise.azurpromilia", "gakutada.cn"):
        fail(f"记录名拆分错误：得到 RR={rr} DomainName={dom}")
    rr_old, dom_old = split_record("shop-daily-rise.azurpromilia.gakutada.cn")
    if (rr_old, dom_old) != ("shop-daily-rise", "azurpromilia.gakutada.cn"):
        fail(f"无 zone 时的旧口径拆分异常：RR={rr_old} DomainName={dom_old}")
    try:
        split_record("shop-daily-rise.azurpromilia.gakutada.cn", "example.com")
    except SystemExit:
        pass
    else:
        fail("记录名不在 zone 下时没有拒绝")
    cfg_path = DATA / "config.json"
    record, zone = DEFAULT_RISE_RECORD, DEFAULT_RISE_ZONE
    if cfg_path.exists():
        rise_cfg = json.loads(cfg_path.read_text(encoding="utf-8-sig")).get("rise") or {}
        record = rise_cfg.get("record") or record
        zone = rise_cfg.get("zone") or zone
    rr, dom = split_record(record, zone)
    if rr + "." + dom != record.strip().strip(".").lower():
        fail(f"配置的记录名 {record} 与拆分结果 {rr}.{dom} 不一致")
    log(f"[OK] 发布目标自检通过：{record}（RR={rr} / DomainName={dom} / TXT）")


def self_test_history() -> None:
    """历史表往返自检：CSV 解析、names_to_row 形状、exists 去重，都在临时目录里做。"""
    import tempfile
    global HISTORY_CSV, HISTORY_DB
    saved = (HISTORY_CSV, HISTORY_DB)
    with tempfile.TemporaryDirectory() as td:
        try:
            HISTORY_CSV = Path(td) / "rise-history.csv"
            HISTORY_DB = Path(td) / "rise.db"
            groups = {"矿物", "木材", "石材", "皮", "奇波素材"}
            data = {
                "20261203": ["红茄", "丰盈玉米", "矿物"],
                "20261204": ["脆心红萝", "派派", "木材"],
                "20261205": ["金麦"],
            }
            save_history(data, groups)
            got = read_history()
            if got != data:
                fail(f"历史表往返自检失败：写入 {data}，读回 {got}")
            item1, item2, grp = names_to_row(data["20261203"], groups)
            if (item1, item2, grp) != ("红茄", "丰盈玉米", "矿物"):
                fail(f"历史表列映射自检失败：{item1},{item2},{grp}")
            item1, item2, grp = names_to_row(data["20261205"], groups)
            if (item1, item2, grp) != ("金麦", "", ""):
                fail(f"历史表单条自检失败：{item1},{item2},{grp}")
            added, skipped = merge_history({"20261203": ["别的"], "20261206": ["金麦", "狼椒"]})
            if added != ["20261206"] or skipped != ["20261203"]:
                fail(f"历史表 exists 去重自检失败：added={added} skipped={skipped}")
            if read_history()["20261203"] != ["红茄", "丰盈玉米", "矿物"]:
                fail("历史表 exists 去重自检失败：已存在的日期被改写")
            import sqlite3
            conn = sqlite3.connect(str(HISTORY_DB))
            try:
                n = conn.execute("SELECT COUNT(*) FROM rise").fetchone()[0]
            finally:
                conn.close()
            if n != 4:
                fail(f"历史表 sqlite 镜像自检失败：{n} 行，期望 4 行")
        finally:
            HISTORY_CSV, HISTORY_DB = saved
    log("[OK] 历史表自检通过：CSV 往返 / 列映射 / exists 去重 / sqlite 镜像")


# ---------- 入口 ----------

def read_from_file(path: Path) -> tuple[list[str], list[str]]:
    if not path.exists():
        fail(f"--from-file 指定的文件不存在：{path}")
    today: list[str] = []
    tomorrow: list[str] = []
    target = today
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        s = line.strip()
        if not s or s.startswith("#"):
            continue
        low = s.lower().rstrip(":：")
        if low in {"today", "今日", "今天"}:
            target = today
            continue
        if low in {"tomorrow", "明日", "明天"}:
            target = tomorrow
            continue
        target.extend(parse_names(s))
    return today, tomorrow


def main() -> int:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8-sig", errors="replace")
        except Exception:
            pass

    ap = argparse.ArgumentParser(description="生成 shop-daily-rise 的 DNS TXT 载荷（base64）")
    ap.add_argument("--today", help="今日涨价材料，逗号分隔")
    ap.add_argument("--tomorrow", help="明日涨价材料，逗号分隔")
    ap.add_argument("--from-file", help="从文件按行读入（today / tomorrow 分段）")
    ap.add_argument("--shot", action="append", metavar="PNG",
                    help="从游戏内新闻截图读涨价材料，可重复；与 --today 叠加")
    ap.add_argument("--ocr-debug", action="store_true", help="打印 OCR 每行文本、高亮区间与置信度")
    ap.add_argument("--publish", action="store_true",
                    help="生成后调用阿里云 DNS 写入 TXT 记录（需 ALIYUN_ACCESS_KEY / ALIYUN_ACCESS_SECRET）")
    ap.add_argument("--self-test", action="store_true",
                    help="跑签名测试向量与 OCR 样本断言后退出，不写任何文件")
    ap.add_argument("--date", help="今日键，YYYYMMDD，默认 UTC+8 当天")
    ap.add_argument("--dry-run", action="store_true", help="只打印，不写留档")
    ap.add_argument("--out-dir", help=f"留档目录，默认 {DEFAULT_OUT_DIR}")
    ap.add_argument("--import-archives", action="store_true",
                    help=f"把 {DEFAULT_OUT_DIR} 下 rise-*.txt 的留档导入历史表后退出")
    ap.add_argument("--show-history", action="store_true", help="打印历史表最近 20 天后退出")
    ap.add_argument("--force", action="store_true",
                    help="历史表里同一天已有记录时覆盖它（默认跳过）")
    args = ap.parse_args()

    if args.publish and args.dry_run:
        fail("--publish 与 --dry-run 语义冲突：干跑就是不产生任何副作用，不能同时写 DNS")
    if args.self_test:
        return run_self_test()
    if args.show_history:
        show_history()
        return 0
    if args.import_archives:
        out_dir = Path(args.out_dir) if args.out_dir else DEFAULT_OUT_DIR
        added, _skipped = import_archives(out_dir)
        log(f"[OK] 历史表：{HISTORY_CSV}")
        log(f"  共 {len(added)} 天：{'、'.join(added) if added else '（无）'}")
        log(f"  sqlite 镜像：{HISTORY_DB}")
        return 0

    legal, families, groups, _prefixes = load_name_sets()
    day = parse_date(args.date)

    today = parse_names(args.today)
    tomorrow = parse_names(args.tomorrow)
    if args.from_file:
        f_today, f_tomorrow = read_from_file(Path(args.from_file))
        today.extend(f_today)
        tomorrow.extend(f_tomorrow)
    if args.shot:
        _Image, RapidOCR = _import_ocr()
        engine = RapidOCR()
        for shot in args.shot:
            s_today, s_tomorrow = read_shot(Path(shot), engine, debug=args.ocr_debug)
            log(f"截图 {Path(shot).name}：今日 {len(s_today)} 个 / 明日 {len(s_tomorrow)} 个")
            today.extend(s_today)
            tomorrow.extend(s_tomorrow)
    # 唯一前缀补全（'石' -> '石材'、'木' -> '木材'、'矿' -> '矿物'）：
    # 手工 --today/--tomorrow、--from-file、--shot 以及历史回填都走这一步
    today = _complete_list(today, legal)
    tomorrow = _complete_list(tomorrow, legal)
    if not today:
        key = day.strftime("%Y%m%d")
        filled = lookup_history(key)
        if filled:
            today = filled
            log(f"今日材料为空，已从历史表回填 {key}：{'、'.join(today)}")
        else:
            fail(f"今日涨价材料为空：历史表里没有 {key} 的记录，"
                 f"请用 --today / --from-file / --shot 提供至少一个名字")

    today = check_names(today, legal, "今日材料", families, groups)
    tomorrow = check_names(tomorrow, legal, "明日材料", families, groups)

    obj = build_payload(day, today, tomorrow)
    value = encode_payload(obj)
    check_capacity(value)
    plain = json.dumps(obj, ensure_ascii=False)

    record = DEFAULT_RISE_RECORD
    zone = DEFAULT_RISE_ZONE
    cfg_path = DATA / "config.json"
    if cfg_path.exists():
        cfg = json.loads(cfg_path.read_text(encoding="utf-8-sig"))
        rise_cfg = cfg.get("rise") or {}
        record = rise_cfg.get("record") or record
        zone = rise_cfg.get("zone") or zone

    out_dir = Path(args.out_dir) if args.out_dir else DEFAULT_OUT_DIR
    if args.dry_run:
        log("[dry-run] 不写留档")
    else:
        try:
            path = write_archive(value, plain, record, out_dir)
        except OSError as exc:
            fail(f"留档写入失败（{out_dir}）：{exc}")
        log(f"留档：{path}")

    if not args.dry_run:
        added, skipped = merge_history(obj, force=args.force)
        if added:
            log(f"历史表写入：{'、'.join(added)} -> {HISTORY_CSV}")
        if skipped:
            log(f"历史表已存在，跳过：{'、'.join(skipped)}（需要覆盖加 --force）")

    log("")
    log(f"记录名：{record}")
    log(f"类型：TXT")
    log(f"键：{'、'.join(obj.keys())}")
    log(f"今日 {len(today)} 个：{'、'.join(today)}")
    if tomorrow:
        log(f"明日 {len(tomorrow)} 个：{'、'.join(tomorrow)}")
    else:
        log("明日：未提供（次日会出现行情缺口）")
    log("")
    log(f"base64 长度：{len(value)} / {RECORD_LIMIT}")
    log("记录值（整段复制粘贴）：")
    log(value)
    log("")
    log(f"解码核对：{plain}")

    if not args.publish:
        return 0

    # ---- 阿里云 DNS 自动写入 ----
    import os
    key, secret = aliyun_credentials()
    endpoint = (os.environ.get("ALIYUN_DNS_ENDPOINT") or ALIYUN_ENDPOINT).strip()
    log("")
    log("---- 写入阿里云 DNS ----")
    log(f"端点：{endpoint}")
    action = publish_record(record, value, key, secret, endpoint, zone)
    log(f"[OK] 已{'创建' if action == 'created' else '更新'}记录：{record}")

    back = readback_doh(record)
    if back is None:
        log("[WARN] 写入已提交，但 DoH 回读失败（端点不可达），无法确认生效")
        return 0
    if back == value:
        log("[OK] DoH 回读一致，记录已生效")
        return 0
    log("[WARN] 写入已提交，但 DoH 回读不一致")
    log(f"  写入值：{value}")
    log(f"  回读值：{back}")
    log(f"  记录 TTL 为 600 秒，回读可能仍是缓存中的旧值；请等 TTL 过期后再核对")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
