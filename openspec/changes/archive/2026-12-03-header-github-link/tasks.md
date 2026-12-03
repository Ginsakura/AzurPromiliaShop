## 1. 页头结构与气泡内容

- [x] 1.1 在 `.header-meta` 末尾（「恢复今日行情」按钮之后）插入 `<details class="gh-wrap">`，其中 `<summary class="gh-trigger" aria-label="GitHub 仓库与反馈" title="GitHub 仓库与反馈">` 只放 GitHub 官方 16×16 mark 的内联 SVG（`viewBox="0 0 16 16"`、`fill="currentColor"`、`aria-hidden="true"`、`focusable="false"`），summary 内不加文字。
- [x] 1.2 在 summary 之后加 `<div class="gh-bubble">`，按顺序放三条原生链接：仓库 `https://github.com/Ginsakura/AzurPromiliaShop`（文本「GitHub 仓库」）、反馈 `https://github.com/Ginsakura/AzurPromiliaShop/issues/new?title=%5BBug%5D%20`（文本「反馈 bug 点此」）、数据 `https://github.com/Ginsakura/AzurPromiliaShop/issues/new?title=%5B%E6%95%B0%E6%8D%AE%5D%20`（文本「数据补充协助点此」）；三条都加 `target="_blank"` 与 `rel="noopener noreferrer"`。
- [x] 1.3 确认 `<details>` 默认折叠、三条链接不在 summary 内、`.gh-wrap` 是 `.header-meta` 的最后一个子元素；给气泡加 `role="group"` 与 `aria-label="GitHub 与反馈"`，不设置 `hidden` 属性。
- [x] 1.4 确认页头既有三个控件（数据版本、口径说明、恢复今日行情）的结构、文案与事件绑定未被改动，新增容器不改变它们在 DOM 中的相对顺序。

## 2. 样式与响应式

- [x] 2.1 新增 `.gh-wrap { position: relative; display: inline-flex; align-items: center; }`；重置 summary 默认标记：`list-style: none` 与 `::-webkit-details-marker { display: none; }`。
- [x] 2.2 新增 `.gh-trigger`：36×36、`inline-flex` 居中、透明底、`1px solid var(--line-2)`、`border-radius: 9px`、`color: var(--ink-2)`、`cursor: pointer`、`transition: .16s`；hover 与 `:focus-visible` 时边框/文字切到 `var(--accent)`，并给 `:focus-visible` 加 2px outline + 2px offset。
- [x] 2.3 新增 `.gh-bubble`：`position: absolute; top: calc(100% + 10px); right: 0; z-index: 5; width: min(240px, calc(100vw - 32px)); padding: 6px;` 背景 `var(--paper-2)`、`1px solid var(--line)`、`border-radius: 12px`、`box-shadow: var(--shadow-md)`；用 `::before` 在右上角画一个指向 logo 的小三角（`right: 12px`）。
- [x] 2.4 三条链接做成整行可点：`display: block; padding: 8px 10px; border-radius: 8px; text-decoration: none;` 主文案 13px、`color: var(--ink)`；可选一行 11.5px 的 `--ink-3` 小字说明；hover 背景 `var(--paper-3)`，`:focus-visible` 显示 2px 轮廓。
- [x] 2.5 检查展开前后 `.shell` 的 `getBoundingClientRect().top` 与 `.app-header` 高度完全相等；气泡不参与文档流，不撑高页头、不推挤表格。
- [x] 2.6 在 `(max-width: 620px)` 或基础规则里确认气泡宽度夹到视口内；375px 与 320px 下左右不越界、`document.documentElement.scrollWidth === clientWidth`。
- [x] 2.7 增加 `prefers-reduced-motion: reduce` 规则：气泡只做透明度变化，不做 translate/scale；展开动画不改变布局。

## 3. 收起逻辑

