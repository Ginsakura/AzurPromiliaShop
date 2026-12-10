# 实施任务：涨价原料制作推荐视图

> 口径：倍率 35%、售价口径「全部加价」、三个成本开关全开。所有数字均为引擎实测值（原型 `_collect/proto/craftgraph_v2.js` 可直接复现）。
> 硬约束：零依赖、`file://` 可用、MUST NOT 使用 `localStorage` / `sessionStorage` / cookie。
> 顺序：先做引擎纯函数（可在 `node` 下直测），再做视图，最后样式与收尾。

## 1. 引擎层：分流、合并、优先级与图构造

### 1.1 工作站分流

- [ ] 1.1 在 `assets/engine.js` 内新增 `var COOK_STATIONS = ['烹饪', '磨坊'];` 与 `var CRAFT_STATIONS = ['手工', '熔炉', '制革', '纺织'];`
- [ ] 1.2 新增 `function stationClass(row)`：`row.station` 属于 `COOK_STATIONS` 返回 `'cook'`，属于 `CRAFT_STATIONS` 返回 `'craft'`，否则返回 `null`
- [ ] 1.3 断言：全部 291 行都有非 null 的 `stationClass`；`'cook'` 计数为 256、`'craft'` 计数为 35
- [ ] 1.4 断言：`'craft'` 的 35 行 `tier` 全部为 0；`'cook'` 的 `tier` 覆盖 0~5
- [ ] 1.5 新增 `function entriesOfStation(model, station)`：返回该工作站类下有可售产物的条目名数组（用于测试与摘要）

### 1.2 条目识别与作用域

- [ ] 1.6 新增 `function isGroupEntry(model, entry)`：`model.groups.has(entry) && !model.materialFamilies.has(entry)`
- [ ] 1.7 新增 `function familyIndex(model)`：构造 `Map<族名, { items: [], recipes: [] }>`；注意 `model.groups.get(name)` 返回的是**对象数组**，取族名必须 `i.family || i.name`
- [ ] 1.8 新增 `function scopeOf(model, entry)`：大类条目返回去重后的族名数组（作物 47 item → 10 族），材料族条目返回 `[entry]`
- [ ] 1.9 新增 `function reachSet(model, from, stop)`：按真实配方父边做不动点扩张；遇到 `RISE_STOP_ITEMS`（当前只有「木炭」）MUST NOT 继续向下游扩散
- [ ] 1.10 断言：`reachSet(model, '软木')` MUST NOT 包含「旋转小马音乐盒」（它只能经「硬木」到达）
- [ ] 1.11 新增 `function displaySetOf(model, root, station, keep)`：在作用域内取可售产物；成品直接收；半成品仅当没有任何成品以它为直接配方父时收（终端半成品保留、中间半成品跳过）
- [ ] 1.12 断言：红茄节 1★ 档位里「普通红茄酱」不在展示集；木材软木节里「木炭」在展示集

### 1.3 合并簇（材料族）

- [ ] 1.13 新增 `function clustersOf(model, entries, station)`：只对**材料族**条目两两求本视图内展示族集合的交集，按连通分量合并；**大类条目永远单独成一个分量**
- [ ] 1.14 规模处理：分量规模 <= MAX_CLUSTER（4）→ 合并成一列（车道数 = 成员数）；规模 >= 5 → 拆成各自单列
- [ ] 1.15 若某材料族条目被包含它的某个大类条目同时勾选，该族 MUST 从大类列里排除（不重复展示），但仍照常参与合并
- [ ] 1.16 断言：勾「红茄」+「丰盈玉米」→ 1 个分量、成员 2 个
- [ ] 1.17 断言：勾「金麦」+「金沙南瓜」→ 1 个分量、成员 2 个
- [ ] 1.18 断言：勾「新月薯」+「糖心包菜」→ 2 个分量、各 1 个成员
- [ ] 1.19 断言：勾「矿物」+「风铜矿」→「矿物」独立成列且合并节的根不含「风铜矿」（其余三根横排，实测 671×407 / 6 卡）；「风铜矿」独立成列（213×290 / 3 卡）
- [ ] 1.20 断言：全勾（芯片区烹饪类 28 枚）时烹饪类出现 1 个规模 21 的分量（白糖 + 新月薯 + … 等 21 族）与 1 个规模 2 的分量（苦阳果 + 汁石）：前者 > 4 MUST 拆成 21 个单列，后者 <= 4 MUST 合并成 1 列（实测 392×160）；全勾制造类（26 枚）出现 1 个规模 3 的分量（风铜矿 + 凝形晶核 + 闪锡矿）与 1 个规模 2 的分量（锋锐利喙 + 镜铁矿），分别 MUST 合并成 597×290 三车道列与 429×225 双车道列。故全勾最大列宽 MUST 为 597px，MUST NOT 再断言上限 430px（全勾芯片区没有大类条目，大类合并节宽列不出现在全勾场景）

