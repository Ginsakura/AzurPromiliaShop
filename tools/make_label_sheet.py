# -*- coding: utf-8 -*-
"""临时：给聚类出的 45 个材料贴图配上候选名，画一张中文标注的核对表。"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
import shot_parse as sp  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
TD = ROOT / "data" / "templates" / "materials"
LABEL_CSV = ROOT / "data" / "templates" / "materials_labels.csv"


def load_labels() -> dict:
    labels = {}
    if LABEL_CSV.exists():
        import csv
        with LABEL_CSV.open(encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                v = (r.get("label") or "").strip()
                if v:
                    labels[int(r["id"])] = v
    return labels

FONT = "C:/Windows/Fonts/msyh.ttc"


def main():
    files = sorted(TD.glob("*.png"))
    cell_w, cell_h = 128, 150
    cols = 9
    rows = (len(files) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), (246, 242, 234))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype(FONT, 15)
    small = ImageFont.truetype(FONT, 13)

    meta = []
    labels = load_labels()
    for i, p in enumerate(files):
        cid = int(p.stem.split("_")[0])
        name = labels.get(cid, "?")
        icon = sp.imread(p)
        r, c = divmod(i, cols)
        if icon is not None:
            im = Image.fromarray(icon[:, :, ::-1]).resize((100, 100), Image.LANCZOS)
            sheet.paste(im, (c * cell_w + 14, r * cell_h + 8))
        draw.text((c * cell_w + 14, r * cell_h + 112), f"#{cid:02d}  {name}", font=font, fill=(40, 38, 34))
        meta.append({"id": cid, "file": p.name, "label": name if name != "?" else ""})

    out = ROOT / "tools" / "out" / "clusters_labeled.png"
    sheet.save(out)
    (TD.parent / "materials.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")

    import csv
    with (ROOT / "data" / "templates" / "materials_labels.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["id", "label", "template_file", "说明"])
        for m in meta:
            w.writerow([f"{m['id']:02d}", m["label"], m["file"], "" if m["label"] else "待命名"])
    print("saved", out, "named", sum(1 for m in meta if m["label"]), "/", len(meta))


if __name__ == "__main__":
    main()