- [x] 3.1 在 `assets/app.js` 现有 IIFE 内新增 `bindHeaderBubble()`：取 `.gh-wrap` 与 `summary`，元素不存在时直接 `return`，不影响旧页面。
- [x] 3.2 加 document 级 click 监听：当 `wrap.open` 为真且 `!wrap.contains(event.target)` 时把 `wrap.open` 设为 `false`；不调用 `preventDefault()` 或 `stopPropagation()`，让这次点击继续作用在目标元素上。
- [x] 3.3 加 document 级 keydown 监听：当 `event.key === 'Escape'` 且 `wrap.open` 为真时关闭气泡并 `summary.focus()`；其他情况直接返回，不干扰 `app.js:873` 已有的抽屉/弹窗 Esc 处理。
- [x] 3.4 加气泡内链接的 click 监听：点击任意一条链接后把 `wrap.open` 设为 `false`，不阻止默认跳转，保证新标签页正常打开。
- [x] 3.5 确认没有新增「自动展开」「悬停展开」「聚焦展开」或定时器逻辑；展开只由用户点击 summary 触发，收起只由再次点击 summary、点外部、Esc、点链接触发。

## 4. 验证与收尾

- [x] 4.1 运行 `node tools/probe.js "JSON.stringify({has:!!document.querySelector('.gh-wrap'),open:document.querySelector('.gh-wrap').open,aria:document.querySelector('.gh-trigger').getAttribute('aria-label'),links:[...document.querySelectorAll('.gh-bubble a')].map(a=>({t:a.textContent.trim(),title:new URL(a.href).searchParams.get('title'),target:a.target,rel:a.rel}))})"`，确认默认 `open:false`、可访问名存在、三条链接的顺序与 `title` 预填正确。
- [x] 4.2 运行 `node tools/probe.js "(()=>{const d=document.querySelector('.gh-wrap'),s=document.querySelector('.shell'),h=document.querySelector('.app-header');const t0=s.getBoundingClientRect().top,h0=h.getBoundingClientRect().height;d.querySelector('summary').click();const b=document.querySelector('.gh-bubble').getBoundingClientRect();return {open:d.open,shellTop:[t0,s.getBoundingClientRect().top],headerH:[h0,h.getBoundingClientRect().height],rect:{l:b.left,r:b.right,t:b.top,b:b.bottom},vw:innerWidth}})()"`，确认展开成功、前后布局坐标相等、气泡完整在视口内。
- [x] 4.3 运行 probe 在展开后模拟点外部（`document.querySelector('.shell').click()`），再读 `.gh-wrap.open`，确认变为 `false`；同时确认这次点击没有让页面报错。
- [x] 4.4 运行 probe 在展开后派发 `new KeyboardEvent('keydown',{key:'Escape',bubbles:true})`，确认气泡收起且 `document.activeElement` 是 `.gh-trigger`。
- [x] 4.5 用 `--w 375` 与 `--w 320` 各跑一次 4.2，确认气泡左右边界都在视口内、页面无横向滚动、文字不溢出。
- [x] 4.6 在 DevTools 里临时禁用 JavaScript 后刷新，确认点击 logo 仍能展开/收起、三条链接仍可点，且没有未捕获异常。
- [x] 4.7 用键盘操作：Tab 到 logo → Enter 展开 → Tab 依次经过三条链接 → Esc 收起并回到 logo；确认焦点环可见。
- [x] 4.8 在 DevTools 的 Rendering 面板模拟 `prefers-reduced-motion: reduce`，确认气泡只淡入、不做位移。
- [x] 4.9 运行 `node tools/shot.js`，确认退出码为 0、控制台无报错；在 `_shot/` 截图里确认 logo 位于页头最右端、气泡向下展开且不遮挡相邻控件。
- [x] 4.10 分别用 `file://` 双击与 `python serve.py`（`http://127.0.0.1:8765/`）打开，确认 logo、展开、三条链接与收起行为一致；加载期间网络面板没有对 `github.com` 的额外请求。
- [x] 4.11 运行 `openspec validate header-github-link --strict`，确认规格与任务格式通过校验；复核本变更没有改动数据文件、`build.py` 与 CI。
