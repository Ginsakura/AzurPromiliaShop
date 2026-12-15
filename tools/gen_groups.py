# -*- coding: utf-8 -*-
"""从 data/items.csv 生成 GROUPS.md（组与成员清单）和 groups-review.csv（Excel 复核用）。

用法：python tools/gen_groups.py
改了 items.csv 的 group / station / category / tier 之后重跑一次即可。

列结构（12 列）：name,category,tier,group,station,kind,price,price_basis,confidence,source,alias,note
- group   = 类别：原材料是材料（作物/矿物/…），产物是产品（料理/工艺品/…）
- station = 工位：只有成品/半成品有值（烹饪/手工/磨坊/纺织/制革/熔炉）
"""
from __future__ import annotations

import collections
import csv
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent

STATIONS = ["烹饪", "手工", "磨坊", "纺织", "制革", "熔炉"]
MATERIAL_ORDER = ["作物", "制造作物", "黄金作物", "肉蛋奶", "花卉", "食材", "矿物", "石材", "奇波素材", "木材", "皮"]
PRODUCT_ORDER = ["料理", "料理半成品", "工艺品", "矿石制品", "织物和皮革"]
PREFIXES = ["普通", "优质", "卓越", "完美", "臻品"]

GROUP_NOTE = {
    "作物": "种植/采集的食材原料，带 1–3★ 档位",
    "制造作物": "月麻 / 云棉：是作物但没星级，专供纺织",
    "黄金作物": "耀目的丰盈玉米 / 耀目的金麦：只能出售，不参与任何配方",
    "肉蛋奶": "烹饪用的动物性原料，独立成组（不再放奇波素材）",
    "花卉": "加杜莲 / 岚灵花 / 金露花 / 飞燕花",
    "食材": "野采果实与调味料（白糖 / 蜜汁 / 6 种野采）",
    "矿物": "矿石与宝石（原「风铜」碎组已并入）",
    "石材": "尘石 / 坚岩，供熔炉烧砖",
    "奇波素材": "手工用料（角/鳞/羽/喙/壳/晶体等）+ 细密软绒",
    "木材": "软木 / 硬木 / 纤维",
    "皮": "完整的兽皮 / 破损的兽皮，只供制革",
    "烹饪": "灶台产出的成品料理",
    "手工": "工作台产出的摆件、器具与奇波素材制品",
    "磨坊": "磨坊产出的料理半成品（kind=料理半成品）",
    "纺织": "织布机产出的布料",
    "制革": "鞣革产出的皮革",
    "熔炉": "熔炉产出的锭与砖",
    "料理": "烹饪成品",
    "料理半成品": "磨坊产出的中间料（红茄酱 / 派派粉这类），kind=料理半成品",
    "工艺品": "手工成品里的摆件、器具与板材（软木板 / 硬木板 / 软绒围巾）",
    "矿石制品": "熔炉产出的锭与砖",
    "织物和皮革": "纺织的布料 + 制革的皮革（原「织物」「皮」两组合并）",
}

FENCE = chr(96) * 3

# 组类型判定
MATERIAL_CATS = {"原材料"}
PRODUCT_CATS = {"半成品", "成品"}


def load_rows():
    raw = (ROOT / "data" / "items.csv").read_text(encoding="utf-8-sig").splitlines()
    header = next(csv.reader([raw[0]]))
    rows = []
    for i, line in enumerate(raw[1:], start=2):
        if not line.strip():
            continue
        parts = next(csv.reader([line]))
        row = dict(zip(header, parts))
        row["_line"] = i
        rows.append(row)
    return rows


def family_of(name):
    for p in PREFIXES:
        if name.startswith(p) and len(name) > len(p):
            return name[len(p):]
    return name


def tier_label(t):
    t = int(t or 0)
    return "☆" if t == 0 else "★" * t


