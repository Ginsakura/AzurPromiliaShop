# 集市利润台 · Azur Promilia

把游戏截图里的**售价**和**配方材料**变成一张会算账的表：售价 ÷ 成本 的利润比排序，点选今天涨价的材料，立刻看到哪些商品吃到 +35%、需要哪些原料。

数据是文件驱动的（CSV → SQLite / JS），页面本身零依赖、可离线打开。

---

## 快速开始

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
  config.json      涨价倍率、默认涨价材料、今日/明日行情预设、标题
  avatars/         [生成] 物品贴图 96×96，页面上的小头像就是它
  shop-data.js     [生成] 页面直接加载的数据快照
  shop-data.json   [生成] 同上的 JSON
build.py           CSV → 校验 → shop.db + shop-data.js
shop.db            [生成] SQLite：items / recipes / meta + v_recipe 视图
serve.py           本地服务 + /api/data、/api/items、/api/recipes、/api/sql
index.html         看板（搜索 / 筛选 / 排序 / 详情抽屉 / 涨价材料点选）
assets/            engine.js（计算引擎）· app.js（交互）· style.css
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


- **左侧**：调倍率（默认 +35%）、切「全部加成 / 仅涨价链」、开关「成本按涨后价」「食材最低星级」；点材料芯片 = 选今天涨价的材料；「今日行情 / 明日预告」一键套用 `config.json` 里的预设。
- **中间**：按利润比排名的商品表，每行带物品贴图，直接列出**所需原料**（涨价的材料标 ↑ 橙色），点原料芯片可反查它被谁用到。
- **筛选**：搜索框下面是「制造源」（烹饪 / 手工 / 磨坊 / 纺织 / 制革 / 熔炉 / 其他，默认全选）和「星级」（全部 / ☆ / ★～★★★★★，默认全选）。点一个工位 = 只看它，再点一下取消，可多选；两行芯片的数字都只排除自己这一维，所以六档相加 = 「全部」= 表格行数。星级对**所有工位**生效（磨坊的 4★/5★ 也照样跟着筛），**☆ = 没有星级**（手工／纺织／制革／熔炉制品、盐、部分特调菜），选 ★～★★★★★ 任一时不显示。这两行只影响显示，不改任何计算结果，选择记在浏览器本地。
- **抽屉**：售价 / 成本 / 利润比 / 毛利 + 配方明细（单价、占比）+ **星级推算**（1★ 实测价 × 该族倍率 → 2~5★ 推算售价）+ 升星规则提示 + 摊到原材料 + 备注来源。
- **底部**：待补数据清单（缺配方 15 条、缺价格 3 条），点一下就打开详情。

---

## 数据怎么录

### items.csv

| 列 | 说明 |
| --- | --- |
| `name` | 物品全名，**唯一**，配方里用它引用 |
| `category` | `原材料` / `半成品` / `成品` |
| `tier` | 星级档位 1/2/3（普通/优质/卓越），没有就填 0 |
| `group` | 材料分组，用于「涨价材料」的芯片（如 `木`、`脆心红萝`、`派派`、`料理`） |
| `price` | 截图里读到的价格 |
| `price_basis` | `原价` / `涨后`（带 35% 徽标）/ `未知` |
| `confidence` | `高` / `中` / `低`，低置信会在页面标「待确认」 |
| `source` | 来源标注（哪张图），方便回溯 |
| `alias` | 别名，用 `、` 分隔，参与搜索 |
| `note` | 备注 |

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

现在 `data/items.csv` 里 147 条全部是**原价**（`price_basis=原价`），涨后价只在计算时按倍率临时生成。

## 星级与分类

- **星级倍率**（`data/star_rates.json`）：1★×1.0、2★×1.25、3★×1.5、4★×2.0、5★×2.5
  （1–3★ 来自商店页，4–5★ 来自两个成品的 5 档样本）。同族只有某档有标价时，
  其余档按倍率推导，引擎里做的。
- **同族共用配方**：`优质友爱团子` 没有自己的截图，但配方与 `普通友爱团子` 相同，
  引擎会自动继承（`recipeFor()`）。
- **分类按角色定**（`tools/normalize_items.py`）：既当产物又当材料 → 半成品；
  只当产物 → 成品；只当材料 → 原材料；两者都不是且价格 ≤2 → 原材料。
- **工位分组**：产物按截图所在目录打上 `烹饪 / 纺织 / 制革 / 手工 / 磨坊 / 熔炉`。
- **星级筛选是全局的**：用商品自己的 `tier` 过滤，不分工位；`tier=0` 归到 ☆「无星级」独立一档，六档（☆ + ★～★★★★★）计数相加等于表格行数。注意引擎里 `tier=0` 仍按 1★ 兜底推价 —— 那是算钱口径，和「库里有没有标星级」这个筛选口径是两回事。

## 页面上的计算口径

- **基础价**：`原价` 直接取；`涨后` 则反算 `标价 ÷ (1 + 倍率)`。
- **成本**：成品成本 = Σ(材料数量 × 材料单价)。材料是半成品且有配方 → 递归按配方算；没有配方 → 用它的市场价。
- **售价加成**：两种模式
  - `全部商品 +35%`：所有成品都按涨价价卖出（你默认的口径，行情只影响成本）；
  - `仅涨价链 +35%`：只有配方里直接/间接用到「所选涨价材料」的商品才加成。
- **涨价材料点选**：选中的分组，其材料自身价格 ×(1+倍率)，并且该分组的所有下游商品进入涨价链（对应游戏里「下列材料及其制作的半成品、成品售价都会提升」）。
- **食材星级**：普通/优质/卓越视为可互换，默认取**有价的最低星**；产物售价仍按各自档位记录。
- **利润比** = 售价 ÷ 成本；毛利 = 售价 − 成本；毛利率 = 毛利 ÷ 售价。成本算不全的商品显示 `—`，不参与排名。

所有口径都记在 `localStorage`，下次打开还是上次选择；点右上角「恢复今日行情」一键回到默认。

---

## 目前的数据状态（种子数据）

来自 5 张截图 + 1 张行情规则图（都放在 `screenshots/`，文件名与 `items.csv` 的 `source` 列一一对应）：

| 文件 | `source` | 内容 |
| --- | --- | --- |
| `bag_food_a.png` | `bag_food_a` | 食物背包：派派、脆心红萝、派派粉、新月薯泥、红茄酱…（带 35% 徽标） |
| `bag_food_b.png` | `bag_food_b` | 食物背包：10 道成品料理售价 |
| `bag_mat.png` | `bag_mat` | 材料背包：软木/木板/木炭、尘石砖、各色锭、兽皮 |
| `rec_corn.png` | `rec_corn` | 配方：普通玉米煎饼（金麦 ×6 + 玉米 ×6） |
| `rec_wood.png` | `rec_wood` | 配方：苗鸡木雕（木板 ×5） |
| `market_rule.png` | — | 集市行情：今日 脆心红萝 / 派派 / 木；明日 新月薯 / 糖心包菜 / 皮 |

- 物品 34 条，配方仅 3 条，所以现在**只有「苗鸡木雕 / 普通玉米煎饼」两条能进排名**；
- 15 个成品/半成品缺配方，3 条缺价格（金麦、玉米、风铜矿），页面侧栏「数据状态」和「待补数据」里都列着；
- 背包里带 35% 徽标的条目已按 `涨后` 标记（脆心红萝、派派、派派粉、软木板、木炭、软木），原价待补。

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