### 1.4 大类合并节（第八轮新增）

- [ ] 1.21 大类列 MUST 为**单一合并节**：根 = 该大类在本视图内全部有产物的材料族（被单独勾选的族除外），横向并列，车道数 = 根数，**不受 MAX_CLUSTER 限制**（实测最多作物十车道、奇波素材八车道）
- [ ] 1.22 根序 MUST 按代表值降序（`verdict` + `margin` 组合，同 nodeOrder 前两个键）；无产物材料族收进列底空根块
- [ ] 1.23 跨根共享产物 MUST 只画一次（一张卡多条入边、橙色虚线肘线），MUST NOT 每根各画一张
- [ ] 1.24 断言：勾「矿物」→ 1 节四根横排（空铁矿、镜铁矿、风铜矿、闪锡矿）875×407 / 8 卡 / 4 星；「轻羽冠」仅 1 张卡、两条入边分别来自风铜矿与闪锡矿（`type='elbow'`、`merge=true`）——v1 按族分节时画了 2 张（合计 9 卡），MUST 修复
- [ ] 1.25 断言：勾「石材」→ 制造类 尘石 + 坚岩 两根横排 442×320 / 5 卡 / 2 星；烹饪类 只有尘石一根 228×1837 / 16 卡 / 1 星（坚岩无烹饪产物、进空根块）
- [ ] 1.26 断言：勾「奇波素材」→ 八根横排 1648×277 / 8 卡 / 8 星，MUST NOT 触发单族压平（压平只对单根节生效）
- [ ] 1.27 断言：勾「作物」（烹饪类）→ 十根横排 2260×14705 / 220 卡 / 5 星（v1 竖排为 375 卡 / 10 星——跨族共享产物去重 155 卡、多根最优同卡共担星标）；根序：金麦、派派、新月薯、丰盈玉米、红茄、狼椒、糖心包菜、金沙南瓜、脆心红萝、水灵瓜
- [ ] 1.28 断言：大类合并节不影响全勾（全勾时大类的族全部被单独勾选而排除、大类列不出现）：全勾制造类仍 17 列 / 32 卡 / 20 星，烹饪类仍 22 列 / 643 卡 / 22 星

### 1.5 多涨价材料优先级判定

- [ ] 1.29 新增 `function riseVerdicts(model, rows, station, refCache)`：对每个 `row`，取 `risen` 集合 `U`（**按集合去重，与数组顺序无关**）
- [ ] 1.30 `|U| <= 1` → `verdict = 'regular'`
- [ ] 1.31 `|U| >= 2` → 对每个 `u` 取参照 `m(u)`：参照表 MUST 由**当前这批 entries 的同一次 `model.compute()` 结果**建立——只取 risen 去重后恰好 1 个且 margin 非空的行，按该条目取最高 margin；`m(u)` 不存在则跳过该 `u`
- [ ] 1.32 全部 `u` 被跳过 → `verdict = 'regular'`（MUST NOT 判为 `'worth'`）
- [ ] 1.33 `row.margin > max(m(u))` → `'worth'`，否则 → `'not'`（严格大于）
- [ ] 1.34 参照值 MUST 用 margin（利润率），MUST NOT 用 ratio
- [ ] 1.35 参照表 MUST 在 `collectRows` 那一次 compute 的 rows 上一次性建好后复用；MUST NOT 逐 row 重新 compute，更 MUST NOT 为取参照另跑一次只勾单料的 compute——那会让全勾时参照恒落在 88~92% 上限、256 张卡全判 `not`
- [ ] 1.36 断言：勾「红茄」+「丰盈玉米」→ 暖洋洋炖菜五档全部 `'worth'`（臻品 88.47% > 84.06%）
- [ ] 1.37 断言：勾「金麦」+「金沙南瓜」→ 南瓜杰克蛋糕 / 秋日田园派 / 谷仓满溢 全部 15 档 MUST 判 `not`（参照最大值是金麦 91.35%，t5 82.28% 也未超过），全视图合计 `not` 15 / `regular` 75 / `worth` 0
- [ ] 1.38 断言：勾「脆心红萝」+「白糖」等无单料参照的组合 → 相关多料产物为 `'regular'`
- [ ] 1.39 断言：全勾（烹饪类 28 枚 / 制造类 26 枚）时参照表为空（refKeys = 0），全部节点 MUST 为 `regular`；测试 MUST NOT 断言全勾场景的 `worth` / `not` 计数