def main():
    rows = load_rows()

    mat_rows = [r for r in rows if r["category"] in MATERIAL_CATS]
    prod_rows = [r for r in rows if r["category"] in PRODUCT_CATS]

    mat_groups = []
    for g in [r["group"] for r in mat_rows]:
        if g not in mat_groups:
            mat_groups.append(g)
    mat_groups = [g for g in MATERIAL_ORDER if g in mat_groups] + [g for g in mat_groups if g not in MATERIAL_ORDER]

    st_groups = [s for s in STATIONS if any(r["station"] == s for r in prod_rows)]
    st_groups += sorted({r["station"] for r in prod_rows if r["station"] and r["station"] not in STATIONS})

    prod_groups = []
    for g in [r["group"] for r in prod_rows]:
        if g not in prod_groups:
            prod_groups.append(g)
    prod_groups = [g for g in PRODUCT_ORDER if g in prod_groups] + [g for g in prod_groups if g not in PRODUCT_ORDER]

    def members_mat(g):
        return [r for r in mat_rows if r["group"] == g]

    def members_st(s):
        return [r for r in prod_rows if r["station"] == s]

    def members_prod(g):
        return [r for r in prod_rows if r["group"] == g]

    with (ROOT / "groups-review.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["组", "组类型", "工位", "类别", "星级", "物品名", "族名", "kind", "价格", "别名", "items.csv 行号"])
        for g in mat_groups:
            for r in members_mat(g):
                w.writerow([g, "材料", "", r["category"], r["tier"], r["name"], family_of(r["name"]),
                            r.get("kind", ""), r["price"], r.get("alias", ""), r["_line"]])
        for s in st_groups:
            for r in members_st(s):
                w.writerow([s, "工位", s, r["category"], r["tier"], r["name"], family_of(r["name"]),
                            r.get("kind", ""), r["price"], r.get("alias", ""), r["_line"]])
        for g in prod_groups:
            for r in members_prod(g):
                w.writerow([g, "产品", r["station"], r["category"], r["tier"], r["name"], family_of(r["name"]),
                            r.get("kind", ""), r["price"], r.get("alias", ""), r["_line"]])

    out = []
    out.append("# 组与成员清单")
    out.append("")
    out.append("> 自动生成，**不要手改本文件**。数据源头是 data/items.csv，改完跑 python tools/gen_groups.py 重新生成。")
    out.append("")
    out.append("## 怎么改（人工复核用）")
    out.append("")
    out.append("| 想改什么 | 改哪里 | 说明 |")
    out.append("| --- | --- | --- |")
    out.append("| 物品属于哪个类别 | data/items.csv **第 4 列 group** | 原材料填材料（作物/矿物/…），成品半成品填产品（料理/工艺品/…） |")
    out.append("| 物品由哪个工位生产 | 同表 **第 5 列 station** | 只有成品/半成品填（烹饪/手工/磨坊/纺织/制革/熔炉），原材料留空 |")
    out.append("| 原材料 / 半成品 / 成品 | 同表 **第 2 列 category** | 只能这三个值，写错 build.py --check 会告警 |")
    out.append("| 料理半成品标记 | 同表 **第 6 列 kind** | 只有「料理半成品」类别才有意义，其余留空 |")
    out.append("| 星级 | 同表 **第 3 列 tier** | 0 = 无星级（☆），1–5 = ★～★★★★★ |")
    out.append("")
    out.append("改完在项目根目录跑：")
    out.append("")
    out.append(FENCE + "bat")
    out.append("python build.py --check     :: 先校验")
    out.append("python build.py             :: 重建 shop.db / data/shop-data.js")
    out.append("python tools/gen_groups.py  :: 重新生成本清单")
    out.append(FENCE)
    out.append("")
    out.append("**新增材料**不用改代码，页面侧栏会自动出现（build.py 没有硬编码组名）。")
    out.append("**新增工位**要同步改 assets/app.js 的 SRC_ORDER，否则新工位在筛选里排最后。")
    out.append("")
    out.append("---")
    out.append("")
    out.append("## 总览")
    out.append("")
    out.append("| 组 | 类型 | 行数 | 族数 | 说明 |")
    out.append("| --- | --- | --- | --- | --- |")
    for g in mat_groups:
        rs = members_mat(g)
        fams = set(family_of(r["name"]) for r in rs)
        out.append("| %s | 材料 | %d | %d | %s |" % (g, len(rs), len(fams), GROUP_NOTE.get(g, "")))
    for s in st_groups:
        rs = members_st(s)
        fams = set(family_of(r["name"]) for r in rs)
        out.append("| %s | 工位 | %d | %d | %s |" % (s, len(rs), len(fams), GROUP_NOTE.get(s, "")))
    for g in prod_groups:
        rs = members_prod(g)
        fams = set(family_of(r["name"]) for r in rs)
        out.append("| %s | 产品 | %d | %d | %s |" % (g, len(rs), len(fams), GROUP_NOTE.get(g, "")))
    out.append("| **合计** | | **%d** | | 材料 %d 个（%d 行）、工位 %d 个（%d 行）、产品 %d 个（%d 行） |" % (
        len(rows), len(mat_groups), len(mat_rows), len(st_groups), len(prod_rows), len(prod_groups), len(prod_rows)))
    out.append("")
    out.append("---")
    out.append("")
    out.append("## 一、材料（%d 个，category=原材料，共 %d 行）" % (len(mat_groups), len(mat_rows)))
    out.append("")
    out.append("出现在页面左侧「涨价材料 → 大类」一行，点一下就把它自己及下游商品标成涨价。")
    out.append("")
    for g in mat_groups:
        rs = members_mat(g)
        fams = collections.OrderedDict()
        for r in rs:
            fams.setdefault(family_of(r["name"]), []).append(r)
        out.append("### %s（%d 行 / %d 族）" % (g, len(rs), len(fams)))
        out.append("")
        out.append("| 族 | 成员（星级 · CSV 行号） |")
        out.append("| --- | --- |")
        for fname, its in fams.items():
            its = sorted(its, key=lambda z: int(z["tier"] or 0))
            mem = "、".join("%s %s (L%d)" % (x["name"], tier_label(x["tier"]), x["_line"]) for x in its)
            out.append("| %s | %s |" % (fname, mem))
        out.append("")
    out.append("---")
    out.append("")
    out.append("## 二、工位（%d 个，按 station 列，共 %d 行）" % (len(st_groups), len(prod_rows)))
    out.append("")
    out.append("决定页面顶部「制造源」筛选和表格里的小字标签；顺序由 assets/app.js 的 SRC_ORDER 固定。")
    out.append("")
    for s in st_groups:
        rs = members_st(s)
        cats = collections.Counter(r["category"] for r in rs)
        out.append("### %s（%d 行）— %s" % (
            s, len(rs), " / ".join("%s %d" % (k, v) for k, v in cats.items())))
        out.append("")
        for r in rs:
            tags = [r["group"]]
            if r.get("kind"):
                tags.append(r["kind"])
            if int(r["tier"] or 0) == 0:
                tags.append("☆")
            out.append("- %s（%s · L%d）— %s" % (
                r["name"], r["category"], r["_line"], " ".join(tags)))
        out.append("")
    out.append("---")
    out.append("")
    out.append("## 三、产品（%d 个，成品/半成品按 group 归类）" % len(prod_groups))
    out.append("")
    for g in prod_groups:
        rs = members_prod(g)
        stations = sorted({r["station"] for r in rs if r["station"]})
        out.append("### %s（%d 行）— 工位：%s" % (g, len(rs), " / ".join(stations) or "—"))
        out.append("")
        for r in rs:
            out.append("- %s（%s · %s · L%d）" % (r["name"], r["category"], r["station"] or "—", r["_line"]))
        out.append("")
    out.append("---")
    out.append("")
    out.append("## 四、复核时值得重点看的几处")
    out.append("")
    out.append("1. **黄金作物**（耀目的丰盈玉米 L64、耀目的金麦 L65）：不参与任何配方，只能出售；「耀目的」不在 tier_prefixes 里，")
    out.append("   所以页面侧栏会把它俩当独立族列出。")
    out.append("2. **盐**（L139）：工位磨坊、类别料理半成品，原料是石材「尘石」。盐是涨价传导终点"
               "（见 assets/engine.js 的 RISE_STOP_ITEMS）：自身随尘石涨，但不把石材的涨价带进烹饪料理——"
               "游戏公告的「石」指石材加工品，不指盐。")
    out.append("3. **软绒围巾**（L140）：工位手工、产品 group 工艺品（原料属材料「奇波素材」，产品侧不再单列这个组）。")
    out.append("4. **硬木板 / 软木板**（L150、L70）：工位手工，类别并入「工艺品」（原「木材」，该组已不存在）。")
    out.append("5. **完整的兽皮 / 破损的兽皮**（L28、L57）：材料「皮」，只供制革。")
    out.append("6. **精鞣皮革**（L61）：原「精皮革」，按官方名改名，旧名进了别名列；原材料侧的「优质皮革」库里没有。")
    out.append("7. **奇波素材 13 族无下游配方**：兽灵之角、凝形晶核、幽光鳞片、星质原液、移形软壳、空脉叶片、")
    out.append("   苔覆土壤、遗落旧蜕、锋锐利喙、顺滑凝脂、鳞光薄膜、恒定核心、磨损部件。留在组里不会算错，只是侧栏计数显示「·」。")
    out.append("")
    (ROOT / "GROUPS.md").write_text(chr(10).join(out), encoding="utf-8")

    print("[OK] GROUPS.md + groups-review.csv 已生成")
    print("材料 %d 个 / %d 行；工位 %d 个 / %d 行；产品 %d 个 / %d 行；物品共 %d 行" % (
        len(mat_groups), len(mat_rows), len(st_groups), len(prod_rows), len(prod_groups), len(prod_rows), len(rows)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
