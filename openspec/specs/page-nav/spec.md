# page-nav Specification

## Purpose
页面视图导航：视图切换入口并入内容区工具条 #tabs，规定按钮组成、默认视图、面板互斥显示、筛选条复用与仅存内存的筛选状态保持规则。

## Requirements

### Requirement: 视图入口并入既有工具条 #tabs，不新增独立全局导航

页面 MUST NOT 新增独立的页面级导航条。视图切换入口 MUST 复用内容区工具条的 `#tabs`：在同一行内先排既有四枚类别筛选按钮（全部 / 成品 / 半成品 / 涨价链），再排一条分隔线（`span.tabs-sep[aria-hidden="true"]`），最后排一枚推荐视图按钮（`制作推荐`）。容器标记为 `role="group"`，五枚按钮均为原生 `button` 并带 `aria-pressed`。点击「制作推荐」切换到制作推荐视图；点击任一类别按钮 MUST 切回利润榜表格并立即应用该类别筛选。MUST NOT 为「利润榜」单设额外视图按钮，也 MUST NOT 将推荐视图拆成多枚并列视图按钮。

#### Scenario: 工具条同时呈现类别筛选与制作推荐入口

- **WHEN** 页面加载完成
- **THEN** `#tabs` MUST 依次包含「全部」「成品」「半成品」「涨价链」四枚类别按钮、一枚竖向分隔线与「制作推荐」一枚视图按钮
- **AND** 页面中 MUST NOT 存在独立的全局视图导航栏

#### Scenario: 点击类别按钮切回利润榜

- **WHEN** 用户处于制作推荐视图，点击「涨价链」
- **THEN** 页面 MUST 切换到利润榜表格并按 `cat = risen` 渲染
- **AND** 「涨价链」按钮 MUST 带激活高亮且 `aria-pressed="true"`，「制作推荐」按钮 MUST 取消高亮

### Requirement: 制作推荐为默认视图且与利润榜互斥显示

页面首次加载时 MUST 默认显示制作推荐视图。同一时刻制作推荐面板（`#viewRecommend`）与利润榜面板（`#viewBoard`）MUST 仅有一个可见，非激活面板 MUST 带 `hidden` 属性（两个面板均为 `role="tabpanel"`）。同一时刻 `#tabs` 内 MUST 仅有一枚按钮带高亮类 `on` 且 `aria-pressed="true"`。切换视图 MUST NOT 重置左侧计算口径（倍率、售价口径、三个成本开关）、涨价材料勾选、利润榜类别 `state.cat`、搜索词、排序、制造源筛选、表格星级筛选或行情状态，且 MUST NOT 写入 `location.hash` 或调用 `history.pushState`。

#### Scenario: 首次打开默认落在制作推荐

- **WHEN** 用户首次打开页面且无任何交互
- **THEN** `#viewRecommend` MUST 可见，`#viewBoard` MUST 处于 `hidden` 状态
- **AND** 「制作推荐」按钮 MUST 高亮，四枚类别按钮均 MUST NOT 高亮

#### Scenario: 切走再切回保留全部既有状态

- **WHEN** 用户在制作推荐视图调整倍率为 42% 并手动勾选「红茄」，切到利润榜选择「半成品」类别并输入搜索词，再切回制作推荐、随后再点回利润榜
- **THEN** 倍率、涨价材料勾选、利润榜类别与搜索词 MUST 均保持不变
- **AND** 地址栏 URL 与浏览器历史栈长度 MUST 不变

### Requirement: 制作推荐视图复用 #filterbar 星级行服务烹饪区

制作推荐视图激活时，内容区 `#filterbar` 的制造源行（`#srcRow`）MUST 隐藏。当烹饪区存在候选产物时，星级行（`#starRow`）MUST 可见并展示「全部 / ★ / ★★ / ★★★ / ★★★★ / ★★★★★」六枚芯片，MUST NOT 提供 `☆`（单档）筛选项；星级芯片 MUST 支持复选且与「全部」互斥，取消最后一枚已选星级时 MUST 自动回到「全部」。该筛选 MUST 仅作用于烹饪区，MUST NOT 影响制造区。当烹饪区无任何候选产物时，整个 `#filterbar` MUST 隐藏。切回利润榜视图时，`#filterbar` MUST 恢复既有的制造源行与含 `☆` 的七项表格星级筛选。

#### Scenario: 烹饪区有内容时显示六项复选星级筛选

- **WHEN** 用户处于制作推荐视图且当前勾选条目包含烹饪类涨价材料（如当日行情「红茄 / 丰盈玉米 / 矿物」）
- **THEN** `#filterbar` MUST 可见，制造源行 MUST 隐藏，星级行 MUST 仅显示「全部 / ★ / ★★ / ★★★ / ★★★★ / ★★★★★」六枚芯片且不含 `☆`
- **AND** 依次点击 `★` 与 `★★★` 后两项同时高亮、「全部」取消高亮，仅烹饪区按 `[1, 3]` 筛选，制造区「矿物」卡片保持完整可见

#### Scenario: 取消最后一枚星级自动回到全部

- **WHEN** 制作推荐视图仅选中 `★★` 时用户再次点击 `★★`
- **THEN** 筛选 MUST 自动恢复为「全部」，烹饪区恢复展示全部星级（含单档烹饪制品）

#### Scenario: 仅勾选纯制造材料时自动收起筛选条

- **WHEN** 用户在制作推荐视图仅勾选「矿物」
- **THEN** 烹饪区无任何涨价产物，`#filterbar` MUST 自动隐藏

### Requirement: 推荐视图与利润榜筛选状态独立且仅存内存

制作推荐视图的星级选择（`state.recTiers`）与利润榜表格的星级选择（`state.starSel`）MUST 保持两份独立内存状态，切换视图 MUST NOT 互相覆盖。所有视图与筛选状态 MUST 仅存在当前页面内存中，MUST NOT 写入 `localStorage` / `sessionStorage` / cookie；刷新页面 MUST 回到「制作推荐」视图且烹饪区星级筛选恢复为「全部」。

#### Scenario: 与利润榜星级筛选互不污染且刷新复位

- **WHEN** 用户在制作推荐视图选中 `★★★`，切到利润榜选中 `★`，再切回制作推荐
- **THEN** 制作推荐视图星级筛选 MUST 仍为 `★★★`，切回利润榜后表格星级筛选 MUST 仍为 `★`
- **WHEN** 用户刷新页面
- **THEN** 页面 MUST 回到制作推荐视图且星级筛选恢复为「全部」

### Requirement: 制作推荐视图收起仅服务表格的控件，侧栏全程可用

制作推荐视图激活时，工具条中的搜索框、排序下拉以及内容区顶部的四张 KPI 卡片（`.kpi-grid`）MUST 隐藏；切回利润榜视图时三者 MUST 恢复可见。左侧三个面板（计算口径、涨价材料、数据状态）MUST 在两个视图下始终保持可见可用，切换视图 MUST NOT 重绘侧栏或导致侧栏滚动跳位。

#### Scenario: 制作推荐不显示无效表格控件

- **WHEN** 页面处于制作推荐视图
- **THEN** 搜索框、排序下拉与 `.kpi-grid` MUST 均不可见
- **AND** 拖动左侧倍率滑块或切换成本开关 MUST 立即触发制作推荐重算

#### Scenario: 窄屏下工具条按钮保持完整可读

- **WHEN** 视口宽度为 360px
- **THEN** `#tabs` 中五枚按钮均 MUST 完整可读且支持键盘 `Tab` / `Enter` / `Space` 操作，MUST NOT 隐藏任一按钮或截断为不可辨识缩写