### 1.6 排序与星标

- [ ] 1.40 新增 `function nodeOrder(a, b)`：先按 `verdict`（`'worth'` < `'regular'` < `'not'`），再按 `margin` 降序，最后按族名 `localeCompare('zh')` 升序
- [ ] 1.41 新增 `function pickStar(nodes, root)`：取该根内排序后的第一个展示节点；半成品与原材料 MUST NOT 参与竞争
- [ ] 1.42 星标 MUST 每节每根各一颗（每个根都有自己的最优判定）；星标是卡片上的布尔值——多个根的最优为同一张卡时共担该卡唯一星标，摘要主推数按带星标卡片计；MUST NOT 做跨根总冠军去重
- [ ] 1.43 断言：勾「矿物」→ 星标数 4（四颗星各落不同卡：旋转小马音乐盒 9.18× / 公正之仪摆件 5.68× / 凝辉吊坠 5.36× / 轻羽冠 5.02×）
- [ ] 1.44 断言：勾「作物」（烹饪类）→ 十根但带星标卡仅 5 张（多根最优为同一张共享产物卡，星标共担）
- [ ] 1.45 断言：勾「金麦」+「金沙南瓜」→ 金沙南瓜根的星标落在「完美圆滚滚南瓜包 5.11×」而非「臻品南瓜杰克蛋糕 5.64×」

### 1.7 档位对齐与配方

- [ ] 1.46 节点键 MUST 为 `(族名, 档位)`；`tier === 0` 显示「单档」（卡片档位标保留，与筛选条删除 ☆ 项无关）
- [ ] 1.47 配方边：`(父族, N)` → `(子族, N)`；父为 `tier === 0` 时连向子的每一档；`direct[].requested` MUST NOT 参与判定
- [ ] 1.48 断言：除「盐」之外无跨档边；「盐」连向「红茄烘蛋 / 茄红肉丸 / 卷卷蛋饼」各档
- [ ] 1.49 每个节点 MUST 从 `row.direct[]` 取配方项 `[{ name, qty, risen }]`，其中 `risen` 非空表示该配料带涨价标记
- [ ] 1.50 新增 `function cardHeight(node)`：`名行高 + 配方项数 × 配方行高 + 上下内距`（MUST NOT 假定所有卡等高）
- [ ] 1.51 断言：全站最大卡高出现在 4 项配方的产物上；最宽单项配料文本为「臻品金麦面粉 × 6」约 91px（11px 字号），最长族名为「璐璐卡爱心药膳（改）」约 130px（13px 字号）

### 1.8 车道与布局

- [ ] 1.52 新增 `function lanesOf(nodes, edges)`：按展示父集合做 span 松弛分配车道；材料族合并列最多 MAX_CLUSTER（4）条车道，大类合并节车道数 = 根数（无上限，实测最多十车道）
- [ ] 1.53 行分配：`row = max(所有父行 + 1, 车道游标)`，然后更新车道游标
- [ ] 1.54 车道宽：`Math.ceil(Math.max(MINLANE, Math.min(MAXLANE + 90, 由卡内容算出的宽度)))`
- [ ] 1.55 列高 MUST 由逐卡实际高度累加得出，MUST NOT 用「行数 × 固定行高」
- [ ] 1.56 单父兄弟 MUST 按 `nodeOrder` 位次自上而下顺次成链，相邻两者一条竖直连线
- [ ] 1.57 多父节点只渲染一张卡，入边 >= 2 时画肘线；`midY = Math.round((max(父底) + 子顶) / 2)`，同 x 退化直线，间距 < 12px 降级直线
- [ ] 1.58 单族压平：只对**单根节**生效——一节只有一根、该根只展示一个节点、该节点展示父数 <= 1 时压平成一行「材料 → ★ 产物 利润比」+ 一条横向连线；大类合并节（多根）MUST NOT 压平
- [ ] 1.59 断言：勾「完整的兽皮」单勾 → 压平行 407×93；「破损的兽皮」单勾 → 不压平（2 个展示单元，249×225）
- [ ] 1.60 空根块：该材料族今天无展示产物时收进列底一个块，超过 12 个族显示前 12 个 +「等 N 个」

