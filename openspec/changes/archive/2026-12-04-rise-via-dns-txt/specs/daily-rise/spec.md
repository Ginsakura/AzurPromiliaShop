## ADDED Requirements

### Requirement: TXT 记录承载当日与次日行情

系统 MUST 使用单条 DNS TXT 记录承载每日涨价行情，记录名为 `shop-daily-rise.azurpromilia.gakutada.cn`。记录值 MUST 为「UTF-8 编码的 JSON 文本」再做 base64（标准字母表、带 `=` 填充），解码后的 JSON MUST 是以 `YYYYMMDD` 为键、以涨价材料名数组为值的对象。键的日期语义 MUST 按 UTC+8 计算。

系统 MUST 只写入当日与次日两个键，MUST NOT 写入更远的日期，因为前端只消费这两天。每个日期的值 MUST 只包含 `data/items.csv` 中真实存在的原材料家族名（67 个）或大类名（11 个）之一，两类名字共用同一命名空间且实测无重叠。

#### Scenario: 记录内容可被解码为当日与次日行情

- **WHEN** 记录值为 `eyIyMDI2MTIwMSI6WyLns5blv4PljIXoj5wiLCLph5HmspnljZfnk5wiLCLnn7/niakiXSwiMjAyNjEyMDIiOlsi6YeR6bqmIiwi5Liw55uI546J57GzIiwi5aWH5rOi57Sg5p2QIl19`
- **THEN** base64 解码并按 UTF-8 解释后得到 `{"20261201":["糖心包菜","金沙南瓜","矿物"],"20261202":["金麦","丰盈玉米","奇波素材"]}`
- **AND** 这个载荷的 base64 长度为 140 字符，未超过官方 512 字符上限

#### Scenario: 家族名与大类名混写

- **WHEN** 某日的数组同时包含家族名「糖心包菜」与大类名「矿物」
- **THEN** 前端把「糖心包菜」解析为 1 个家族涨价，「矿物」解析为其下 9 个家族整体涨价
- **AND** 两者互不干扰，因为家族名集合与大类名集合的交集为空

#### Scenario: 载荷接近上限时的容量边界

- **WHEN** 某日固定写入三种材料，需要连续写多天
- **THEN** 两天为 140 字符、五天为 348 字符、七天为 488 字符，均可用
- **AND** 第八天为 556 字符，超过 512 上限，写入前 MUST 被拒绝

### Requirement: 前端经 DoH 读取并解析 TXT 记录

前端 MUST 通过 DNS-over-HTTPS 读取该 TXT 记录，端点 MUST 按配置顺序尝试 `https://dns.alidns.com/resolve`、`https://cloudflare-dns.com/dns-query`、`https://dns.google/resolve`，任一成功即停止尝试。向 Cloudflare 与 Google 端点请求时 MUST 携带请求头 `accept: application/dns-json`。

解析流程 MUST 按以下顺序执行，且每一步都是硬前提：

1. 从 `Answer` 中筛选 `type === 16` 的记录，把它们的 `data` 按出现顺序拼接。
2. 判断拼接结果的首字符是否为 `"`。若不为 `"`，直接作为记录值使用（Google 端点返回裸值）。
3. 若首字符为 `"`，用 `/"((?:[^"\\]|\\.)*)"/g` 分段提取每一段，逐段去掉外层引号、把 `\\"` 还原为 `"`、把 `\\\\` 还原为 `\\`，再按顺序无分隔符拼接（阿里云与 Cloudflare 端点返回带外层引号且内部转义的字符串）。
4. 对得到的记录值执行 base64 解码，再按 UTF-8 解码为 JSON 文本，最后 `JSON.parse`。

前端 MUST NOT 无条件按 `"..."` 分段，因为那样在 Google 端点会得到 `SyntaxError: Unexpected non-whitespace character after JSON`。前端 MUST NOT 跳过剥引号这一步，因为 base64 字符串带上外层引号会导致解码直接失败。

#### Scenario: 阿里云端点返回带引号的值

- **WHEN** `dns.alidns.com` 返回 `data` 为 `"\"eyIyMDI2MTIwMSI6..."` 形态（外层引号 + 内部引号转义）
- **THEN** 前端剥掉外层引号并还原转义，得到纯净 base64 字符串后成功解码

