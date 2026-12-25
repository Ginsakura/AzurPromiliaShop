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
index.html         看板（利润榜（默认）/ 饱食度推荐 / 搜索筛选 / 详情抽屉 / 涨价材料点选）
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

``` bat
.venv\Scripts\python.exe tools\cluster_icons.py screenshots\tempdir-link   :: 聚类出模板
:: 人工把 data/templates/materials/<编号>_<名称>.png 改成真名（一次即可）
.venv\Scripts\python.exe tools\sync_labels.py                               :: 以文件名为准同步 CSV
.venv\Scripts\python.exe tools\parse_recipes.py screenshots\tempdir-link --csv tools\out\recipes_all.csv
.venv\Scripts\python.exe tools\finalize_recipes.py tools\out\recipes_all.csv --apply
.venv\Scripts\python.exe tools\add_products.py tools\out\recipes_all.csv --apply   :: 补物品库里没有的产物
python build.py
```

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
- **制作推荐**（已隐藏）：入口按钮已加 `hidden`，当前不可达（根因见下方「制作推荐（已隐藏）」）。原内容（单页双区、按 `station` 分流、一族一卡星级利润条）保留作后续修复参考。
- **饱食度推荐**：按饱食度效率排名的表格，数据源是 `items.csv` 的 `satiety` 列（只有料理 / 食材 / 药材三类可填）。列为 名称 / 星级 / 饱食度 / 成本 / 饱食度÷成本 / 售价 / 饱食度÷售价；默认按饱食度÷成本降序，点两个效率列的表头切换排序（缺失值显示 `—` 置底）。成本 / 售价随左侧倍率与成本口径实时重算；一条饱食度都没录时显示空态补录指引，不渲染空表。汇总条右侧有「高能量饮食法 +10%」开关（对应奇波餐桌能力「～能力～ 高能量饮食法」：放入奇波餐桌的食物提供饱食度 +10%，星识等级需达 20 级），默认开启；开启时生效饱食度 = CSV 原始值 ×1.1 后向上取整（用整数运算避免 30×1.1 的浮点误差，0 仍为 0），关闭时直接用原始值；表格「饱食度」单元格悬停可看原始值与换算。CSV 始终只存游戏内原始饱食度，加成只影响页面显示与效率、不写回 CSV；开关只存于本次打开的页面内存，刷新恢复默认开启。
- **标签页**：可见五枚按钮「全部 / 成品 / 半成品 / 涨价链 | 饱食度推荐」，默认落在利润榜（默认类别「涨价链」）；点任一品类按钮回到利润榜并按该类别过滤，点「饱食度推荐」切到效率榜。「制作推荐」按钮已加 `hidden`，不出现在工具条中。标签只影响显示，不改任何计算。
- **利润榜筛选**：搜索框下面是「制造源」（烹饪 / 手工 / 磨坊 / 纺织 / 制革 / 熔炉 / 其他，默认全选）和「星级」（全部 / ☆ / ★～★★★★★，默认全选）。点一个工位 = 只看它，再点一下取消，可多选；两行芯片的数字都只排除自己这一维，所以六档相加 = 「全部」= 表格行数。星级对**所有工位**生效（磨坊的 4★/5★ 也照样跟着筛），**☆ = 没有星级**（手工／纺织／制革／熔炉制品、盐、部分特调菜），选 ★～★★★★★ 任一时不显示。这两行只影响显示，不改任何计算结果，选择只在本次打开有效。制作推荐视图复用同一筛选栏，但只显示烹饪区适用的「全部 / ★～★★★★★」六项（无 ☆），只筛烹饪区（该视图已隐藏，此段为原规格，休眠中）。饱食度推荐视图隐藏搜索框、排序下拉、`.kpi-grid` 与整条筛选栏，只保留工具条与表格。
- **抽屉**：售价 / 成本 / 利润比 / 毛利 + 配方明细（单价、占比）+ **星级推算**（同族 1★ 实测原价 × 该族倍率 → 2~5★ 推算售价；本族没有 1★ 档时用自身价 ÷ 自身档位倍率反推）+ 升星规则提示 + 摊到原材料 + 备注来源。
- **底部**：待补数据清单（缺配方 30 条、缺价格 0 条），点一下就打开详情。这 30 条全部是「优质/卓越/完美/臻品」星级变体，配方按同族继承（`recipeFor()`），不影响核算。

