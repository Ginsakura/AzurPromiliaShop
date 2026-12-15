# 实施任务：涨价原料制作推荐视图

> 本清单对应重构后的「按材料分栏卡片看板 + 一族一卡内嵌星级条 + 单页双区 + 同档位三态判定」方案。
> 硬约束：零依赖、`file://` 直开可用、严禁使用 `localStorage` / `sessionStorage` / cookie、不改动既有 `model.compute()` 口径与 `data/` 数据。

## 1. 基线清理与引擎层（`assets/engine.js`）

- [x] 1.1 检查工作区未提交的旧版 `craftGraph` 实现残留，将 `index.html`、`assets/engine.js`、`assets/app.js`、`assets/style.css`、`tools/test_engine.js` 与 `README.md` 恢复到干净的 `HEAD` 基线（不丢弃用户自身数据改动），确认基线 `node tools/test_engine.js` 通过
- [x] 1.2 在 `assets/engine.js` 中实现工位分流函数 `stationZone(row)`：`烹饪` / `磨坊` 返回 `'cook'`，`手工` / `熔炉` / `制革` / `纺织` 返回 `'craft'`，其余返回 `null`
- [x] 1.3 实现涨价条目展开与原材料族溯源：将 `opts.entries` 展开为 `activeRawFams`（大类展开为其下原材料族、材料族取自身），递归回溯每条命中涨价产物的 `risenFams`，并在遇到 `RISE_STOP_ITEMS`（`木炭`）时截断向下游传导；同时处理「大类与子族同时勾选」时的子族独立归栏去重
- [x] 1.4 实现中间半成品跳过与终端半成品保留：按区段识别被成品直接引用的中间半成品族并跳过，未被任何成品引用的终端半成品（如 `木炭`）标记 `half: true` 保留且排除出单料主推星标竞争
- [x] 1.5 实现同档位三态多料判定：基于同一次 `model.compute()` 结果按 `(rawFam, tier)` 建立单料成品参照表 `singleRef`，对 `risenFams.length >= 2` 的产物行在同档位下裁定 `superior` / `mixed` / `inferior` / `regular` 并生成结构化对比明细 `comparisons`（包含 `better` / `worse` / `sole` 三种关系）
- [x] 1.6 实现产物族聚合与烹饪区星级复选筛选：将同区段同族多档行聚合成单张 `FamilyCard`（含可见档位数组 `tiers`、自动标出 `isPeak` 峰值星级、计算 `bestTier/bestName/bestRatio/bestMargin`、汇总 `verdict` 与 `verdictMixedTiers`、提取代表档位直接配方 `recipe`）；烹饪区 `tiers` 非空时过滤掉非选中档位与 `tier === 0` 单档，并标记 `hasAny` / `filteredEmpty`
- [x] 1.7 实现区段结构组装：拆分跨条目 `zone.shared` 与大类内跨子族 `group.shared`（均按 `superior → mixed → regular → inferior` + `bestRatio` 降序，`superior` 标 `★`）；按勾选顺序生成 `groups`（大类内有产物子族按代表值降序横排，判定 `compactGrid` 用于单卡多族大类如奇波素材；仅参与共享的原料输出 `sharedRefs` 不落入 `emptyFams`；彻底无产物子族收进 `emptyFams`）
- [x] 1.8 实现并 UMD 导出纯函数 `Engine.recommend(model, opts)`（完整透传 `compute` 全部五个口径参数，无 DOM 依赖、无像素坐标、幂等无副作用），保持既有 `createModel` / `compute` / `flatten` 零改动

## 2. 页面结构与一体化导航 / 筛选复用（`index.html` & `assets/app.js`）