### 1.9 对外函数与导出

- [ ] 1.61 新增 `function craftGraph(model, opts)`：`opts = { tab: 'cook'|'craft', tiers: number[], entries: string[], compute: Object }`（`tiers` 空数组 = 全部；不传 stations 数组，工作站集合由 `tab` 唯一决定），返回纯数据
- [ ] 1.62 返回结构：`{ tab, tiers, entries, columns, summary }`；`summary = { entries, columns, sections, families, nodes, stars, rows }`（`columns` 只数 `stats.nodes > 0` 的列；`nodes` 是产物卡数；`stars` 按带星标卡片计）；`column = { entry, kind: 'fam'|'group'|'merged', members, fams, sections, empty, emptyTop, emptyH, width, height, nodes, rawEdges, stats: { families, nodes, stars, sections, empty } }`
- [ ] 1.63 节点字段：`{ id, family, tier, name, kind: 'item'|'prod', ratio, margin, verdict, recipe: [{ name, qty, risen, miss, text }], star, x, y, w, h, tierText, ratioText, marginText, section, lanes }`
- [ ] 1.64 边字段：`{ from, to, type: 'h'|'v'|'elbow'|'line', merge, x1, y1, x2, y2, midY? }`（四种几何类型；父卡类别不写进 `type`）
- [ ] 1.65 列序 MUST 等于 `opts.entries`（即 `state.risenGroups`）顺序，合并列占其第一个成员的位置
- [ ] 1.66 `tiers` 筛选：`tiers` 非空时只保留所选档位节点（每族每档最多一张卡）；单档（`tier === 0`）节点只在 `tiers` 为空数组时渲染；筛选后无产物的节 / 列 MUST 被剔除
- [ ] 1.67 在 UMD 导出里加入 `stationClass` / `isGroupEntry` / `riseVerdicts` / `craftGraph`；`createModel` / `compute` 一字不改
- [ ] 1.68 断言：同一输入连续调用两次 `craftGraph` 返回深度相等的结果（纯函数、无副作用）

## 2. 视图层：三视图导航与星级筛选

- [ ] 2.1 改 `index.html`：在 `.content` 顶部插入 `nav.view-nav[role=tablist]`，内含三项 `button[role=tab]`：烹饪类 / 制造类 / 利润榜
- [ ] 2.2 在 `.view-nav` 起始处插入 `div.tier-filter`（**六项**：全部 / ★ / ★★ / ★★★ / ★★★★ / ★★★★★，顺序固定；MUST NOT 提供 ☆ 单档项）
- [ ] 2.3 把既有 `.kpi-grid` … `.panel.pending` 整体包进 `<section id="viewBoard" role="tabpanel" aria-labelledby="tabBoard" hidden>`（**内部 id 与嵌套顺序一字不改**）
- [ ] 2.4 新增 `<section id="viewCook" role="tabpanel">` 与 `<section id="viewCraft" role="tabpanel" hidden>`，各含一个 `.rec-summary` 与一个 `.rec-cols`
- [ ] 2.5 改 `assets/app.js` `loadState()`：新增 `page: 'cook'` 与 `cookTiers: []`（空数组 = 全部）；**移除上一轮草案的 `famOpen`**
- [ ] 2.6 新增 `bindViewNav()`：点击切换 `state.page`，同步 `aria-selected` 与三个 panel 的 `hidden`
- [ ] 2.7 新增 `syncViewNav()`：`.tier-filter` 只在 `state.page === 'cook'` 时可见；制造类与利润榜下 MUST 隐藏
- [ ] 2.8 新增 `bindTierFilter()`：星级项点击切换复选并取消「全部」；「全部」点击清空全部星级；**取消最后一枚星级自动回到「全部」**；只改内存，刷新回「全部」
- [ ] 2.9 断言：导航星级筛选与利润榜表格星级筛选是两份独立状态，互不污染
- [ ] 2.10 键盘：`ArrowLeft` / `ArrowRight` 在三个视图间循环；`Tab` 可聚焦
- [ ] 2.11 断言：导航按钮 MUST NOT 含 `tabs` 类名
- [ ] 2.12 改 `render()`：按 `state.page` 分发到 `renderBoard()` / `renderRecommend('cook')` / `renderRecommend('craft')`
- [ ] 2.13 切换视图 MUST NOT 重置左侧芯片、倍率、售价口径、三个开关、表格筛选与排序