## 制作推荐（已隐藏）

> **已隐藏（2026-12-20）**：`assets/app.js:436` 把 `viewRecommend` 的显示条件写成了 `page !== 'risen'`（应为 `page !== 'recommend'`），自 e9a8ffd9（2026-12-16）起制作推荐视图一直白屏。本次先把入口按钮加 `hidden`、默认视图回利润榜，不修根因，等方案明确后再处理。下面保留原说明作参考。

原规格（休眠中）：页面打开曾直接进入「制作推荐」：顶部仍是同一组参数（倍率、售价口径、三个开关、涨价材料），中间按工位分成两个横向区段：

| 区段 | 包含工位 | 内容 |
| --- | --- | --- |
| 烹饪区 | 烹饪、磨坊 | 料理与料理半成品 |
| 制造区 | 手工、熔炉、制革、纺织 | 工艺品、矿石制品、织物和皮革 |

- **按 `station` 分流**：不按 `category` / `group` 写死；空区自动隐藏，跨类条目可同时出现在两区；两区都非空时顶部摘要条给出各族计数并带锚点跳转。
- **一族一卡**：同一产物族的 1★～5★ 合成一张卡，卡内星级条列出各档利润比并高亮峰值；单档产物标「单档」。点某个星级格 → 打开该档全名；点卡标题或卡内其他区域 → 打开该族代表档（最高利润比那档）。
- **原料溯源**：沿真实配方递归回溯到所选涨价材料（`risenFams`），遇 `RISE_STOP_ITEMS`（木炭、盐）截断、不再向下游传导；被本区成品直接引用的中间半成品（软木板、铁锭等）不单独成卡，终端半成品（木炭）保留为虚线卡且不参与单料最优星标。因此勾「石材」时烹饪区为空，石材只落在制造区。
- **共享产物**：同时吃到两个及以上所选原料的产物每族只渲染一张卡，归入区段顶部（单大类内部则归该大类顶部），卡上写明来源徽章；悬停/聚焦共享卡会同时点亮关联材料栏，材料栏只参与共享而无单料成品时保留跳转指引。
- **同档位三态**：同一区段内按（原料族, 星级）取该档「单料成品」的最高利润比作参照，对多料产物逐原料比较——全部高于参照 = `superior`，有高有低 = `mixed`，全部不高于 = `inferior`，所有原料都无单料参照 = `regular`。卡片主判定取代表档；同族各档判定不一致时给出混档标记。徽标里同时写明比较对象与方向（优于 / 不如 / 唯一成品）。
- **星级筛选**：推荐视图复用顶部筛选行，但只保留烹饪区适用的六项「全部 / ★～★★★★★」（无 ☆，与「全部」互斥；取消最后一枚回全部），只筛烹饪区，不影响制造区；利润榜恢复「制造源 + 全部 / ☆ / ★～★★★★★」七项。两套选择（`state.recTiers` / `state.starSel`）互不影响，刷新都回默认。
- **引擎接口**：`Engine.recommend(model, { entries, tiers, compute })` 是纯函数（无 DOM、无像素坐标），返回 `{ cook, craft, summary, ... }` 纯数据；`compute` 原样透传 `rate / sellMode / costUplift / lowestTier / sameTierCost`，相同入参连续调用深相等。
- **实测锚点**（`+35%`）：20261203 红茄 + 丰盈玉米 + 矿物 → 暖洋洋炖菜 1★～5★ 全 `superior`（8.01×）；20261206 金麦 + 金沙南瓜 + 矿物 → 南瓜杰克蛋糕 `mixed`（5.64×，优于圆滚滚南瓜包、不如金麦腿扒千层）、秋日田园派 4.09× 与谷仓满溢 3.95× `inferior`；只勾矿物时轻羽冠 `mixed`（闪锡矿为唯一成品出路）。

