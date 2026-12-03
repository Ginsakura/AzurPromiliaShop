## Why

页面目前没有任何通往源码仓库的入口。数据、计算口径和构建流程都公开在 `github.com/Ginsakura/AzurPromiliaShop`，但读者看到的只是一张利润表：想核对算法、提 issue 或 fork 一份时，只能自己猜仓库地址。页头右侧已经是「口径说明 / 恢复今日行情」这类次要入口的聚集区，把仓库入口放在这里符合用户找「来源 / 关于」的直觉，也不需要新增导航或独立页面。

但一个纯图标只能把人送到仓库首页，解决不了「有问题该去哪说」。玩家遇到 bug，或手里有新的价格 / 配方想补，往往不知道仓库里有 Issues，也不愿意先读 README。因此把入口做成一个 GitHub logo：点它向下弹出气泡，气泡里同时给出「GitHub 仓库」「反馈 bug」「数据补充协助」三条链接。它平时完全静止，不自动弹、不悬停弹，只有用户主动点击才出现；点气泡外、按 Esc 或点任意链接后收起。

本提案按字面理解「网页右上角」为**页头右侧的 `.header-meta` 区域**，而不是浮在内容上方、随滚动固定的悬浮按钮；后者会遮挡表格与抽屉交互，且在窄屏上难以安放。

## What Changes

- **新增** 页头 GitHub logo 触发器：在 `index.html` 的 `.header-meta` 末尾放一个 `<details class="gh-wrap">`，其 `<summary class="gh-trigger">` 是 36×36 的 GitHub 标识按钮（内联 SVG，无文字），点击展开/收起气泡。
- **新增** 向下弹出的帮助气泡：气泡绝对定位在触发器下方、右对齐，含三条链接——「GitHub 仓库」（仓库首页）、「反馈 bug 点此」（新建 issue 预填 `[Bug]` 标题）、「数据补充协助点此」（新建 issue 预填 `[数据]` 标题）；全部新标签页打开并带 `rel="noopener noreferrer"`。
- **新增** 收起行为：点气泡外部、按 Esc、点任意链接后收起；`<details>` 原生支持再次点击 logo 收起，键盘 Enter/Space 可展开，Tab 可进入三条链接。
- **新增** 样式：`assets/style.css` 增加 `.gh-wrap` / `.gh-trigger` / `.gh-bubble` 样式（绝对定位、右对齐、箭头、焦点环、窄屏宽度约束、reduced-motion 降级）。
- **新增** 少量脚本：`assets/app.js` 增加约 20 行——点外部收起、Esc 收起并归还焦点、点链接后收起；不拦截触发器与链接的原生行为。
- **不做** 空闲自动弹出、悬停弹出、移动即收：这几个行为会和「点 logo 才弹」「链接要点得到」冲突，也会打扰正在阅读的用户。气泡只在用户主动点击时出现。
- **不引入** 图标库、外链图片、统计脚本或 CDN；图标内联，页面加载时不会对 GitHub 发起请求。
- **不做** star 数 / release / issue 数动态徽章，不做 issue 模板表单：前者引入第三方请求，后者增加维护面且本轮只解决入口。
- **不改** `data/config.json`、`build.py` 与 CI：仓库与 issue 地址是静态标记，写死在 HTML 中；不改数据与发布流程。

## Capabilities

### New Capabilities
- `repo-link`: 页头右上角的 GitHub logo 触发器，以及气泡内指向源码仓库的链接；覆盖位置与层级、链接目标与打开方式、可访问名与离线/静态托管下的可用性。
- `help-bubble`: 点击 logo 向下弹出的帮助气泡，覆盖展开/收起时机、三条快捷入口、点外部/Esc/链接后的收起、无 JS 降级与窄屏表现。

### Modified Capabilities
- 无。`star-filter` 的筛选语义与 `daily-rise` 的行情获取、降级行为均不受影响。

## Impact

- 受影响代码：`index.html`（`.gh-wrap` 结构）、`assets/style.css`（触发器与气泡样式）、`assets/app.js`（点外部/Esc/链接后的收起，约 20 行）。
- 明确不改动：`assets/engine.js`、`build.py`、`data/config.json`、`data/*` 数据与 `shop.db` / `shop-data.js` 构建产物。
- 依赖：无新增。无新增网络请求、无新增许可证与体积负担（内联 SVG 与约 1KB CSS/JS）。
- 发布：随下一次 GitHub Pages 构建上线；`static_page.yml` 已复制 `index.html` 与 `assets/`，无需改 CI。
- 行为变化：页头右侧多一个 GitHub logo；点击后向下弹出气泡，不点击则完全不可见。JS 未加载时 `<details>` 仍可展开、三条链接仍可点，只是不会点外部/Esc 自动收起。
- 兼容性：`file://`、本地 `serve.py`、Pages 子路径三种打开方式行为一致；地址是绝对 URL，不依赖站点根。
