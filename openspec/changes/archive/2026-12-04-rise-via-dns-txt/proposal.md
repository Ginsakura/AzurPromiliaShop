## Why

「涨价材料」目前完全靠人工点选（`app.js` 的 chip 栏 + `data/config.json` 的 `defaultRisenGroups` 与两个预设），每天游戏内行情变化后必须手工重选一次，否则所有利润比都基于过期行情。这个项目本身没有后端，前端在静态托管或 `file://` 双击场景下拿不到任何实时数据，因此不能靠加接口解决。

已实测确认一条无需服务器、无需备案、延迟极低的分发通道：把当日与次日行情编码为 base64 写进阿里云 DNS 的 TXT 记录，前端通过 DNS-over-HTTPS 直接读取。实测 TXT 读取中位延迟 17ms（本机），显著快于 jsDelivr（169ms）与 raw.githubusercontent（101ms）；两天三材料的载荷仅 140 个 base64 字符，远低于官方 512 字符上限。现在做的价值在于：把「每天手点一次」降为「每两天改一条 DNS 记录」，且改完之后所有用户刷新即生效，无需重新部署站点。

## What Changes

- **新增** DNS 行情分发契约：TXT 记录 `shop-daily-rise.azurpromilia.gakutada.cn` 存放 base64(UTF-8 JSON)，键为 `YYYYMMDD`（UTC+8），值为当日涨价材料名数组；只写今天与明天两个键。
- **新增** 前端 DoH 拉取与解析层：按阿里云 DoH 读取 TXT，处理三家解析器不一致的外层引号格式，base64 解码后按 UTC+8 当日取键。
- **新增** 三种取数状态与降级：命中当日键、记录存在但缺当日键（在页面顶部显示「暂时无法获取涨价信息」横幅且不显示任何涨价）、拉取失败（保留本地状态并提示异常）。横幅放在页面顶部而非面板内，因为缺口期间整页的利润与份额数字都建立在「无涨价」前提上，提示必须先于数字被看到。
- **新增** 手动模式与跨天归位：用户手动点选后进入 `manual`，仅在当天有效；跨天后自动回到远端数据，避免昨天的手动选择永久压制自动更新。
- **修改** `state` 持久化结构：新增 `risenSource`（`remote` / `remote-empty` / `manual` / `local`）与 `risenDate`（这批选择所属的 UTC+8 日期）。
- **修改** `data/config.json` 与 `build.py`：新增 `rise` 配置块（记录域名、DoH 端点列表、刷新间隔），透传到 `payload.config.rise`。
- **新增** 发布脚本 `tools/rise_publish.py`：读入当日/次日材料名，校验名字合法性、日期格式与 base64 长度，输出可直接粘贴到阿里云控制台的记录值，支持 `--dry-run`；非干跑时把载荷与明文留档到 `tools/out/rise-*.txt`，作为 DNS 记录被覆盖后唯一的回查依据。写入 DNS 仍由人工完成，脚本不调用阿里云 OpenAPI。
- **不涉及** CNAME 方案：早期实验用的 `shop-daily-appreciate.cname` 与 `shop-daily-appreciate.txt` 两条记录不再被引用（TXT 记录名改为 `shop-daily-rise`）。

## Capabilities

### New Capabilities
- `daily-rise`: 每日涨价行情经 DNS TXT 记录分发，以及前端按 UTC+8 当日选取、缺失与失败降级、手动模式跨天归位的完整行为约定。

### Modified Capabilities
- 无。现有 `star-filter` 能力的筛选语义不受影响。

## Impact

- 受影响代码：`assets/app.js`（启动流程、状态结构、涨价材料面板、渲染入口）、`assets/style.css`（行情横幅样式）、`index.html`（横幅挂载点）、`build.py`（config 透传）、`data/config.json`（新增 `rise` 块）。
- 新增依赖：无。使用浏览器原生 `fetch`、`atob`、`TextDecoder`，不引入第三方库。
- 外部依赖：阿里云公网权威解析的 TXT 记录与 DoH 服务；域名 `gakutada.cn` 的现有套餐（最小 TTL 600 秒）。
- 现有行为变化：打开页面后默认的涨价材料将由远端数据决定，而非固定为 `config.json` 的 `defaultRisenGroups`；当远端明确缺当日数据时，页面会显示空行情并给出横幅提示。
- 运维流程变化：每两天需更新一次 TXT 记录，步骤是「跑脚本 → 复制值 → 粘到阿里云控制台」；更新后最长 10 分钟（TTL）才全网生效。自动写入（OpenAPI）与截图 OCR 辅助都不在本轮范围。
- 兼容性：`file://` 双击打开时跳过远端拉取，行为与现状一致。
