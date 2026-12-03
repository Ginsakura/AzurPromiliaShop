# -*- coding: utf-8 -*-
"""生成 shop-daily-rise 的 DNS TXT 记录载荷（base64）。

用法：
  python tools/rise_publish.py --today 糖心包菜,金沙南瓜,矿物 --tomorrow 金麦,丰盈玉米,奇波素材
  python tools/rise_publish.py --today ... --tomorrow ... --dry-run
  python tools/rise_publish.py --from-file _collect/rise.txt
  python tools/rise_publish.py --date 20261201 --today ...

默认取 UTC+8 当天为「今日键」，次日键由当日 +1 天生成。载荷形如
{"20261201":["糖心包菜","金沙南瓜","矿物"],"20261202":["金麦","丰盈玉米","奇波素材"]}，
紧凑 JSON（ensure_ascii=False, separators=(',',':')）→ UTF-8 → base64（标准字母表）。
把输出的值整段粘贴到阿里云 DNS 的 TXT 记录里即可（记录值超长时阿里云会自动切分，
读取端已按引号分段拼接）。
"""
from __future__ import annotations

import argparse
import base64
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
    ap.add_argument("--from-file", help="从文件按行读入（为后续 OCR 预留）")
    ap.add_argument("--date", help="今日键，YYYYMMDD，默认 UTC+8 当天")
    ap.add_argument("--dry-run", action="store_true", help="只打印，不写留档")
    ap.add_argument("--out-dir", help=f"留档目录，默认 {DEFAULT_OUT_DIR}")
    args = ap.parse_args()

    legal, families, groups, _prefixes = load_name_sets()
    day = parse_date(args.date)

    today = parse_names(args.today)
    tomorrow = parse_names(args.tomorrow)
    if args.from_file:
        f_today, f_tomorrow = read_from_file(Path(args.from_file))
        today.extend(f_today)
        tomorrow.extend(f_tomorrow)
    if not today:
        fail("今日涨价材料为空：请用 --today 或 --from-file 提供至少一个名字")

    today = check_names(today, legal, "今日材料", families, groups)
    tomorrow = check_names(tomorrow, legal, "明日材料", families, groups)

    obj = build_payload(day, today, tomorrow)
    value = encode_payload(obj)
    check_capacity(value)
    plain = json.dumps(obj, ensure_ascii=False)

    record = "shop-daily-rise.azurpromilia.gakutada.cn"
    cfg_path = DATA / "config.json"
    if cfg_path.exists():
        cfg = json.loads(cfg_path.read_text(encoding="utf-8-sig"))
        record = (cfg.get("rise") or {}).get("record") or record

    out_dir = Path(args.out_dir) if args.out_dir else DEFAULT_OUT_DIR
    if args.dry_run:
        log("[dry-run] 不写留档")
    else:
        try:
            path = write_archive(value, plain, record, out_dir)
        except OSError as exc:
            fail(f"留档写入失败（{out_dir}）：{exc}")
        log(f"留档：{path}")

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
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
