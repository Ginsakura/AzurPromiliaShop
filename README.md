# 集市利润台 · Azur Promilia

把游戏截图里的**售价**和**配方材料**变成一张会算账的表：售价 ÷ 成本 的利润比排序，点选今天涨价的材料，立刻看到哪些商品吃到 +35%、需要哪些原料。

数据是文件驱动的（CSV → SQLite / JS），页面本身零依赖、可离线打开。

本项目最优适配为国服(本人以黄鸡官服为基础, taptap和wegame理论上一样, b服不确定)

若发现每日推荐与游戏内不一致(或者您游玩的是其他服), 可手动在左下区域勾选您当日涨价商品来进行涨价和出售建议预览

---

## 快速开始

本项目已使用 GitHub Pages 分发,

访问此页面即可立即开始使用 [https://shop.azurpromilia.gakutada.cn/](https://shop.azurpromilia.gakutada.cn/)

以下为本地部署方式: 

```bat
:: 方式一：双击 start.bat（自动 build + 起本地服务 + 开浏览器）
:: 方式二：手动
python build.py        :: CSV 校验 → shop.db / data/shop-data.js
python serve.py        :: http://127.0.0.1:8765/
:: 方式三：直接双击 index.html（读内嵌快照，无需服务）
```

改了 CSV 之后重跑 `python build.py` 即可；用 `start.bat` 起的服务不用重启，刷新页面就是新数据（页面走 `/api/data` 读 shop.db）。

---

## 目录

```
data/
  items.csv        物品库：原材料 / 半成品 / 成品，各自价格与星级
  recipes.csv      配方库：产物 ← 材料 × 数量（连接两类物品）
  config.json      涨价倍率、默认涨价材料、标题
  avatars/         [生成] 物品贴图 96×96，页面上的小头像就是它
  shop-data.js     [生成] 页面直接加载的数据快照
  shop-data.json   [生成] 同上的 JSON
build.py           CSV → 校验 → shop.db + shop-data.js
GROUPS.md          组与成员清单（自动生成，人工复核用）：python tools/gen_groups.py
groups-review.csv  同上，Excel/WPS 可直接打开筛选
shop.db            [生成] SQLite：items / recipes / meta + v_recipe 视图
serve.py           本地服务 + /api/data、/api/items、/api/recipes、/api/sql
index.html         看板（搜索 / 筛选 / 排序 / 详情抽屉 / 涨价材料点选）
assets/            engine.js（计算引擎）· app.js（交互）· style.css
tools/build_star_rates.py  从 items.csv 反算星级倍率 -> data/star_rates.json
tools/test_engine.js  引擎自测：node tools/test_engine.js
tools/shot.js         浏览器自检（CDP 截图 + 控制台报错）：node tools/shot.js
tools/probe.js        在页面里跑一段 JS 并截图：node tools/probe.js "document.title"
tools/make_avatars.py 物品贴图整理：data/icons + data/templates -> data/avatars
tools/harvest_from_recipe.py  从配方屏抠产物大图 -> data/icons/recipe
screenshots/      原始游戏截图（已清理，见下方「截图已清理」说明）
```

## 截图解析工具

> **截图已清理（2026-11-29）**：`screenshots/tempdir*` 四套原图删掉了，因为
> 它们派生出来的东西全都已经落成独立文件（`data/icons/`、`data/templates/`、`data/avatars/`、
> `items.csv`/`recipes.csv`/`star_prices.csv`），而且现在有「对话内采集」这条流水线，
> 需要时重拍几张比翻旧图还快。`screenshots/` 现在只留两张行情规则图。
>
> 副作用：重新跑 `cluster_icons.py` / `parse_recipes.py` / `build_icons.py` 这类
> **从原图重抽**的工具时，得先补截图（用 `tools\collect.py` 或 `tools\watch.py` 现拍）。

把截图丢进 `screenshots/`（可以带子文件夹），三步走：

```bat
:: 1) 解析：背包卡片 -> 名称/数量/价格/35%徽标
.venv\Scripts\python.exe tools\shot_parse.py screenshots\tempdir --csv tools\out\draft.csv
:: 2) 入库：按 ×1.35 关系把涨后价折回原价，只报告冲突不擅自覆盖
.venv\Scripts\python.exe tools\merge_items.py tools\out\draft.csv            # 先看报告
.venv\Scripts\python.exe tools\merge_items.py tools\out\draft.csv --apply    # 真写（自动备份）
:: 3) 重建
python build.py
```

- **能自动拿到的**：物品名、数量、价格、`↑XX%` 徽标、配方屏的产物名 / 售价 / 每条材料「拥有/需求」
- **切卡片**：以右上角「数量N」为锚点，行距自适应（同一张图缩到 60% 或放到 130% 都能 10/10 切对）
- **价格兜底**：整图 OCR 漏掉个位数价格时，单独裁价格区放大 3 倍再认
- **徽标**：绿章 + 白字 + 模板匹配三条件；读到百分比才算「有」，读不出记 `?` 交人工，绝不猜
- **取整规律**：游戏显示价 = `ceil(原价 × 倍率)`，所以反算用 `floor(标价 ÷ 倍率)`；引擎已按此实现
- **实测**：19 张裁切截图 → 123 条观测 → 93 个新物品入库，12 条把「涨后价」修正成原价，0 冲突

环境：`.venv`（`requirements-tools.txt`，RapidOCR + OpenCV）。辅助脚本：`tools/ocr_probe.py`（纯 OCR 看文本）、`tools/icon_probe.py`（多尺度模板匹配）、`tools/make_badge_template.py`（重做徽标模板）。

## 配方识别（模板库）

材料图标是固定贴图，配方屏之间背景一致，所以**同屏模板匹配**是可靠路线：

`at
.venv\Scripts\python.exe tools\cluster_icons.py screenshots\tempdir-link   :: 聚类出模板
:: 人工把 data/templates/materials/<编号>_<名称>.png 改成真名（一次即可）
.venv\Scripts\python.exe tools\sync_labels.py                               :: 以文件名为准同步 CSV
.venv\Scripts\python.exe tools\parse_recipes.py screenshots\tempdir-link --csv tools\out\recipes_all.csv
.venv\Scripts\python.exe tools\finalize_recipes.py tools\out\recipes_all.csv --apply
.venv\Scripts\python.exe tools\add_products.py tools\out\recipes_all.csv --apply   :: 补物品库里没有的产物
python build.py
`

实测：71 张配方屏 / 149 条材料，**全部 149 条被模板认出**（阈值 0.80、与次选差距 0.06）。

注意：一张配方屏最多 4 条材料，而且是**斜向铺开**的（可能排到画面右侧），所以取计数标签时
只按「售价行下方」过滤、不限制左右；中间还踩过坑——按 x < 50% 过滤会漏掉右边 1~2 条。
用旧的「拥有数量反查」做交叉验证只有 27% 一致——反过来证明数量会过期、贴图才可靠。

已接的坑和未做的见 TODO.md（星级价格、index 箭头、缺价材料等）。

## 物品贴图（头像）

页面表格和详情抽屉左上角的小方图就是这里来的，`build.py` 只负责把路径挂到物品上：

```bat
.venv\Scripts\python.exe tools\harvest_from_recipe.py   :: 配方屏白卡抠产物大图 -> data/icons/recipe
.venv\Scripts\python.exe tools\make_avatars.py          :: 整理成 96×96 -> data/avatars
python build.py                                          :: 挂 icon 字段 + 写进 shop.db
```

三个来源，优先级从高到低：

| 来源 | 覆盖 | 说明 |
| --- | --- | --- |
| `data/icons/recipe/` | 70 个成品 | 配方屏右侧白卡上的产物大图，最清楚，也不带行情角标 |
| `data/icons/` | 78 个材料 | 背包卡片切出来的，切的时候把「↑35%」角标一起框进去了，`make_avatars.py` 会按颜色找出来裁掉 |
| `data/templates/materials/` | 17 个材料 | 配方屏材料格，补背包没拍到的 |

148 条里 147 条有图（只差 `移形软壳`，哪张截图里都没出过镜）。找不到图就退回原来的两字简称，
`<img>` 加载失败也会自动退回（`.fb` 垫在图下面）。

角标识别不是万能的：只认「青绿、低饱和、面积 400~2600、外接框接近正方形、右边顶到图边」的团块，
实测 165 张里 10 张被裁。剩下的偶发残留（角标压在金色麦穗那种同色物体上）肉眼在 34px 下看不出。
换个角度看，这也是为什么优先用配方屏的图——那边根本没有角标这回事。

## 对话内采集（live）

不是常驻脚本，而是「你在主屏翻界面、我在对话里截屏解析」的手动协作流程。
本机是双屏（主屏 1920×1080 放游戏、副屏 1080×1920 放终端），`ImageGrab` 只抓主屏，
所以**随时能截、不会把聊天窗口拍进去**，也不用你切焦点。

```bat
:: 截当前屏 -> 认版面 -> 解析 -> 报告（不写库）
.venv\Scripts\python.exe tools\collect.py
:: 识别完直接写 items.csv（自动备份）
.venv\Scripts\python.exe tools\collect.py --apply
:: 一批图一起解析
.venv\Scripts\python.exe tools\collect.py --batch screenshots/live
```

要连着翻很多屏时，先开观察器（画面变了才存一帧，1 秒一次），翻完再批量解析：

```bat
.venv\Scripts\python.exe tools\watch.py --interval 1.0 --max 60
```

| 工具 | 干什么 |
| --- | --- |
| `tools/collect.py` | 截屏/批量 → 认版面（背包 / 配方 / 工作室 / 行情）→ 解析 → 报告 |
| `tools/watch.py` | 盯主屏，画面变化才落一帧，去重靠 64×36 灰度差 |
| `tools/apply_live.py` | 把**人核对过**的条目并进 CSV，字段照单全收、不猜 |
| `tools/rename_item.py` | 改名，连带配方引用、贴图文件名一起跟上 |

产物：`screenshots/live/`（原始帧）、`_collect/`（每次的报告 md）。

**入库前一定过一遍人眼**：脚本能告诉你它读到了什么（标注图 + 报告），
但「这个数字是原价还是涨后价」「这块木头到底是硬木还是硬木板」还得人判。
实践中一次 50 帧的商店扫描，程序报 13 条「价格冲突」，全是 35% 徽标漏检导致的 ×1.35 ——
用比值一验就清楚了，不用改数据。

## 页面里能干什么


- **左侧**：调倍率（默认 +35%）、切「全部加成 / 仅涨价链」、三个开关「成本按涨后价」「食材最低星级」「星级商品按同星级取料」；点材料芯片 = 手动调整涨价材料；「今日行情 / 明日预告」从远端拉取对应日期（按钮第二行显示 `YYYY-MM-DD`，拉不到显示「无数据」；明日为预览，顶部会提示「正在预览明日行情」），手动调整后当天以你的选择为准。
- **中间**：按利润比排名的商品表，每行带物品贴图，直接列出**所需原料**（涨价的材料标 ↑ 橙色），点原料芯片可反查它被谁用到。
- **标签页**：默认「涨价链」；可切「全部 / 成品 / 半成品」。只影响表格显示，不改任何计算。
- **筛选**：搜索框下面是「制造源」（烹饪 / 手工 / 磨坊 / 纺织 / 制革 / 熔炉 / 其他，默认全选）和「星级」（全部 / ☆ / ★～★★★★★，默认全选）。点一个工位 = 只看它，再点一下取消，可多选；两行芯片的数字都只排除自己这一维，所以六档相加 = 「全部」= 表格行数。星级对**所有工位**生效（磨坊的 4★/5★ 也照样跟着筛），**☆ = 没有星级**（手工／纺织／制革／熔炉制品、盐、部分特调菜），选 ★～★★★★★ 任一时不显示。这两行只影响显示，不改任何计算结果，选择只在本次打开有效。
- **抽屉**：售价 / 成本 / 利润比 / 毛利 + 配方明细（单价、占比）+ **星级推算**（同族 1★ 实测原价 × 该族倍率 → 2~5★ 推算售价；本族没有 1★ 档时用自身价 ÷ 自身档位倍率反推）+ 升星规则提示 + 摊到原材料 + 备注来源。
- **底部**：待补数据清单（缺配方 30 条、缺价格 0 条），点一下就打开详情。这 30 条全部是「优质/卓越/完美/臻品」星级变体，配方按同族继承（`recipeFor()`），不影响核算。

---

## 数据怎么录

### items.csv

| 列 | 说明 |
| --- | --- |
| `name` | 物品全名，**唯一**，配方里用它引用 |
| `category` | `原材料` / `半成品` / `成品` |
| `tier` | 星级档位 1–5（普通/优质/卓越/完美/臻品，前缀见 `config.json` 的 `tier_prefixes`），没有星级就填 0。另有两个「耀目的××」是活动限定变体，也按 0 记 |
| `group` | 物品所属的**类别**。原材料填材料：`作物` / `制造作物` / `黄金作物` / `肉蛋奶` / `花卉` / `食材` / `矿物` / `石材` / `奇波素材` / `木材` / `皮`；成品半成品填产品：`料理` / `料理半成品` / `工艺品` / `矿石制品` / `织物和皮革` |
| `station` | **工位**，只有成品/半成品填：`烹饪` / `手工` / `磨坊` / `纺织` / `制革` / `熔炉`，原材料留空。页面「制造源」筛选读的就是这一列 |
| `kind` | 次级标签，目前只有磨坊产出的 `料理半成品`（红茄酱、派派粉、玉米粉、狼椒粉、新月薯泥、金麦面粉、盐） |
| `price` | 截图里读到的价格 |
| `price_basis` | `原价` / `涨后`（带 35% 徽标）/ `未知` |
| `confidence` | `高` / `中` / `低`，低置信会在页面标「待确认」 |
| `source` | 来源标注（哪张图），方便回溯 |
| `alias` | 别名，用 `、` 分隔，参与搜索 |
| `note` | 备注 |

> 涨价终点（自身涨、但不向下游传导）不放在 CSV 里，而是写在 `assets/engine.js` 顶部的 `RISE_STOP_ITEMS`，目前只有 `木炭`：木材涨价时木炭自己从 1 涨到 2，但它合成的四种矿物锭不涨。之所以不进 CSV，是因为 `tools/apply_live.py` 按固定列清单重写 `items.csv`，新增列会被静默抹掉。

> 标了 `涨后` 的条目，页面会按 `原价 = 标价 / (1 + 倍率)` 反算。等你补到真正的原价，把 `price` 换成原价、`price_basis` 改成 `原价` 即可（这一步做完，倍率怎么调都不会漂）。

### recipes.csv

| 列 | 说明 |
| --- | --- |
| `product` | 产物名（必须先在 items.csv 里存在） |
| `ingredient` | 材料名 |
| `qty` | 单次制作消耗数量 |
| `confidence` / `note` | 同上，图标认不准的时候写清楚 |

一个产物多行 = 多材料；半成品本身也可以有配方，成本会**逐层递归**算下去。

```bash
python build.py --check   # 只校验：重名、引用了不存在的材料、数量非法、配方成环
```

---

## 涨价箭头（index）

每个工位的 index*.png 是产物清单，卡片右上角的**亮绿色箭头 = 当前涨价**。
`tools/parse_index.py` 会自动识别（按列/行网格逐格 OCR 名字 + 统计绿像素），
命中的产物若价格来自制作界面，就按 `floor(价/1.35)` 折回原价。

实测 8 个 index 页：cooking-blue 7 个、green 5 个、purple 2 个、worktable 1 个，其余 0；
折回 4 条（丰获恩典 900→666、谷仓满溢 405→300、优质大块头炭烤肉 94→69、优质蜜汁新月薯 127→94）。

现在 `data/items.csv` 里 186 条全部是**原价**（`price_basis=原价`），涨后价只在计算时按倍率临时生成。

## 星级与分类

- **星级倍率**（`data/star_rates.json`）：通用阶梯 1★×1.0、2★×1.25、3★×1.5、4★×2.0、5★×2.5，
  另有 `override` 按族覆盖 —— `items.csv` 里能算出至少两档标价的 **57 个族**全部按「该档价 ÷ 同族 1★ 价」实测反算
  （金麦 1/1.5/2/2.5/3.0、大块头炭烤肉 1/1.15/1.3/1.62/1.92、璐璐卡营养餐 1/1.11/1.30/1.61/1.89…），
  没实测到的档回落到通用阶梯（例：水灵瓜只有 2★/5★ 有价，3★/4★ 仍用通用值）。
  同族只有某档有标价时，其余档按这套倍率推导（引擎 `priceSibling()`）。
- **倍率表怎么来的**：`python tools/build_star_rates.py` 只看报告，`--apply` 写回，
  然后 `python build.py` 生成 `shop-data.json` / `shop-data.js`。
  `star_rates.json` 里的 `measured` 存着反算用的实测原价，和 `override` 一一对应，方便核对。
- **同族共用配方**：`优质友爱团子` 没有自己的截图，但配方与 `普通友爱团子` 相同，
  引擎会自动继承（`recipeFor()`）。
- **分类按角色定**：既当产物又当材料 → 半成品；只当产物 → 成品；只当材料 → 原材料。
  1★ 档在商店里买的加工品（锭、砖、皮革、木板）也是**半成品**——它们既有配方又能买到。
  `tools/normalize_items.py` 里的分组逻辑已过时，**不要直接重跑**，会把手工整理的 `group` 冲掉。
- **类别（group）和工位（station）是两列**：`group` 说它是什么（作物 / 矿物 / 料理 / 工艺品…），
  `station` 说它在哪个台子做（烹饪 / 手工 / 磨坊 / 纺织 / 制革 / 熔炉）。早期版本把工位塞在 `group` 里，
  导致「石」「风铜」这种碎组和「矿物」并存，现在已拆开。
  材料 11 个：作物 / 制造作物 / 黄金作物 / 肉蛋奶 / 花卉 / 食材 / 矿物 / 石材 / 奇波素材 / 木材 / 皮；
  产品 5 个：料理 / 料理半成品 / 工艺品 / 矿石制品 / 织物和皮革。
  奇波素材只收手工用料（肉质类归 `肉蛋奶`，月麻 / 云棉归 `制造作物`、布匹与皮革归 `织物和皮革`）。
  每个组当前有哪些成员，见 [GROUPS.md](GROUPS.md)（由 `python tools/gen_groups.py` 从 CSV 生成，含每行的 CSV 行号）。
- **kind = 料理半成品**：磨坊产出的中间料单独标一档，页面上在星级/工位后面显示，也能直接搜到。
- **星级筛选是全局的**：用商品自己的 `tier` 过滤，不分工位；`tier=0` 归到 ☆「无星级」独立一档，六档（☆ + ★～★★★★★）计数相加等于表格行数。注意引擎里 `tier=0` 仍按 1★ 兜底推价 —— 那是算钱口径，和「库里有没有标星级」这个筛选口径是两回事。

## 页面上的计算口径

- **基础价**：`原价` 直接取；`涨后` 则反算 `标价 ÷ (1 + 倍率)`。
- **成本**：成品成本 = Σ(材料数量 × 材料单价)。材料是半成品且有配方 → 递归按配方算；没有配方 → 用它的市场价。
- **售价加成**：两种模式
  - `全部商品 +35%`：所有成品都按涨价价卖出（你默认的口径，行情只影响成本）；
  - `仅涨价链 +35%`：只有配方里直接/间接用到「所选涨价材料」的商品才加成。
- **涨价材料点选**：选中的分组，其材料自身价格 ×(1+倍率)，并且该分组的所有下游商品进入涨价链（对应游戏里「下列材料及其制作的半成品、成品售价都会提升」）。
- **食材星级**：普通/优质/卓越视为可互换，默认取**有价的最低星**；产物售价仍按各自档位记录。
- **同星级取料**（默认开）：N★ 商品按 N★ 原料计价，原料没有该档时回落到「不高于 N 的最高档」。
  4★/5★ 的磨坊品因此成本接近翻倍（例：臻品金麦面粉 6 → 12），排名会明显重排；
  关掉这个开关就回到「全部按最低星」的老口径。它与「食材最低星级」联动——后者关掉时本项自动失效。
- **利润比** = 售价 ÷ 成本；毛利 = 售价 − 成本；毛利率 = 毛利 ÷ 售价。成本算不全的商品显示 `—`，不参与排名。

所有口径只在本次打开有效，刷新后恢复默认；点右上角「恢复今日行情」一键回到默认。

---

## 每日涨价行情（远端）

「今天哪些材料涨价」不是写死在页面里的，而是从一条 DNS TXT 记录读的：

```
shop-daily-rise.azurpromilia.gakutada.cn
```

记录值是 **base64（UTF-8 JSON）**，键是 UTC+8 的 `YYYYMMDD`，只放**今天和明天**两天：

```json
{"20261201":["金麦","金沙南瓜","矿物"],"20261202":["丰盈玉米","水灵瓜","石材"]}
```

前端通过 DoH（DNS over HTTPS）读，端点顺序 `dns.alidns.com` → `cloudflare-dns.com` → `dns.google`，
第一个成功就用；非阿里云端点会带 `accept: application/dns-json` 头。为什么走 DNS 而不是 CDN 上的 JSON：
实测同一条记录，阿里云 DoH 17ms，jsDelivr 169ms，raw.githubusercontent 101ms，而且阿里云在境内不会被墙。

### 每两天更新一次

有效期只有两天，所以**隔一天就必须更新**，否则第二天开始页面会进入「行情缺失」状态。

```bash
# 1) 看看要写的值（不会产生任何副作用）
.venv/Scripts/python tools/rise_publish.py --dry-run \
    --today 金麦,金沙南瓜,矿物 \
    --tomorrow 丰盈玉米,水灵瓜,石材

# 2) 正式跑一次：先把载荷留档到 tools/out/rise-YYYYMMDD-HHMMSS.txt，再打印记录值
.venv/Scripts/python tools/rise_publish.py \
    --today 金麦,金沙南瓜,矿物 \
    --tomorrow 丰盈玉米,水灵瓜,石材

# 3) 复制打印出来的值，粘贴到阿里云 DNS 控制台该 TXT 记录的「记录值」，保存
```

- `--date YYYYMMDD` 可覆盖当天（补录/改历史用），默认取 UTC+8 当天；次日键自动 +1 天。
- `--from-file <path>` 按行读入名字，给以后 OCR 自动喂数据预留，现在用不上。
- 名字必须在合法集合里（67 个材料家族名 + 11 个类别名，共 78 个），拼错直接拒绝并给近似候选，
  例如输入「矿石」会提示「矿物」。
- 单条 TXT 记录上限 512 字符：两天三材料约 140 字符，七天约 488，**八天就超了**，
  脚本会在写之前拒绝，不会把超长值发出去。
- 留档文件在 `tools/out/`（已被 `.gitignore` 忽略），保存了 base64 值和解码后的明文。
  记录被覆盖后这是唯一的回滚依据。

**当前仍是人工粘贴**：脚本只负责校验、编码、留档，不调用阿里云 API 写记录。
自动化写入（OpenAPI）留作后续，需要 AccessKey 和一条常驻任务，这一版没做。

### TTL 与生效延迟

记录的 TTL 设 **600 秒（10 分钟）**。改完值要等 TTL 过期，各地递归缓存才会更新，
所以**改完最多 10 分钟内页面才切到新行情**。别改完立刻刷页面就以为没生效。

### 行情缺失 / 拉取失败分别是什么表现

| 情况 | 判定 | 页面表现 |
| --- | --- | --- |
| 记录里没有今天的键 | 行情缺失（`remote-empty`） | 页面**顶部**红色横幅「暂时无法获取涨价信息」，涨价材料全部清空，所有利润比按「今天没有材料涨价」计算 |
| 三个 DoH 端点都连不上 | 拉取失败 | 顶部横幅换成「行情服务暂时连不上」，**保留**本地上一次的选择并标注可能已过期 |
| 正常读到今天的键 | 命中（`remote`） | 无横幅，按记录里的材料算 |

两种状态故意分开：缺口是「作者今天还没更新」，连不上是「你这边的网络」，用户该做的事不一样。

缺口时清空只影响当前页面；刷新后会重新从 DNS 拉取，不会沿用旧涨价。

### 手动选择与重新拉取

- 手动点选任何材料后，进入 `manual` 状态，**当天不会被远端覆盖**；跨天自动失效并回到远端行情。
- 在 `manual` 或「明日预告」预览状态下，涨价材料面板底部会多出红色「重新拉取行情」按钮，点它回到远端今日行情。
- 右上角「恢复今日行情」也会清掉手动标记并重新拉取。
- `file://` 双击打开时**完全不发网络请求**，只用 `data/shop-data.js` 里的内嵌快照，
  涨行情按内存里的当前状态走，刷新即重新判定。要验证远端逻辑必须用本地服务器：

```bash
.venv/Scripts/python serve.py --port 8000
```

本地服务器除了提供静态文件，`/api/data` 还会把 `config.rise` 一并返回，前端就是读它拿到端点列表和记录名的。

---

## 缓存策略

- 本机 `serve.py`：`.html` / `.js` / `.json` / `.css` 返回 `Cache-Control: no-store`，改完文件刷新即取到最新版本；图片（`.png` / `.jpg` / `.jpeg` / `.webp` / `.gif` / `.svg` / `.ico`）返回 `public, max-age=604800`，交给浏览器缓存 7 天。
- 页面不使用 Web Storage：状态只在内存里，刷新后恢复默认。唯一的“持久化”是浏览器对图片的 HTTP 缓存。
- GitHub Pages 不支持自定义响应头，线上仍是 Pages 的默认缓存；要在线上也强制“页面/脚本不缓存、图片缓存”，需要加 Service Worker 或换到支持 `_headers` 的托管（Cloudflare Pages / Netlify）。当前只保证本机 `serve.py` 的策略。
- `file://` 双击打开没有 HTTP 缓存，状态同样只在本次打开有效。

---

## 目前的数据状态

数据最早来自 5 张背包/配方截图 + 行情规则图，后来用 `tools/` 的商店扫描脚本补到 71 张，`items.csv` 的 `source` 列一一记录：

| `source` | 内容 |
| --- | --- |
| `bag_food_a` / `bag_food_b` / `bag_mat` | 三张背包图：食物、料理售价、材料与加工品 |
| `rec_corn` / `rec_wood` | 早期两条配方截图 |
| `rec_screen` | 配方界面截图（含价格） |
| `live` / `tempdir` | 71 张商店扫描（`screenshots/live/` 与临时裁切），数量最多的来源 |
| `user` | 用户直接提供的原价（盐） |

> 旧版的 `screenshots/*.png` 只留了行情规则图（`market_rule_1128.png` / `market_rule_1129.png`），其余已被 `screenshots/live/` 取代。

- 现在已经扩到 **186 条物品 / 153 条配方项**：半成品 41、成品 64、原材料 81，缺价格 0、缺配方 30、有贴图 186；
- 缺的 30 条配方全部是「优质/卓越/完美/臻品」星级变体，引擎按同族继承（`recipeFor()`），不影响核算；
- 贴图放在 `data/avatars/`，共 199 张 PNG，186 条物品全部挂上（个别是两字简称兜底）。

补数据建议顺序：**先补材料原价 → 再补成品配方**（配方齐了利润比才有意义）。

---

## SQL 速查

```bash
python -c "import sqlite3;c=sqlite3.connect('shop.db');print(*c.execute('select * from v_recipe limit 10'),sep='\n')"
```

服务启动后也可以直接：

```
http://127.0.0.1:8765/api/sql?q=SELECT%20*%20FROM%20v_recipe
```






