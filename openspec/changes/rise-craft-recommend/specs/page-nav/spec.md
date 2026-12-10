# page-nav Specification

## ADDED Requirements

### Requirement: 内容区提供页面级视图导航，包含且仅包含三个视图

内容区 MUST 在顶部提供一组页面级视图导航，包含且仅包含三个视图：**烹饪类**、**制造类**、**利润榜**。导航 MUST 使用语义化标记：容器 `role="tablist"`，每个视图一个 `role="tab"` 按钮并带 `aria-selected`、`aria-controls` 指向对应 `role="tabpanel"`。导航 MUST NOT 复用表格内的 `.tabs` 类或其样式，因为 `.tabs` 的语义是「过滤当前表格的行」，视图导航的语义是「换掉整块内容」，两者视觉权重必须不同。

#### Scenario: 打开页面看到三项导航

- **WHEN** 页面加载完成
- **THEN** 内容区顶部 MUST 显示三个视图按钮，文字分别为「烹饪类」「制造类」「利润榜」
- **AND** 其中恰好一个按钮的 `aria-selected` 为 `true`

#### Scenario: 视图按钮不与表格类别筛选混淆

- **WHEN** 检查视图导航按钮的 class 属性
- **THEN** MUST NOT 含 `tabs` 类名
- **AND** 视图按钮的字号 MUST 大于表格内类别筛选按钮的字号

### Requirement: 烹饪类为默认视图

页面首次加载时 MUST 显示烹饪类视图。

#### Scenario: 首次打开落在烹饪类

- **WHEN** 页面加载完成且没有任何用户操作
- **THEN** 烹饪类视图 MUST 可见
- **AND** 「制造类」与「利润榜」两个面板 MUST 处于 `hidden` 状态

### Requirement: 三个视图互斥显示且切换不丢状态

同一时刻 MUST 只有一个视图可见，其余两个 `role="tabpanel"` 元素 MUST 带 `hidden` 属性；MUST NOT 用 CSS 隐藏代替 `hidden`。切换视图 MUST NOT 重置任何既有状态：左侧计算口径（倍率、售价口径、三个成本开关）、涨价材料勾选、表格的搜索 / 类别筛选 / 星级筛选 / 排序、抽屉与 Toast 都 MUST 保持不变。MUST NOT 写 `location.hash`，MUST NOT 调用 `history.pushState`。

#### Scenario: 切走再切回保留勾选与口径

- **WHEN** 用户在烹饪类里勾选「红茄」并把倍率拖到 42%，然后切到利润榜，再切回烹饪类
- **THEN** 左侧芯片「红茄」MUST 仍为选中态
- **AND** 倍率 MUST 仍为 42%
- **AND** 烹饪类视图 MUST 按 42% 的口径重新渲染

#### Scenario: 切换视图不写地址栏

- **WHEN** 用户在三个视图之间切换
- **THEN** 地址栏的 URL MUST 保持不变
- **AND** 浏览器历史长度 MUST 不变

### Requirement: 烹饪类视图在导航条开头提供 0~5★ 星级筛选

烹饪类视图激活时，导航条起始处（第一个视图按钮之前）MUST 显示一枚星级筛选条，含七项：**全部 / ☆ / ★ / ★★ / ★★★ / ★★★★ / ★★★★★**，顺序固定，语义与既有 `star-filter` 能力一致（`☆` 代表 tier 0，一至五颗星代表 tier 1~5）。制造类与利润榜激活时 MUST NOT 显示该筛选条。选择 MUST 只存在内存里，刷新回到「全部」。该项的选择 MUST NOT 与利润榜表格里的星级筛选互相覆盖——两者是独立的内存状态。

#### Scenario: 三项导航里只有烹饪类带星级筛选

- **WHEN** 用户切到制造类，随后切回烹饪类
- **THEN** 切到制造类时星级筛选条 MUST 不可见
- **AND** 切回烹饪类时 MUST 恢复显示，且仍保持上次选择的那一档

#### Scenario: 与表格星级筛选互不影响

- **WHEN** 用户在利润榜把表格星级筛选选为『★★★』，再切到烹饪类把导航条星级筛选选为『★』，然后切回利润榜
- **THEN** 利润榜的表格星级筛选 MUST 仍是『★★★』
- **AND** 烹饪类再次激活时其导航条星级筛选 MUST 仍是『★』

#### Scenario: 刷新回到全部

- **WHEN** 用户把导航条星级筛选选为『★★★★』后刷新页面
- **THEN** 星级筛选 MUST 回到「全部」

### Requirement: 视图导航的键盘与小屏可用性

导航按钮 MUST 可用键盘操作：`Tab` 能聚焦，`ArrowLeft` / `ArrowRight` 在三个视图间循环切换并同步 `aria-selected`。视口宽度不足以排下一行时 MUST 允许导航条自身换行或随内容区一起横向滚动，MUST NOT 把视图按钮文字截断成不可辨识的缩写，也 MUST NOT 通过隐藏某一项来适配窄屏。

#### Scenario: 方向键循环切换

- **WHEN** 焦点在「利润榜」按钮上且用户按 `ArrowRight`
- **THEN** 焦点与选中态 MUST 移到「烹饪类」

#### Scenario: 窄屏不截断不隐藏

- **WHEN** 视口宽度为 360px
- **THEN** 三个视图按钮的文字 MUST 完整可读
- **AND** 页面 MUST 允许横向滚动
- **AND** 三个视图按钮 MUST NOT 有任何一个被隐藏

### Requirement: 侧栏在三个视图下都可用

左侧三个面板（计算口径、涨价材料、数据状态）MUST 在三个视图下都保持可见可用；MUST NOT 因为切换视图而重绘、重置或滚动跳位。

#### Scenario: 在三个视图里都能拖倍率

- **WHEN** 用户分别在烹饪类、制造类、利润榜里拖动倍率滑块
- **THEN** 三次拖动 MUST 都即时生效
- **AND** 侧栏的滚动位置 MUST NOT 因切换视图而跳变