## 3. 视图层：列与节点图渲染

- [ ] 3.1 新增 `renderRecommend(tab)`：调用 `Engine.craftGraph(model, { entries: state.risenGroups, tab: tab, tiers: tab === 'cook' ? state.cookTiers : [], compute: { rate: state.rate, sellMode: state.sellMode, costUplift: true, lowestTier: true, sameTierCost: true } })`
- [ ] 3.2 渲染列容器 `.rec-cols`：每列一个 `.rec-col`，宽高取 `craftGraph` 算出的 `width` / `height`
- [ ] 3.3 渲染列头 `.rec-col-head`：显示条目名（合并列显示「A + B」）、族数、节点数与星标数
- [ ] 3.4 每节渲染一个 `.rec-shelf`，内部 `position:relative` 的 `.rec-canvas` + 一层绝对定位 `svg`
- [ ] 3.5 节点渲染为 `div.node`，`left / top / width / height` 由 `craftGraph` 的坐标写成内联样式；CSS MUST NOT 给 `.node` 设 `height`
- [ ] 3.6 节点内容顺序：星标 `.si` → 档位标 `.tb`（`tier === 0` 显示「单档」）→ 族名 `.nm` → 利润比 `.rt` → 配方项 `.rc`（每项一行「配料名 × 数量」）
- [ ] 3.7 配方项里带涨价标记的 MUST 加 `.rc.up` 高亮；缺价的 MUST 加可见缺价标记
- [ ] 3.8 节点分类样式：材料根 `.item` / 终端半成品 `.half` / 星标 `.star` / 重复节点 `.dup`（本轮真实行情不触发）/ 空根块 `.empty`
- [ ] 3.9 边渲染 `nodesToSvg(edges)`：`v` 直线、`h` 横线、`elbow` 肘线；`merge` 为真时用橙色 `#b4552b` 虚线 `4 3`
- [ ] 3.10 `svg` 宽高 MUST 覆盖整节（含 `overflow: visible`），坐标 MUST 与卡片内联样式同源
- [ ] 3.11 单族压平行 MUST 渲染成「材料卡 → 产物卡」两卡一行 + 一条横线
- [ ] 3.12 空根块 MUST 渲染成一个 `.node.empty` 块，列出族名（超过 12 个截断 +「等 N 个」）
- [ ] 3.13 未勾选任何条目时 MUST 显示引导文案，MUST NOT 渲染空画布
- [ ] 3.14 某列在本视图内无产物时 MUST 显示该列的空态提示
- [ ] 3.15 烹饪类所选星级组合下整图无列时（实测勾「苦阳果」+「汁石」+ `tiers=[3]` → `columns=0`）MUST 显示「所选档位没有产物」空态
- [ ] 3.16 摘要条 `.rec-summary` MUST 显示：条目数 / 有产物列数 / 节数 / 材料族数（去重）/ 主推数（按带星标卡片计，多根共担同一卡计一次）/ 节点数（去重）/ 命中行数（去重）
- [ ] 3.17 点击任一产物卡 MUST 调 `openItem(name)`（复用既有抽屉），参数用该节点对应行的真实名字
- [ ] 3.18 星标卡的 `title` MUST 写「本材料根的最优选」；优先级档 MUST 有视觉隐藏文字
- [ ] 3.19 `renderKpis()` MUST 继续作用于利润榜视图，不受视图切换影响

## 4. 样式

