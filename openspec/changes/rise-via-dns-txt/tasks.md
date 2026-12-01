## 1. 准备与配置

- [x] 1.1 在 `data/config.json` 新增 `rise` 块，包含 `enabled`（布尔）、`record`（`shop-daily-rise.azurpromilia.gakutada.cn`）、`doh`（三个端点数组，按序）、`refreshMinutes`（默认 30）。
- [x] 1.2 修改 `build.py` 的 `payload.config` 组装段（约 354–363 行），把 `config.get("rise", {})` 透传为 `rise` 字段，并在缺省时给空对象而不是 `None`。
- [x] 1.3 重新执行 `python build.py`，确认 `data/shop-data.json` 的 `config.rise` 存在且 `doh` 为数组，`python build.py --check` 无新增告警。
- [x] 1.4 在 `openspec/changes/rise-via-dns-txt/` 之外不动任何数据文件；确认 `.gitignore` 对 `data/shop-data.js`、`data/shop-data.json` 的忽略规则不需调整（本变更不提交构建产物）。

## 2. 发布脚本

- [x] 2.1 新建 `tools/rise_publish.py`，提供命令行接口：`--today 名字,名字,名字`、`--tomorrow 名字,名字,名字`、`--from-file <path>`（按行读入，为后续 OCR 预留）、`--date YYYYMMDD`（默认取当前 UTC+8 日期）、`--dry-run`。
- [x] 2.2 实现合法名字集合的构建：从 `data/shop-data.json` 读取 `items`，对 `category == 原材料` 的条目按 `tierPrefixes` 剥离品质前缀得到 67 个家族名，另收集 11 个大类名，合并为 78 个合法名集合。
- [x] 2.3 实现名字校验：不在集合内即拒绝，并用子串匹配 + 编辑距离列出最多 5 个近似候选（覆盖「矿石 → 矿物」这类错误）。
- [x] 2.4 实现日期校验：8 位 `YYYYMMDD`、可解析、且默认取 UTC+8 当天；次日键自动由当日 +1 天生成。
- [x] 2.5 实现载荷生成：`{"YYYYMMDD": [...], "YYYYMMDD+1": [...]}` → `ensure_ascii=False, separators=(',',':')` 的 JSON → UTF-8 → base64（标准字母表）；输出值与长度。
- [x] 2.6 实现长度校验：base64 长度 > 512 时拒绝并提示当前长度与上限。
- [x] 2.7 `--dry-run` 只打印将要写入的值与长度，不产生任何副作用；非干跑时把 base64 值与解码明文追加写入 `tools/out/rise-YYYYMMDD-HHMMSS.txt`，且写入发生在输出记录值之前（留档是记录被覆盖后唯一的兜底）。
- [x] 2.8 手工验证三类失败路径：输入「矿石」被拒绝并提示「矿物」、输入 8 天数据被长度校验拒绝、输入非法日期被拒绝。

## 3. 前端读取层

- [x] 3.1 在 `assets/app.js` 增加 DoH 拉取函数：按 `cfg.rise.doh` 顺序尝试，向非阿里云端点附加 `accept: application/dns-json` 头，URL 带随机 query 参数，首个成功即返回。
- [x] 3.2 实现 TXT 记录值提取：筛 `Answer` 中 `type === 16` 的项拼接 `data`；首字符非 `"` 直接返回；否则按 `/"((?:[^"\\]|\\.)*)"/g` 分段、去外层引号、还原 `\\"` 与 `\\\\` 后拼接。
- [x] 3.3 实现解码：base64 → `Uint8Array` → `TextDecoder('utf-8')` → `JSON.parse`，任一步失败视为拉取失败而不是行情缺失。
- [x] 3.4 实现 UTC+8 当日键计算：用 `Intl.DateTimeFormat` 指定 `Asia/Shanghai` 或对 `Date.now()` 加 8 小时再取 UTC 分量，不依赖浏览器本地时区。
- [x] 3.5 把拉取编排进启动流程：`file://` 协议下跳过；`http(s)` 下与现有 `api/data` 拉取互不阻塞，两者都失败时按各自降级路径处理。

## 4. 状态机与界面

- [x] 4.1 在 `loadState()` 的 `base` 中新增 `risenSource: 'local'` 与 `risenDate: null`；读取 `localStorage` 时对未知值做兜底（`risenSource` 不在四个合法值内则回落 `'local'`）。
- [x] 4.2 实现状态转移：远端命中 → `remote` + `risenDate` 赋值 + 覆盖 `risenGroups`；远端缺当日键 → `remote-empty` + 清空 `risenGroups`；拉取失败 → 保持原状态；用户手动点选 → `manual` + `risenDate` 赋当日。
- [x] 4.3 实现跨天归位：初始化时若 `risenSource === 'manual'` 且 `risenDate !== 当日`，丢弃手动状态并走远端判定。
- [x] 4.4 在 `saveState()` 之后确保所有会改变 `risenGroups` 的路径（含缺口清空）都触发持久化，避免刷新后旧涨价复活。
- [x] 4.5 在 `index.html` 的**页面顶部**加全局横幅容器（`id="riseBanner"`，默认 `hidden`，位于所有 panel 之前），在 `assets/style.css` 复用 `.note-box.warn` 配色并增加一条横幅专用样式（需要横向铺满、置顶且不随内容滚动错位）。
- [x] 4.6 实现横幅渲染：「远端缺当日数据」显示「暂时无法获取涨价信息」并说明是作者尚未更新；「拉取失败」显示数据获取异常的独立文案；两者互斥且状态恢复后自动隐藏。顶部横幅出现时确认不会遮挡或挤压后续 panel 的布局。
- [x] 4.7 在 `chipActions` 增加「重新拉取行情」按钮，仅在 `manual` 状态下可见，点击后清 `manual` 标记并重新走远端判定。
- [x] 4.8 确认 `buildChips()` 的 ghost 分支仍能正常显示「库里未归类」的 chip，并在缺口状态下 chip 栏为空但有横幅说明，不出现「全都消失了却没有任何解释」的情况。

## 5. 验证与收尾

- [x] 5.1 用 `tools/rise_publish.py` 生成两天三材料的真实载荷，核对 base64 长度（预期 140 字符）与解码结果逐字一致。
- [x] 5.2 在本地 `serve.py` 下打开页面，验证三个 DoH 端点各自可用且解码结果一致；人为让前两个端点失败，确认降级到第三个仍然成功。
- [x] 5.3 在浏览器中把系统时间或注入的当前时间改到「记录中没有的日期」，确认**页面顶部**出现「暂时无法获取涨价信息」横幅且涨价数为 0；刷新后仍保持该状态；确认桌面与窄屏（≈375px）下横幅都不溢出。
- [x] 5.4 手工点选材料后刷新，确认手动选择保留；把注入日期加一天后刷新，确认自动回到远端数据。
- [x] 5.5 用 `file://` 双击打开，确认无网络请求、无未捕获异常、页面行为与当前版本一致。
- [x] 5.6 在阿里云控制台新建 `shop-daily-rise.azurpromilia.gakutada.cn` 的 TXT 记录并写入真实载荷，等待 TTL 生效后确认线上页面自动生效。
- [x] 5.7 更新 `README.md` 的运维说明：每两天更新一次记录、TTL 10 分钟、缺口期表现、`--dry-run` 与 `tools/out/` 留档的用法，并记录「分布走人工粘贴、自动化写入留作后续」的现状。
- [x] 5.8 清理探索阶段遗留的临时文件：删除 `_tmp_probe/`、`_tmp_pp/`、`openspec/changes/_probe/`。
