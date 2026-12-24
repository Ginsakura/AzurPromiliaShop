## ADDED Requirements

### Requirement: 视图入口并入既有工具条 #tabs，饱食度推荐为可见功能入口

页面 MUST NOT 新增独立的页面级导航条。视图切换入口 MUST 复用内容区工具条的 `#tabs`：在同一行内先排既有四枚类别筛选按钮（全部 / 成品 / 半成品 / 涨价链），再排一条分隔线（`span.tabs-sep[aria-hidden="true"]`），最后排一枚「饱食度推荐」视图按钮（`data-page="satiety"`）。原「制作推荐」按钮（`data-page="recommend"`）MUST 保留在 DOM 中但加 `hidden` 属性隐藏，MUST NOT 删除，也 MUST NOT 呈现为可见或可聚焦的入口；对应视图与引擎代码 MUST 保留不动。容器标记为 `role="group"`，可见按钮均为原生 `button` 并带 `aria-pressed`。点击「饱食度推荐」切换到饱食度推荐视图；点击任一类别按钮 MUST 切回利润榜表格并立即应用该类别筛选。MUST NOT 为「利润榜」单设额外视图按钮。

#### Scenario: 工具条呈现类别筛选与饱食度推荐入口

- **WHEN** 页面加载完成
- **THEN** `#tabs` MUST 依次包含「全部」「成品」「半成品」「涨价链」四枚类别按钮、一枚竖向分隔线与「饱食度推荐」一枚视图按钮
- **AND** 「制作推荐」按钮 MUST 带 `hidden` 属性，不可见且不进入键盘 Tab 序
- **AND** 页面中 MUST NOT 存在独立的全局视图导航栏

#### Scenario: 点击类别按钮切回利润榜

- **WHEN** 用户处于饱食度推荐视图，点击「涨价链」
- **THEN** 页面 MUST 切换到利润榜表格并按 `cat = risen` 渲染
- **AND** 「涨价链」按钮 MUST 带激活高亮且 `aria-pressed="true"`，「饱食度推荐」按钮 MUST 取消高亮

### Requirement: 利润榜为默认视图且功能视图互斥显示

页面首次加载时 MUST 默认显示利润榜视图。同一时刻利润榜面板（`#viewBoard`）、制作推荐面板（`#viewRecommend`）与饱食度推荐面板（`#viewSatiety`）MUST 仅有一个可见，非激活面板 MUST 带 `hidden` 属性（三个面板均为 `role="tabpanel"`）。同一时刻 `#tabs` 内可见按钮中 MUST 仅有一枚带高亮类 `on` 且 `aria-pressed="true"`。切换视图 MUST NOT 重置左侧计算口径（倍率、售价口径、三个成本开关）、涨价材料勾选、利润榜类别 `state.cat`、搜索词、排序、制造源筛选、表格星级筛选或行情状态，且 MUST NOT 写入 `location.hash` 或调用 `history.pushState`。「制作推荐」视图在入口按钮隐藏期间 MUST NOT 可经任何 UI 操作到达；其渲染逻辑与已知缺陷（assets/app.js:436 的 `page !== 'risen'` 笔误）保持休眠，本变更 MUST NOT 修复或删除它们。

#### Scenario: 首次打开默认落在利润榜

- **WHEN** 用户首次打开页面且无任何交互
- **THEN** `#viewBoard` MUST 可见，`#viewRecommend` 与 `#viewSatiety` MUST 均处于 `hidden` 状态
- **AND** 类别按钮「涨价链」MUST 高亮（沿用既有默认 `cat = risen`），「饱食度推荐」按钮 MUST NOT 高亮

#### Scenario: 切走再切回保留全部既有状态

- **WHEN** 用户在利润榜调整倍率为 42% 并手动勾选「红茄」、选择「半成品」类别并输入搜索词，切到饱食度推荐视图，再点「涨价链」切回利润榜
- **THEN** 倍率、涨价材料勾选、类别与搜索词 MUST 均保持不变
- **AND** 地址栏 URL 与浏览器历史栈长度 MUST 不变

#### Scenario: 制作推荐视图不可达