#### Scenario: Google 端点返回裸值

- **WHEN** `dns.google` 返回的 `data` 首字符不是 `"`
- **THEN** 前端跳过分段逻辑直接使用该值，解码结果与阿里云端点一致

#### Scenario: 记录被拆成多段

- **WHEN** 记录值超过单段长度而被 DNS 拆成多段（实测 272 字符的记录被拆为 246+21）
- **THEN** 前端按顺序无分隔符拼接所有段后解码，结果完整
- **AND** 在当前 140–500 字符的实际载荷下通常不会触发拆段，但实现 MUST 支持

#### Scenario: 全部端点都失败

- **WHEN** 三个 DoH 端点全部请求失败或超时
- **THEN** 前端 MUST 进入「拉取失败」降级状态，保留本地已有的涨价选择，并在界面提示行情数据获取异常

### Requirement: 按 UTC+8 当日选取并渲染

前端 MUST 以 UTC+8（`Asia/Shanghai`）为时间基准计算「今天」的 `YYYYMMDD` 键，MUST NOT 使用浏览器本地时区以外的解释方式，也 MUST NOT 依赖浏览器时区是否恰好为 UTC+8。

当前时间 MUST 按 UTC+8 的 00:00:00 作为换日边界。命中当日键时，前端 MUST 用该数组整体替换当前涨价材料集合，并把状态标记为 `remote` 并记录 `risenDate` 为该键值。未命中但记录中有次日的键时，前端 MUST 只用当日键决定涨价，MUST NOT 提前启用次日数据。

#### Scenario: 命中当日键

- **WHEN** UTC+8 当前日期为 20261201，且记录中包含键 `20261201`
- **THEN** 涨价材料被设置为该键对应的数组，界面正常显示这批材料及其下游商品的涨价

#### Scenario: 浏览器时区不是 UTC+8

- **WHEN** 用户浏览器的本地时区为 UTC-5，当地时间为 2026-11-30 20:00
- **THEN** 前端仍按 UTC+8 判定为 20261201，取 `20261201` 键的数据
- **AND** 不因为浏览器时区而取到 `20261130`

#### Scenario: 记录中含次日键但当日未到

- **WHEN** 记录同时包含 `20261201` 与 `20261202`，当前为 20261201
- **THEN** 界面只应用 `20261201` 的材料，`20261202` 保持未生效

### Requirement: 缺失当日数据时明确降级

当 TXT 记录成功读取、但记录中不存在 UTC+8 当日的键时，前端 MUST 视为「行情缺失」：MUST 清空当前的涨价材料集合（显示为零涨价），MUST 在界面显示「暂时无法获取涨价信息」的警示横幅，MUST NOT 沿用上一次的涨价材料，也 MUST NOT 回退到 `config.json` 的 `defaultRisenGroups` 或历史预设。

该横幅 MUST 渲染在页面顶部的全局提示区，MUST NOT 只放在「涨价材料」面板内部。原因是缺口期间全页的利润与份额数字都建立在「无涨价」这一前提之上，用户可能从页面任何位置读到这些数字，提示必须先于数字被看到。

「行情缺失」MUST 被当作正常业务状态处理，MUST NOT 与「拉取失败」共用同一提示文案，因为两者的用户可执行动作不同：前者是作者尚未更新记录，后者是本机网络或端点异常。

清空动作 MUST 同时更新当前页面状态；刷新后会重新从 DNS 拉取，远端仍缺当日键时继续显示缺口横幅，MUST NOT 沿用上一批材料。

#### Scenario: 更新间隔造成的数据缺口

- **WHEN** 作者每两天更新一次记录，第 3 天的 UTC+8 00:00 至记录更新完成之前，记录里只剩 D1 与 D2 两个键
- **THEN** 前端在页面顶部显示「暂时无法获取涨价信息」横幅，所有商品的涨价加成保持为关闭状态
- **AND** 份额与利润比按无涨价口径计算，不出现基于过期行情的数字

#### Scenario: 缺口期间刷新页面

