# help-bubble Specification

## Purpose
TBD - created by archiving change header-github-link. Update Purpose after archive.

## Requirements

### Requirement: 点击 logo 向下展开气泡

气泡 MUST 只在用户点击 GitHub logo 时展开；MUST NOT 在页面加载、空闲、悬停或聚焦时自动展开。展开后气泡 MUST 出现在 logo 下方并右对齐，MUST 绝对定位、不参与文档流，MUST NOT 改变页头高度、表格位置或其他控件位置。

再次点击 logo、点击气泡外部、按 Esc 或点击气泡内任意链接后，气泡 MUST 收起。按 Esc 收起后，焦点 MUST 回到 logo。

#### Scenario: 点击展开

- **WHEN** 用户点击页头右侧的 GitHub logo
- **THEN** 气泡从 logo 下方展开，三条链接可见
- **AND** 页头高度与表格位置保持不变

#### Scenario: 不自动出现

- **WHEN** 用户打开页面后只是阅读，不做任何点击，也不把指针停在 logo 上
- **THEN** 气泡始终不出现，页面上没有额外的浮层

#### Scenario: 点击外部收起

- **WHEN** 气泡展开时用户点击气泡以外的页面区域
- **THEN** 气泡收起，这次点击仍然作用在原本要点的元素上

#### Scenario: Esc 收起并归还焦点

- **WHEN** 气泡展开时用户按 Esc
- **THEN** 气泡收起，焦点回到 GitHub logo
- **AND** 浏览器的其他 Esc 行为不受影响

### Requirement: 气泡提供三条快捷入口

气泡 MUST 按顺序提供三条链接：仓库首页、「反馈 bug 点此」、「数据补充协助点此」。后两条的 `href` MUST 分别为 `https://github.com/Ginsakura/AzurPromiliaShop/issues/new?title=%5BBug%5D%20` 与 `https://github.com/Ginsakura/AzurPromiliaShop/issues/new?title=%5B%E6%95%B0%E6%8D%AE%5D%20`，点击 MUST 在新标签页打开，并 MUST 带 `rel="noopener noreferrer"`。

三条链接 MUST 可分别聚焦与朗读，MUST NOT 把整块气泡做成一个不可分的大链接。

#### Scenario: 点「反馈 bug 点此」

- **WHEN** 用户点击「反馈 bug 点此」
- **THEN** 新标签页打开 GitHub 新建 issue 页，标题预填 `[Bug] `
- **AND** 原页面保持不动，气泡收起

#### Scenario: 点「数据补充协助点此」

- **WHEN** 用户点击「数据补充协助点此」
- **THEN** 新标签页打开同一新建 issue 页，标题预填 `[数据] `

#### Scenario: 三条链接的 Tab 顺序

- **WHEN** 用户展开气泡后按 Tab
- **THEN** 焦点依次经过「GitHub 仓库」「反馈 bug 点此」「数据补充协助点此」
- **AND** 每条链接聚焦时都有可见焦点环

### Requirement: 不打断使用与无脚本降级

气泡 MUST NOT 锁定页面滚动、MUST NOT 拦截页头其他控件的点击、MUST NOT 抢占焦点。`prefers-reduced-motion: reduce` 生效时，气泡 MUST 只做透明度变化，MUST NOT 做位移或缩放。

脚本未加载或执行失败时，`<details>` MUST 仍能原生展开/收起，三条链接 MUST 仍可用；点外部或 Esc 自动收起可以缺失，但 MUST NOT 影响链接点击。

#### Scenario: 减少动态效果

- **WHEN** 用户系统开启「减少动态效果」
- **THEN** 气泡只淡入淡出，不做上浮位移或缩放

#### Scenario: 脚本失效

- **WHEN** `assets/app.js` 加载失败或被禁用
- **THEN** 点击 logo 仍能展开与收起气泡，三条链接仍可点击
- **AND** 控制台没有与该功能相关的未捕获异常

#### Scenario: 气泡不挡页头按钮

- **WHEN** 气泡展开时用户点击「口径说明」或「恢复今日行情」
- **THEN** 按钮正常响应，气泡收起

### Requirement: 窄屏与层级

视口宽度不超过 620px 时，气泡 MUST 右对齐，宽度 MUST 不超过视口可用宽度（左右至少各留 16px），MUST NOT 造成横向滚动。气泡 MUST 位于页头堆叠上下文内，当口径说明弹窗或详情抽屉打开时 MUST NOT 覆盖它们。

#### Scenario: 375px 展开

- **WHEN** 用户在 375px 宽视口点击 logo
- **THEN** 气泡完整落在视口内，左右不越界，页面没有横向滚动条

#### Scenario: 320px 展开

- **WHEN** 用户在 320px 宽视口点击 logo
- **THEN** 气泡宽度收缩到视口可用宽度，文字不溢出、链接仍可点

#### Scenario: 抽屉在上层

- **WHEN** 气泡展开后用户打开商品详情抽屉
- **THEN** 抽屉覆盖在气泡之上，气泡不会被抽屉内容穿透或盖住抽屉
