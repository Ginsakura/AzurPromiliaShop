#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
serve.py —— 本地静态服务 + SQLite 数据接口。

    python serve.py            # http://127.0.0.1:8765/ 自动打开浏览器
    python serve.py --port 9000 --no-browser

用 http 打开页面时，前端优先调用 /api/data（读 shop.db），
所以改完 CSV 后：python build.py -> 刷新页面即可，无需重启服务。
"""
from __future__ import annotations

import argparse
import json
import sqlite3
import sys
import threading
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
DB = ROOT / "shop.db"
CONFIG = ROOT / "data" / "config.json"


def payload() -> dict:
    if not DB.exists():
        raise RuntimeError("shop.db 不存在，请先运行 python build.py")
    con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    con.row_factory = sqlite3.Row
    items = []
    for r in con.execute("SELECT * FROM items ORDER BY category, name"):
        alias = [a for a in (r["alias"] or "").replace(",", "、").split("、") if a.strip()]
        items.append({
            "name": r["name"], "category": r["category"], "tier": r["tier"], "group": r["grp"],
            "station": r["station"] or "", "kind": r["kind"] or "", "satiety": r["satiety"],
            "price": r["price"], "basis": r["price_basis"],
            "confidence": r["confidence"],
            "source": r["source"], "alias": alias, "note": r["note"], "icon": r["icon"],
        })
    recipes = [
        {"product": r["product"], "ingredient": r["ingredient"], "qty": r["qty"],
         "confidence": r["confidence"], "note": r["note"]}
        for r in con.execute("SELECT * FROM recipes ORDER BY product, ingredient")
    ]
    meta = {r["key"]: r["value"] for r in con.execute("SELECT * FROM meta")}
    con.close()

    try:
        warnings = json.loads(meta.get("warnings") or "[]")
    except json.JSONDecodeError:
        warnings = []

    cfg = json.loads(CONFIG.read_text(encoding="utf-8-sig")) if CONFIG.exists() else {}
    star = {}
    star_path = CONFIG.parent / "star_rates.json"
    if star_path.exists():
        star = json.loads(star_path.read_text(encoding="utf-8-sig"))
    return {
        "meta": {
            "builtAt": meta.get("built_at", ""),
            "source": "shop.db (SQLite)",
            "itemCount": len(items),
            "recipeCount": len(recipes),
            "warnings": warnings,
        },
        "config": {
            "title": cfg.get("title", "集市利润台"),
            "subtitle": cfg.get("subtitle", ""),
            "riseRate": float(cfg.get("rise_rate", 0.35)),
            "defaultRisenGroups": cfg.get("default_risen_groups", []),
            "presets": cfg.get("presets", []),
            "tierPrefixes": cfg.get("tier_prefixes", ["普通", "优质", "卓越"]),
            "starRates": star.get("rates", {"1": 1.0, "2": 1.25, "3": 1.5, "4": 2.0, "5": 2.5}),
            "starOverride": star.get("override", {}),
            # 行情配置：DOH 端点与记录名，前端直接读 cfg.rise
            "rise": cfg.get("rise", {}) or {},
        },
        "items": items,
        "recipes": recipes,
    }


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, directory: str | None = None, **kwargs):
        super().__init__(*args, directory=directory, **kwargs)

    def log_message(self, fmt, *args):  # 安静一点
        if "/api/" in (self.path or ""):
            sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    def _json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        # 缓存策略：页面 / 脚本 / 数据 / 样式不缓存；图片缓存 7 天。
        # GitHub Pages 不支持自定义响应头，线上行为见 README。
        if not self.path.startswith("/api/"):
            path = urlparse(self.path).path.lower()
            if path.endswith((".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".ico")):
                self.send_header("Cache-Control", "public, max-age=604800")
            elif path in ("", "/") or path.endswith("/") or path.endswith((".html", ".js", ".json", ".css")):
                self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
                self.send_header("Pragma", "no-cache")
                self.send_header("Expires", "0")
            else:
                self.send_header("Cache-Control", "no-cache, must-revalidate")
        super().end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        try:
            if parsed.path == "/api/data":
                return self._json(payload())
            if parsed.path == "/api/items":
                return self._json(payload()["items"])
            if parsed.path == "/api/recipes":
                return self._json(payload()["recipes"])
            if parsed.path == "/api/sql":
                q = (parse_qs(parsed.query).get("q") or [""])[0].strip()
                if not q:
                    return self._json({"error": "缺少 q 参数"}, 400)
                if not q.lower().startswith(("select", "with")):
                    return self._json({"error": "只允许 SELECT 查询"}, 400)
                con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
                con.row_factory = sqlite3.Row
                try:
                    rows = [dict(r) for r in con.execute(q).fetchmany(500)]
                finally:
                    con.close()
                return self._json({"rows": rows})
            if parsed.path == "/api/health":
                return self._json({"ok": True, "db": DB.exists()})
        except Exception as exc:  # noqa: BLE001 - 本地工具，直接把错误回给前端
            return self._json({"error": str(exc)}, 500)
        return super().do_GET()


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--no-browser", action="store_true")
    args = ap.parse_args()

    if not DB.exists():
        print("[WARN] 还没有 shop.db，正在执行 build.py ...")
        import subprocess
        subprocess.run([sys.executable, str(ROOT / "build.py")], cwd=ROOT, check=False)

    handler = partial(Handler, directory=str(ROOT))
    httpd = ThreadingHTTPServer((args.host, args.port), handler)
    url = f"http://{args.host}:{args.port}/"
    print(f"集市利润台已启动：{url}")
    print("数据接口：/api/data  /api/items  /api/recipes  /api/sql?q=SELECT...")
    print("按 Ctrl+C 停止。")
    if not args.no_browser:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止。")
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