- **WHEN** 用户在缺口期间刷新页面
- **THEN** 页面重新拉取远端数据后仍显示横幅与零涨价状态（远端仍缺当日键），不出现基于旧材料的数字

#### Scenario: 记录更新后自动恢复

- **WHEN** 作者写入 `{D3, D4}` 并等待 TTL 生效后，用户刷新页面
- **THEN** 前端命中 `D3` 键，横幅消失，涨价材料按新数据渲染

### Requirement: 手动模式当日有效且跨天归位

用户手动点选或清除涨价材料时，前端 MUST 把状态标记为 `manual` 并记录 `risenDate` 为当前 UTC+8 日期。在 `manual` 且 `risenDate` 等于当前 UTC+8 日期的情况下，远端数据 MUST NOT 覆盖用户的手动选择。

当 `risenDate` 不等于当前 UTC+8 日期时，前端 MUST 放弃 `manual` 状态并重新按远端数据判定，MUST NOT 让昨天的手动选择永久压制后续的自动更新。

前端 MUST 提供一个显式的「重新拉取行情」入口，使用户可以在当天内主动放弃手动选择并回到远端数据。

#### Scenario: 当天手动选择不被覆盖

- **WHEN** 用户当天手动点选了「狼椒」并取消「新月薯」
- **THEN** 刷新页面后仍是用户的手动选择，远端数据不覆盖它

#### Scenario: 跨天后手动状态失效

- **WHEN** 用户在 20261201 手动选择过材料，随后在 20261202 打开页面
- **THEN** 前端判定 `risenDate` 已过期，放弃手动状态并应用 `20261202` 的远端数据

#### Scenario: 主动重新拉取

- **WHEN** 用户在手动状态下点击「重新拉取行情」
- **THEN** 前端清除 `manual` 标记并重新应用当日远端数据

### Requirement: 发布脚本校验写入内容

发布脚本 MUST 在生成记录值之前完成三项校验，任一项不通过 MUST 拒绝输出并给出可读的中文错误：材料名必须属于 67 个家族名或 11 个大类名之一、日期键必须是 8 位 `YYYYMMDD` 且默认为当前 UTC+8 日期、最终 base64 长度不得超过 512 字符。

名字校验失败时，脚本 MUST 列出与输入相近的合法候选（子串匹配或编辑距离），帮助定位是名字写错还是拼写变体。

脚本 MUST 支持 `--dry-run` 只输出将要写入的值而不产生任何写入，以便在改动 DNS 之前复核。

非 `--dry-run` 运行时，脚本 MUST 把本次生成的 base64 值与解码后的明文一并追加写入 `tools/out/rise-YYYYMMDD-HHMMSS.txt`。该留档是「DNS 记录被覆盖后旧值不可恢复」的唯一兜底，因此 MUST 在输出记录值之前完成写入。

#### Scenario: 名字写错被拒绝

- **WHEN** 输入「矿石」这个在数据中不存在的名字
- **THEN** 脚本拒绝生成，并提示合法候选「矿物」（大类）

#### Scenario: 超长被拒绝

- **WHEN** 生成的 base64 长度达到 556 字符
- **THEN** 脚本拒绝输出，并提示当前长度与 512 上限

#### Scenario: 干跑预览

- **WHEN** 以 `--dry-run` 运行
- **THEN** 脚本只打印将要写入的 base64 值与其长度，不产生任何文件也不提示写入

#### Scenario: 正式运行留下归档

- **WHEN** 不带 `--dry-run` 成功生成载荷
- **THEN** `tools/out/` 下新增一个带时间戳的文件，含 base64 值与解码明文
- **AND** 该目录已被 `.gitignore` 忽略，不会进入版本库

### Requirement: 本地直开时跳过远端拉取

当页面以 `file://` 协议打开时，前端 MUST 跳过 DoH 拉取，MUST 使用内嵌快照与本地状态渲染，MUST NOT 因跨域限制而在控制台抛出未捕获异常。该行为与当前 `boot()` 对 `api/data` 的处理保持一致。

#### Scenario: 双击打开 html

- **WHEN** 用户直接双击 `index.html`，`location.protocol` 为 `file:`
- **THEN** 页面正常渲染，不发起任何网络请求，不显示行情异常横幅