> 当前数据快照（2026-12-11）下，多料产物的每种原料总能找到至少一个单料成品参照，所以真实行情不会触发 `regular` 分支；该分支仍由合成模型单元测试覆盖（`tools/test_engine.js`）。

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
| `satiety` | **饱食度**（第 7 列，插在 `price` 前）。只有 `group` 为 `料理` / `食材` / `药材` 的物品才允许填，值填**游戏内原始值**（非负整数）；`0` 是合法数值（白糖、蜜汁的原始值就是 0，计入已录入、效率为 0 排底），留空才是未录入（按缺失处理、页面显示 `—`）。`作物` / `花卉` / `肉蛋奶` 没有饱食度，这一列必须留空。其他分组填了值或填了非法值（负数、非整数），`build.py` 会打 warning 并按缺失处理。高能量饮食法加成只在页面计算，不写回本列 |
| `price` | 截图里读到的价格 |
| `price_basis` | `原价` / `涨后`（带 35% 徽标）/ `未知` |
| `confidence` | `高` / `中` / `低`，低置信会在页面标「待确认」 |
| `source` | 来源标注（哪张图），方便回溯 |
| `alias` | 别名，用 `、` 分隔，参与搜索 |
| `note` | 备注 |

> **补录饱食度**：直接编辑 `data/items.csv` 的 `satiety` 列（只有 `group` 为 `料理` / `食材` / `药材` 的行才需要填，填游戏内原始值）→ `python build.py` → 刷新页面。当前 401 行中已录入 233 行（料理 225 + 食材 8；药材组当前没有条目，预留给将来补录），其余可填行留空待补；`作物` / `花卉` / `肉蛋奶` 没有饱食度，58 行的 `satiety` 保持为空。白糖、蜜汁的 `0` 是有效录入，计入已录入；未录入才显示 `—`。`shop.db` 的 `items` 表与 `shop-data.js` / `shop-data.json` 都会带上 `satiety` 字段（缺失为 null）。

> 涨价终点（自身涨、但不向下游传导）不放在 CSV 里，而是写在 `assets/engine.js` 顶部的 `RISE_STOP_ITEMS`，目前有 `木炭` 与 `盐`：
>
> - **木炭**：木材涨价时木炭自己从 1 涨到 2，但它合成的四种矿物锭不涨。
> - **盐**：盐是磨坊产出的料理半成品，配方「尘石 ×3」只是取材巧合。游戏公告里的「石」指石材（尘石 / 坚岩）这类被加工成砖与摆件的材料，不指盐。若让涨价穿透盐，勾「石材」时烹饪区会凭空冒出红茄烘蛋 / 茄红肉丸 / 卷卷蛋饼 / 滋滋盐焗肉四族，把石材表现成一个横跨烹饪与制造的大类。盐自身仍随尘石涨价，只是不往下游料理传导。
>
> 它们属于计算规则而不是物品属性，所以不进 CSV。注：`tools/apply_live.py` 曾按旧的 10 列固定清单重写 `items.csv`（会静默抹掉 `station` / `kind` 等新列），现已把 `ITEM_FIELDS` 补全为 13 列（`name,category,tier,group,station,kind,satiety,price,price_basis,confidence,source,alias,note`）与表头一致；其余重写工具按读到的表头动态写回，不会丢新列。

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
# 0) 最省事：直接从游戏内新闻截图读（橙色高亮就是涨价材料）
.venv/Scripts/python tools/rise_publish.py --shot _shot/rise.png --dry-run

# 1) 手工给名字（不会产生任何副作用）
.venv/Scripts/python tools/rise_publish.py --dry-run \
    --today 金麦,金沙南瓜,矿物 \
    --tomorrow 丰盈玉米,水灵瓜,石材

# 2) 正式跑一次：先把载荷留档到 tools/out/rise-YYYYMMDD-HHMMSS.txt，再打印记录值
.venv/Scripts/python tools/rise_publish.py \
    --today 金麦,金沙南瓜,矿物 \
    --tomorrow 丰盈玉米,水灵瓜,石材