- **WHEN** 页面处于任意状态，用户依次进行可见控件的任意操作
- **THEN** MUST 不存在任何可切换到制作推荐视图的入口，`#viewRecommend` MUST 持续处于 `hidden` 状态

### Requirement: 饱食度推荐视图收起仅服务利润榜的控件

饱食度推荐视图激活时，工具条中的搜索框、排序下拉、内容区顶部四张 KPI 卡片（`.kpi-grid`）与 `#filterbar` MUST 隐藏；切回利润榜视图时 MUST 全部恢复可见。左侧三个面板（计算口径、涨价材料、数据状态）MUST 在饱食度推荐视图下保持可见可用，口径变化 MUST 触发饱食度排名实时重算，切换视图 MUST NOT 重绘侧栏或导致侧栏滚动跳位。

#### Scenario: 饱食度推荐不显示无效表格控件

- **WHEN** 页面处于饱食度推荐视图
- **THEN** 搜索框、排序下拉、`.kpi-grid` 与 `#filterbar` MUST 均不可见
- **AND** 拖动左侧倍率滑块或切换成本开关 MUST 立即触发饱食度排名重算

#### Scenario: 窄屏下工具条按钮保持完整可读

- **WHEN** 视口宽度为 360px
- **THEN** `#tabs` 中全部可见按钮（四枚类别 + 饱食度推荐）MUST 完整可读且支持键盘 `Tab` / `Enter` / `Space` 操作
- **AND** 隐藏的「制作推荐」按钮 MUST NOT 占据空间或可被聚焦

## MODIFIED Requirements

### Requirement: 推荐视图与利润榜筛选状态独立且仅存内存

制作推荐视图的星级选择（`state.recTiers`）与利润榜表格的星级选择（`state.starSel`）MUST 保持两份独立内存状态（制作推荐入口隐藏后该状态保留休眠，MUST NOT 删除）。饱食度推荐视图的排序状态 MUST 同样仅存内存。所有视图与筛选状态 MUST 仅存在当前页面内存中，MUST NOT 写入 `localStorage` / `sessionStorage` / cookie；刷新页面 MUST 回到利润榜视图，表格星级筛选恢复「全部」，饱食度视图排序恢复默认的饱食度÷成本降序。

#### Scenario: 与利润榜星级筛选互不污染且刷新复位

- **WHEN** 用户在饱食度推荐视图把排序切换为饱食度÷售价，切到利润榜选中 `★`，再切回饱食度推荐
- **THEN** 饱食度推荐视图排序 MUST 仍为饱食度÷售价，切回利润榜后表格星级筛选 MUST 仍为 `★`
- **WHEN** 用户刷新页面
- **THEN** 页面 MUST 回到利润榜视图，类别恢复默认「涨价链」，表格星级筛选恢复「全部」，饱食度推荐视图排序恢复默认饱食度÷成本降序

#### Scenario: 不写浏览器存储

- **WHEN** 用户在页面切换任意视图或筛选
- **THEN** 浏览器本地存储中 MUST NOT 出现视图或筛选选择，页面也 MUST NOT 读取旧版本遗留的 `cookStars` / `starSel` 存储

## REMOVED Requirements

### Requirement: 视图入口并入既有工具条 #tabs，不新增独立全局导航

**Reason**: 制作推荐入口隐藏、饱食度推荐入口新增，工具条可见组成改变；原需求断言「制作推荐」入口可见、五枚按钮并列，在新行为下不再成立。
**Migration**: 由 ADDED「视图入口并入既有工具条 #tabs，饱食度推荐为可见功能入口」承接；「点击类别按钮切回利润榜」行为延续，入口并入 `#tabs`、不新增独立全局导航的约束不变。

### Requirement: 制作推荐为默认视图且与利润榜互斥显示

**Reason**: 制作推荐入口隐藏后默认视图回退为利润榜，原需求「制作推荐为默认视图」与场景「首次打开默认落在制作推荐」不再成立。
**Migration**: 由 ADDED「利润榜为默认视图且功能视图互斥显示」承接；面板互斥显示、切换保留全部既有状态、不写 `location.hash` / `history.pushState` 的约束延续到三面板。
