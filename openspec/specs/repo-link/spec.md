# repo-link Specification

## Purpose
TBD - created by archiving change header-github-link. Update Purpose after archive.

## Requirements

### Requirement: 页头右侧提供 GitHub logo 触发器

页面 MUST 在页头（`.app-header`）右侧的 `.header-meta` 内提供一个 GitHub logo 触发器。触发器 MUST 位于 `<details class="gh-wrap">` 容器内，该容器 MUST 是 `.header-meta` 的最后一个子元素；触发器本身 MUST 是 `<summary class="gh-trigger">`，只呈现 GitHub 标识、不呈现可见文字，点击区域 MUST 不小于 36×36 CSS 像素。

触发器 MUST 随粘性页头在页面顶部常驻可见，并 MUST 参与 `.header-meta` 的正常弹性布局与换行；MUST NOT 用绝对定位让触发器脱离文档流，因为窄屏换行时绝对定位会覆盖相邻按钮。GitHub 标识 MUST 是内联 SVG，MUST NOT 使用外部图片、图标字体或 CDN。

#### Scenario: 桌面端页头最右端出现 logo

- **WHEN** 用户以 1440px 宽视口打开页面
- **THEN** 页头右侧依次显示数据版本、口径说明、恢复今日行情、GitHub logo
- **AND** logo 是最靠右的可交互元素，与页头内容区右边缘对齐

#### Scenario: 窄屏保持图标大小

- **WHEN** 视口宽度为 375px
- **THEN** logo 仍是完整可见的 GitHub 标识，点击区域不小于 36×36 CSS 像素
- **AND** 不与相邻按钮重叠，页头不出现横向滚动

#### Scenario: 页面滚动后仍在原位

- **WHEN** 用户向下滚动多屏内容
- **THEN** logo 仍随粘性页头停留在视口顶部，不随内容滚走

### Requirement: 气泡内提供仓库链接

气泡 MUST 在第一条位置提供指向 `https://github.com/Ginsakura/AzurPromiliaShop` 的链接，可见文本 MUST 包含「GitHub 仓库」。点击 MUST 在新标签页打开，并 MUST 设置 `rel="noopener noreferrer"`。

链接 MUST 是原生 `<a>` 元素，MUST NOT 用脚本模拟跳转，因为脚本失败时用户仍需要能进入仓库。`href` MUST 是绝对 URL，MUST NOT 相对当前页面解析。

#### Scenario: 查看仓库链接目标

- **WHEN** 用户展开气泡并查看第一条链接的地址
- **THEN** 目标为 `https://github.com/Ginsakura/AzurPromiliaShop`
- **AND** `target` 为 `_blank`，`rel` 同时包含 `noopener` 与 `noreferrer`

#### Scenario: 脚本未加载时仍可进仓库

- **WHEN** `assets/app.js` 加载失败或被禁用，用户点击 logo 展开气泡
- **THEN** 气泡由 `<details>` 原生展开，第一条链接仍可点击进入仓库

### Requirement: 触发器的可访问名与键盘操作

`<summary>` MUST 提供中文可访问名，例如「GitHub 仓库与反馈」；MUST NOT 只靠 SVG 提供名称。触发器 MUST 支持键盘 Enter 与 Space 展开/收起，聚焦时 MUST 显示可见焦点环。

气泡展开时，Tab 顺序 MUST 依次经过「GitHub 仓库」「反馈 bug」「数据补充协助」三条链接；折叠时，这三条链接 MUST NOT 进入 Tab 顺序。焦点 MUST NOT 在展开时自动跳入气泡。

#### Scenario: 屏幕阅读器读取触发器

- **WHEN** 屏幕阅读器聚焦到 logo
- **THEN** 朗读「GitHub 仓库与反馈」，并说明它可以展开
- **AND** 不重复朗读 SVG 内部的任何文本

#### Scenario: 键盘展开与 Tab

- **WHEN** 用户用 Tab 聚焦 logo，按 Enter 展开，再按 Tab
- **THEN** 焦点依次落在三条链接上
- **AND** 折叠后再次 Tab 不会进入这三条链接

### Requirement: 离线与静态托管下不产生额外请求

渲染触发器 MUST NOT 请求任何外部资源：GitHub 标识 MUST 内联在 `index.html` 中，MUST NOT 使用指向 `github.com`、`githubusercontent.com` 或任何 CDN 的 `<img>`。页面加载时 MUST NOT 向 GitHub 发起网络请求，只有用户点击链接后才发生跳转。

触发器 MUST 在 `file://` 直接打开、本地 `serve.py`、GitHub Pages 子路径部署三种场景下表现一致，因为链接地址是绝对 URL，不依赖当前路径或站点根。

#### Scenario: 双击打开本地文件

- **WHEN** 用户双击 `index.html`，`location.protocol` 为 `file:`
- **THEN** logo 正常显示、可聚焦、可展开，控制台不出现与该入口相关的错误

#### Scenario: Pages 子路径部署

- **WHEN** 站点部署在 `https://<user>.github.io/AzurPromiliaShop/` 这样的子路径下
- **THEN** 气泡里的仓库与 issue 链接仍指向 `github.com` 的绝对地址，不会被解析成站内相对路径

#### Scenario: 加载期间零外部请求

- **WHEN** 打开页面并等待渲染完成，全程不点击 logo
- **THEN** 网络面板中不出现对 `github.com`、`githubusercontent.com` 或图标 CDN 的请求