# 3) 复制打印出来的值，粘贴到阿里云 DNS 控制台该 TXT 记录的「记录值」，保存
#    或者直接让脚本写（见下方「自动写入 DNS」）
```

### 短名输入（石 / 木 / 矿）

手抄公告时只写单字即可，脚本会按合法名的唯一前缀自动补全成规范全名：

```bash
.venv/Scripts/python tools/rise_publish.py --today "石,木,矿" --dry-run
# [补全] 「石」→「石材」
# [补全] 「木」→「木材」
# [补全] 「矿」→「矿物」
```

只映射家族名/大类名中**恰好一个**以该词开头的名字；歧义（如 `金`）或未知词不猜，交给校验报错并列出候选。
全名（`石材`、`木材`、`矿物`）保持原样；历史表与 DNS 载荷里存的始终是规范全名。

### 只给明日：今日自动回填

前一天的「明日预告」就是今天的行情，所以第二次起只要给 `--tomorrow`：

```bash
# 今日留空 -> 从 data/rise-history.csv 里取今天的记录自动填入
.venv/Scripts/python tools/rise_publish.py --tomorrow 金麦,金沙南瓜,矿物

# 显式给空串也行，语义相同
.venv/Scripts/python tools/rise_publish.py --today "" --tomorrow 金麦,金沙南瓜,矿物
```

- 回填按 `--date` 指定的「今日键」查历史表；查不到才报错，报错信息里会点明缺哪一天。
- 回填的名字照样走合法名校验，历史表里的脏数据不会绕过检查。
- `--today` / `--from-file` / `--shot` 任一给了名字时**不会**触发回填，手动输入优先。

### 历史表（`data/rise-history.csv`）

留档散落在 `tools/out/rise-*.txt` 里不好查，脚本会把每天的行情同步进一张表，
列固定为 `date,item1,item2,group`，`date`（UTC+8 的 `YYYYMMDD`）是主键：

```csv
date,item1,item2,group
20261203,红茄,丰盈玉米,矿物
20261204,脆心红萝,派派,木材
```

- `item1` / `item2` 是两个材料家族名，`group` 是大类名（矿物 / 木材 / 石材 / 皮 / 奇波素材）。
  不足三项时后面的列留空；超过两个家族名会直接报错，不悄悄丢数据。
- `data/rise.db` 是由 CSV 重建的 sqlite 镜像（表 `rise`，视图 `v_rise`），
  **CSV 才是真源**，改数据请改 CSV 后重跑一次导入或任意一次发布。
- 每次正常跑（非 `--dry-run`）都会把当日与次日两个键写进历史表；
  **已存在的日期默认跳过**，只补缺口。确实要改旧记录时加 `--force`。

```bash
# 把 tools/out/rise-*.txt 的历史留档一次性导入（同一天多份时按文件名时间戳，后写覆盖）
.venv/Scripts/python tools/rise_publish.py --import-archives

# 看最近 20 天
.venv/Scripts/python tools/rise_publish.py --show-history
```

查询示例：

```bash
sqlite3 data/rise.db "SELECT * FROM rise WHERE date BETWEEN '20261210' AND '20261215'"
```

### 从新闻截图读（OCR）

`--shot <png>` 可以重复。脚本按**橙色高亮**定位涨价材料，用「今日新闻 / 明日预告」标题
把它们分到当天与次日：

```bash
.venv/Scripts/python tools/rise_publish.py --shot _shot/rise.png --dry-run
# 截图 rise.png：今日 3 个 / 明日 3 个
# [补全] 「石」→「石材」
# [补全] 「木」→「木材」
# 今日 3 个：丰盈玉米、水灵瓜、石材
# 明日 3 个：脆心红萝、派派、木材
```

- 实现方式是**整图识别 + 高亮区间映射回字符下标**。单独裁高亮小图送 OCR 不可靠
  （实测「丰盈玉米」会被切成「玉米！」、「石」被识别成「[石]」）。
- 单字高亮会做**唯一前缀补全**：`石` → `石材`、`木` → `木材`。匹配到多个或零个候选时直接报错，不猜。
- OCR 结果和手抄的名字走**同一条校验**，拼错一样会被拒。
- 加 `--ocr-debug` 打印每行 OCR 文本、高亮字符区间与置信度，写 DNS 之前先看一眼。
- 缺依赖时提示 `pip install -r requirements-tools.txt`（RapidOCR + Pillow），`--today` 老用法不受影响。

### 自动写入 DNS（`--publish`）

设置好 AccessKey 后，脚本可以自己写记录，写完用 DoH 回读校验：

```bash
export ALIYUN_ACCESS_KEY=<你的 AccessKey ID>
export ALIYUN_ACCESS_SECRET=<你的 AccessKey Secret>