- [x] 更新 `index.html`：给右侧主内容容器补 `id="content" data-page="recommend"`；在 `#tabs` 四枚 `data-cat` 按钮后追加 `span.tabs-sep[aria-hidden="true"]` 与 `button[data-page="recommend"]`（`制作推荐`），容器设 `role="group"`、按钮设 `aria-pressed`；为 `#filterbar` 星级提示补 `id="starHint"`
- [x] 更新 `index.html` 面板结构：用 `<section id="viewBoard" role="tabpanel" aria-label="利润榜" hidden>` 包裹既有 `.table-card` 与 `.panel.pending`（内部节点 `id` 与顺序一字不改）；新增 `<section id="viewRecommend" role="tabpanel" aria-label="制作推荐">`（含摘要条与双区容器）
- [x] 更新 `assets/app.js` 内存状态 `loadState()`：新增 `page: 'recommend'` 与 `recTiers: []`，确保不读写任何 `localStorage` / `sessionStorage` / cookie，刷新后自动恢复默认
- [x] 更新 `bindToolbar()` 与新增 `syncPage()`：`#tabs` 点击按 `data-page` / `data-cat` 分流（点类别按钮切回利润榜并保留/应用 `state.cat`），同步两面板 `hidden`、`#content[data-page]`、五枚按钮单选高亮与 `aria-pressed`，且不写 `location.hash` 或 `history.pushState`
- [x] 更新 `renderFilters()` 与 `bindFilters()` 复用 `#filterbar`：推荐视图下隐藏 `#srcRow`，当 `rec.summary.hasCookAny` 为真时显示 `#starRow`（六项 `全部 / ★~★★★★★`、复选且与「全部」互斥、取消最后一枚回「全部」、无 `☆`）并更新 `#starHint`，无烹饪候选时整条隐藏 `#filterbar`；利润榜下完整恢复既有制造源与含 `☆` 七项星级筛选，`state.recTiers` 与 `state.starSel` 互不污染
- [x] 更新 `render()` 主分发：保持 `model.compute(state)` 与左侧控制同步不变，按 `state.page` 分发到 `renderRecommend()` 或 `renderTable(last)`，切换视图不重置左侧口径、涨价材料或表格筛选

## 3. 推荐看板渲染与交互（`assets/app.js`）

- [x] 实现 `renderRecommend()`：调用 `Engine.recommend(model, { entries: state.risenGroups, tiers: state.recTiers, compute: { rate: state.rate, sellMode: state.sellMode, costUplift: state.costUplift, lowestTier: state.lowestTier, sameTierCost: state.sameTierCost } })`
- [x] 渲染页面摘要条（`.rec-summary`）与空态：未勾选任何材料时展示引导空态；两区均无产物时展示明确提示；有内容时展示条目数、烹饪/制造族数与共享数，两区均存在时提供区段锚点快捷跳转
- [x] 渲染烹饪区与制造区（`.rec-zone`）：空区自动隐藏；烹饪区 `filteredEmpty` 时展示「所选星级下没有烹饪产物」空态并保留 `#filterbar`
- [x] 渲染跨料共享优先带（`.rec-shared`）：每族只渲染一张卡片，展示涨价来源芯片（如 `红茄↑` `丰盈玉米↑`）与同档位三态徽标及对比短语（`双料更优` / `优于 X · 不如 Y` / `X 唯一成品 · 不如 Y` / `不如单料`），`inferior` 卡视觉弱化排末尾
- [x] 渲染材料分栏与大类容器（`.rec-groups` / `.rec-lanes`）：单料栏展示单料产物族卡（第 1 张可核算成品标 `★ 单料最优`，其余标 `#2` `#3`…）；大类容器横向并列各子栏，`compactGrid` 为真时渲染响应式多列卡片网格；仅参与共享的原料渲染紧凑关联指引芯片；无产物原材料族渲染底部紧凑胶囊行（超过 12 个截断 +「等 N 个」）
- [x] 渲染单张产物族卡片（`.rec-card`）：复用 `avatarClass()` / `avatarInner()` 渲染物品头像，展示排名/星标、族名、代表利润比与毛利率；烹饪多档产物渲染内嵌横向星级利润条（高亮 `isPeak` 峰值档位，带 `data-tier-name`）；单档产物标「单档」；底部渲染自动换行的直接配方芯片（涨价料高亮标 `↑`，缺价料红虚线提示）；终端半成品加虚线边框类
- [x] 实现看板事件委托：点击星级格调用 `openItem(该星级商品名, true)`，点击卡片其余区域调用 `openItem(bestName, true)`；点击分栏内的共享关联芯片聚焦并高亮对应共享卡；鼠标悬停或键盘聚焦共享卡时通过 `data-fams` 联动高亮对应材料分栏

