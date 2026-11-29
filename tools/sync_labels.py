# -*- coding: utf-8 -*-
"""sync_labels.py —— 以 data/templates/materials/<编号>_<名称>.png 的文件名为准，
重建 materials_labels.csv，并报出重名（同一个名字挂了两个模板）。"""
from __future__ import annotations

import csv
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TD = ROOT / "data" / "templates" / "materials"
CSV_PATH = ROOT / "data" / "templates" / "materials_labels.csv"


def main() -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    meta_path = TD.parent / "materials.json"
    counts = {}
    if meta_path.exists():
        for m in json.loads(meta_path.read_text(encoding="utf-8")):
            counts[m["id"]] = m.get("count", 0)

    rows = []
    for p in sorted(TD.glob("*.png")):
        stem = p.stem
        cid, _, label = stem.partition("_")
        rows.append({"id": cid, "label": label, "file": p.name, "count": counts.get(cid, 0)})

    with CSV_PATH.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["id", "label", "template_file", "说明"])
        w.writeheader()
        for r in rows:
            w.writerow({"id": r["id"], "label": r["label"], "template_file": r["file"], "说明": ""})

    dup = [n for n, c in Counter(r["label"] for r in rows if r["label"]).items() if c > 1]
    print(f"模板 {len(rows)} 个，已全部命名" if all(r["label"] for r in rows) else f"模板 {len(rows)} 个，仍有未命名")
    if dup:
        print("重名：" + "、".join(dup))
        for name in dup:
            ids = [r["id"] for r in rows if r["label"] == name]
            print(f"  {name}: #{' #'.join(ids)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