- [ ] 4.1 新增 `.view-nav` 与 `.view-nav button`：字号大于 `.tabs button`，下边框 2px 强调色；**不覆盖既有类**
- [ ] 4.2 新增 `.tier-filter` 与 `.tier-filter button`（六项），样式复用 `.tabs` 的视觉语言但套新类名（MUST NOT 复用 `.tabs` 类）；星级项支持**多个同时高亮**（复选），「全部」高亮与星级互斥
- [ ] 4.3 新增 `.rec-cols`：`display: flex; gap: 16px; align-items: flex-start; overflow: auto`（**两个方向都滚**）
- [ ] 4.4 新增 `.rec-col` / `.rec-col-head` / `.rec-shelf` / `.rec-canvas` / `.rec-note`
- [ ] 4.5 新增 `.node` 系列：`.node.item` / `.node.half` / `.node.star` / `.node.dup` / `.node.empty` / `.node .rc` / `.node .rc.up`；配色沿用 `--paper-2` / `--line` / `--teal` / `--gold` / `--accent`
- [ ] 4.6 **改掉 `style.css` 第 556 行 `@media (max-width:620px)` 里「逐列纵向堆叠 + 无横向滚动」的规则**，改为保持并排 + 允许横滚
- [ ] 4.7 新增 `.rec-empty`（引导文案）与 `.rec-summary` 的样式

## 5. 验证与收尾

- [ ] 5.1 跑 `node tools/test_engine.js`，既有断言全绿
- [ ] 5.2 新断言：`stationClass` 覆盖 291 行、cook 256 / craft 35、craft 全 `tier === 0`
- [ ] 5.3 新断言：红茄 + 丰盈玉米合并成 1 列 19 族 / 95 卡（496×5280）；金麦 + 金沙南瓜 1 列 18 族 / 90 卡（502×7905）；新月薯 + 糖心包菜 2 列（258×4680 / 246×3080）
- [ ] 5.4 新断言（大类合并节）：矿物 875×407 / 1 节 / 8 卡 / 4 星 / 5 空根、轻羽冠 1 卡 2 入边；石材 craft 442×320 两根横排；奇波素材 1648×277 八根不压平；皮 490×225；木材 466×647；制造作物 394×145；作物 cook 2260×14705 / 220 卡 / 5 星；食材 cook 1124×4562 / 83 卡 / 4 星
- [ ] 5.5 新断言：20261203 勾红茄/丰盈玉米/矿物 → 烹饪类 1 列 19 族 / 95 卡（496×5280）、制造类 1 列 8 族 / 8 卡（875×407，1 节 / 4 星 / 5 根空块）
- [ ] 5.6 新断言：20261206 勾金麦/金沙南瓜/矿物 → 烹饪类 1 列 18 族 / 90 卡（502×7905，2 星），`not` 15 / `regular` 75 / `worth` 0；制造类 875×407 / 8 卡
- [ ] 5.7 新断言（`tiers` 复选）：20261205 烹饪类 `[3]` → 24 卡、`[1,3]` → 48 卡、`[1,3,5]` → 72 卡、`[]` → 120 卡（每族每档最多 1 张）；苦阳果 + 汁石 `[3]` → `columns=0`（视图侧「所选档位没有产物」空态）；食材 `[]` → 83 卡含 3 张单档卡（三花露 / 金红蜜语 / 璐璐卡爱心药膳（改））、`[1..5]` → 80 卡
- [ ] 5.8 新断言：勾「矿物」星标数 4；勾「作物」（烹饪类）带星标卡 5 张（十根共担）；勾「完整的兽皮」单勾压平行 407×93
- [ ] 5.9 手工核对：烹饪类真实行情列组总宽 496~538px（20261203 为 1 列 496px、20261204 为 252+258+16=526px、20261205 为 258+264+16=538px、20261209 为 258+246+16=520px）在 1280px 内容区（约 902px）不溢出；制造类 矿物 875px、木材 466px、皮 490px 不溢出，**奇波素材 1648px MUST 横向滚动**；作物单勾（烹饪类）2260px 横向滚动；全勾制造类最宽列 597px 仍可并排
- [ ] 5.10 手工核对：360px 视口下三列 MUST 并排 + 可横向滚动，MUST NOT 堆叠
- [ ] 5.11 手工核对：点击卡片打开抽屉、Toast、行情横幅、页头气泡在三个视图下行为一致
- [ ] 5.12 手工核对：刷新页面回到烹饪类 + 星级筛选「全部」；地址栏 MUST 未变
- [ ] 5.13 跑一遍 `build.py`（仅确认不破坏产物）；确认 `.github/workflows/static_page.yml` 无需改动
- [ ] 5.14 更新 `README.md`：三个视图、分流口径、星级筛选（六项复选互斥）、大类根横排、二维滚动
- [ ] 5.15 确认 `git status` 只含预期的 5 个前端文件 + README（无 `data/` 改动）