.venv/Scripts/python tools/rise_publish.py --shot _shot/rise.png --publish
```

- 凭据**只从环境变量读**（`ALIYUN_ACCESS_KEY` = AccessKey ID，`ALIYUN_ACCESS_SECRET` = AccessKey Secret），
  不接受命令行明文，不写进留档，不回显。当前只支持长期 AccessKey（RAM 用户的 AK/SK）：
  脚本不发送 STS 的 `SecurityToken`，也没有 `AssumeRole` 流程，**RAM 角色本身不能直接给本脚本用**。
- 写入目标由 `data/config.json` 的 `rise.record`（完整记录名）与 `rise.zone`（云解析控制台里的域名）决定：
  当前 `record=shop-daily-rise.azurpromilia.gakutada.cn`、`zone=gakutada.cn`，拆出
  `RR=shop-daily-rise.azurpromilia`、`DomainName=gakutada.cn`（记录挂在 `gakutada.cn` 这个云解析域名下，
  不是 `azurpromilia.gakutada.cn`）。记录名不在 `zone` 下会直接报错退出，不会去碰别的记录。
- 最小权限建议（RAM 资源粒度是云解析域名，管不到单条 RR）：
  `alidns:DescribeDomainRecords`、`alidns:UpdateDomainRecord`（要允许脚本在记录缺失时自动创建再加 `alidns:AddDomainRecord`），
  资源 `acs:alidns::*:domain/gakutada.cn`。
- 流程：`DescribeDomainRecords` 查既有 TXT（RR 精确匹配 + `Type=TXT`）→ 有则 `UpdateDomainRecord`、无则 `AddDomainRecord`（只会是配置里这一条记录）。
- 写完用 DoH 回读比对。不一致会同时打印写入值与回读值，并提醒 TTL 600 秒可能还没过期。
- `--publish` 与 `--dry-run` 互斥（干跑就是不产生副作用）。
- 不引阿里云 SDK：只需三个接口，RPC 签名（HMAC-SHA1）自实现约 30 行，
  用官方测试向量 `OLeaidS1JvxuMvnyHOwuJ+uX5qY=` 离线自检。
- `--self-test` 跑签名向量 + OCR 样本断言，不联网不写文件，改完代码先跑它。

- `--date YYYYMMDD` 可覆盖当天（补录/改历史用），默认取 UTC+8 当天；次日键自动 +1 天。
- `--from-file <path>` 按行读入名字（`today` / `tomorrow` 分段），适合批量粘贴；OCR 见上方 `--shot`。
- 名字必须在合法集合里（数量由数据派生，当前 70 个材料家族名 + 11 个大类名），拼错直接拒绝并给近似候选，
  例如输入「矿石」会提示「矿物」。
- 短名自动映射：`石` → `石材`、`木` → `木材`、`矿` → `矿物`，`--today` / `--tomorrow` / `--from-file` / `--shot` 都生效。
  只做唯一前缀补全，`金` 这种同时匹配多个合法名的前缀不会猜，仍按上面的规则报错并给候选。
- 单条 TXT 记录上限 512 字符：两天三材料约 140 字符，七天约 488，**八天就超了**，
  脚本会在写之前拒绝，不会把超长值发出去。
- 留档文件在 `tools/out/`（已被 `.gitignore` 忽略），保存了 base64 值和解码后的明文。
  记录被覆盖后这是唯一的回滚依据。

**写记录有两条路**：默认仍然只校验、编码、留档，由你复制粘贴到控制台；加 `--publish` 则由脚本
调用阿里云 DNS OpenAPI 直接写入并回读校验（见上方「自动写入 DNS」）。两条路都会先写留档。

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