## 4. 暖纸风格样式与响应式适配（`assets/style.css`）

- [x] 新增 `.tabs-sep` 竖分隔线样式，并通过 `.content[data-page="recommend"]` 隐藏仅服务利润榜表格的 `.search`、`.sort` 与 `.kpi-grid`
- [x] 编写推荐视图骨架样式：`.rec-summary`（含区段锚点胶囊）、`.rec-zone` 区段头与分隔、`.rec-empty` 引导空态与过滤空态
- [x] 编写跨料共享带与三态视觉样式：`.rec-shared` 响应式网格、`superior` 金边暖底高亮、`mixed` 松石/暖金对比提示条、`inferior` 降权弱化态、来源徽章芯片及共享联动高亮类（`.lane-linked` / `.card-pulse`）
- [x] 编写材料分栏与大类容器样式：常规多栏横向并列与平滑横向滚动（不压缩卡片截断文字）、`.rec-grid-compact` 单卡多族大类多列网格（如奇波素材）、底部 `.rec-empty-fams` 紧凑胶囊条
- [x] 编写产物族卡片样式：`.rec-card` 暖纸卡片与悬停态、头像与头部排版、`.rec-tiers` 内嵌星级利润条与 `.is-peak` 峰值高亮、`.rec-recipe` 自动换行配方芯片（`.up` 陶土红涨价高亮、`.miss` 缺价虚线）、`.is-half` 虚线终端半成品与 `.is-incomplete` 缺价态
- [x] 验证并完善 `@media (max-width: 620px)` 等窄屏适配：`#tabs` 五枚按钮完整可读不隐藏，双区卡片与内嵌星级条在 360px 视口下布局清晰、无溢出截断

## 5. 测试验证与文档收尾

- [x] 5.1 在 `tools/test_engine.js` 新增 `Engine.recommend` 测试套件，覆盖：工位分流（cook/craft 全覆盖且 craft 全单档）、涨价终点截断（木材涨价时木炭归软木终端半成品且矿物锭不归入软木）、中间半成品跳过与终端半成品保留、大类与子族同勾去重（矿物 + 风铜矿）
- [x] 5.2 补充同档位三态多料判定断言：20261203（红茄 + 丰盈玉米 + 矿物 → 暖洋洋炖菜 1★~5★ 均 `superior`）、20261206（金麦 + 金沙南瓜 + 矿物 → 南瓜杰克蛋糕 `mixed`、秋日田园派与谷仓满溢 `inferior`）、矿物内轻羽冠（`mixed` 且闪锡矿为 `sole` 唯一出路、闪锡矿不落 `emptyFams`）、全选无单料参照回落 `regular`
- [x] 5.3 补充星级复选筛选、全部口径透传与纯函数幂等性断言：烹饪复选 `[1, 3]` 仅保留对应档位且不影响制造区、`tiers` 非空时不含单档烹饪制品、苦阳果+汁石选 `[3]` 触发 `filteredEmpty`、切换 `costUplift/lowestTier/sameTierCost` 均引起利润比变化、连续调用深度相等且返回值不含像素坐标字段；运行 `node tools/test_engine.js` 全绿
- [x] 5.4 浏览器实测验收（1280px 桌面端 + 360px 窄屏 + `file://` 直开）：核对真实行情（20261203 / 20261205 / 20261206 / 20261210）、单勾「矿物」「石材」「奇波素材」「作物」、点击卡片与具体星级打开抽屉、共享卡悬停高亮、切换「制作推荐 ↔ 利润榜」状态保持、刷新复位默认且无 Web Storage 写入
- [x] 5.5 确认 `python build.py --check` 正常且 `data/` 与 CI 配置无需改动；更新 `README.md` 记录新的「制作推荐」视图、单页双区结构、族卡星级条与同档位三态判定规则
