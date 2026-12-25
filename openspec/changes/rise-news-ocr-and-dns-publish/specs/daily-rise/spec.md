## ADDED Requirements

### Requirement: 发布脚本从新闻截图 OCR 读取涨价材料

发布脚本 MUST 支持 `--shot <png>` 参数（可重复出现）从游戏内新闻面板截图直接读取涨价材料，MUST NOT 要求人工先把材料名抄进 `--today` / `--tomorrow`。

识别 MUST 分两步：先按版面识别行文本，再按橙色高亮定位每条新闻里被标记的涨价材料。高亮判定阈值 MUST 满足 `R > 175` 且 `R - G > 45` 且 `R - B > 55`。

高亮区间 MUST 映射回该行 OCR 文本的字符区间后取子串，MUST NOT 直接把裁剪出的小图单独送 OCR。

OCR 读出的名字 MUST 走与 `--today` / `--tomorrow` 完全相同的合法名校验（家族名 + 大类名，集合由数据派生）；校验不通过 MUST 拒绝生成并列出近似候选。

OCR 结果在进入该校验之前 MUST 先做一次「唯一前缀补全」：若某个候选名恰好是合法名集合中唯一一个名字的前缀（如 `石` → `石材`、`木` → `木材`），脚本 MUST 自动补全并打印补全提示；匹配到多个或零个时 MUST NOT 猜测。

#### Scenario: 从截图中读出今日与明日行情

- **WHEN** 以 `--shot _shot/rise.png` 运行，该图含「今日新闻：…「丰盈玉米」「水灵瓜」…」与「明日预告：…「脆心红萝」「派派」…」
- **THEN** 当日材料 MUST 识别为 `丰盈玉米`、`水灵瓜`，次日材料 MUST 识别为 `脆心红萝`、`派派`
- **AND** 这四个名字 MUST 通过合法名校验并参与后续 base64 编码

#### Scenario: 高亮与正文的像素差异

- **WHEN** 对同一行取高亮文字与普通正文的像素均值
- **THEN** 高亮文字 MUST 明显偏橙（实测均值 ≈ RGB(216, 146, 95)），正文 ≈ RGB(158, 153, 143)，背景 ≈ RGB(233, 230, 225)
- **AND** 上述阈值 MUST 只命中高亮文字，不命中正文或背景

#### Scenario: 单字大类名按唯一前缀补全

- **WHEN** 截图中的高亮片段只有一个字，如「『石』加工的商品」「『木』做的商品」
- **THEN** 脚本 MUST 从整行文本里截出该单字（`石`、`木`）作为候选名
- **AND** 当该候选名是合法名集合中**恰好一个**名字的前缀时（`石` → `石材`、`木` → `木材`），脚本 MUST 自动补全为该全名并打印补全提示
- **AND** 当候选名匹配到多个合法名或匹配不到任何合法名时，脚本 MUST 拒绝并列出候选，MUST NOT 猜测

#### Scenario: 裁剪小图单独识别不可靠

- **WHEN** 把高亮片段单独裁剪并放大后直接送 OCR
- **THEN** 实测结果不稳定（「丰盈玉米」被切成 `玉米！`、`石` 被切成 `[石]`）
- **AND** 因此实现 MUST 采用整行识别 + 区间截取，MUST NOT 采用裁剪小图直识

#### Scenario: 截图里没有可识别的高亮

- **WHEN** `--shot` 指向的图片没有任何橙色高亮像素
- **THEN** 脚本 MUST 报错说明「未在截图中找到涨价材料高亮」并退出非零
- **AND** MUST NOT 生成空载荷或写入空数组

### Requirement: 新闻截图按标题分拣今日与明日

脚本 MUST 用「今日新闻 / 明日预告」标题把识别到的新闻行分到当日与次日两个分组。

标题缺失时 MUST 把全部材料归入当日并给出明确警告，MUST NOT 静默丢弃材料。

脚本 MUST 提供 `--ocr-debug` 打印每行的 OCR 文本、高亮区间与置信度，供人工在写 DNS 之前复核。

#### Scenario: 标题缺失时回落当日并告警

- **WHEN** 截图中只有新闻正文，没有「今日新闻 / 明日预告」标题
- **THEN** 脚本 MUST 把全部识别到的材料归入当日
- **AND** MUST 打印警告说明「未找到日期标题，全部材料按今日处理」

#### Scenario: 调试输出可复核

- **WHEN** 以 `--ocr-debug` 运行
- **THEN** 脚本 MUST 逐行打印 OCR 文本、高亮区间（字符下标）与置信度
- **AND** MUST NOT 因为调试输出而改变最终载荷内容

### Requirement: 发布脚本经阿里云 DNS OpenAPI 自动写入 TXT 记录

发布脚本 MUST 支持 `--publish` 显式开关，在生成并校验记录值之后调用阿里云 DNS OpenAPI 自动写入 `shop-daily-rise` 这条 TXT 记录；未指定 `--publish` 时 MUST NOT 发起任何网络写请求。

`--publish` MUST 与 `--dry-run` 互斥：两者同时出现时脚本 MUST 拒绝运行。

写入流程 MUST 为：`DescribeDomainRecords` 按记录名与 `TXT` 类型查询既有记录；存在则 `UpdateDomainRecord`，不存在则 `AddDomainRecord`。`RR` 与 `DomainName` MUST 由记录名与配置的云解析域名 `rise.zone` 拆分（当前 `shop-daily-rise.azurpromilia.gakutada.cn` + `gakutada.cn` → `RR=shop-daily-rise.azurpromilia` / `DomainName=gakutada.cn`），MUST NOT 写死；记录名不在 `zone` 下时 MUST 拒绝运行，MUST 只写配置里这一条记录。

#### Scenario: 首次创建记录

- **WHEN** 以 `--publish` 运行，且 `DescribeDomainRecords` 未查到该记录名的 TXT 记录
- **THEN** 脚本 MUST 调用 `AddDomainRecord` 创建记录
- **AND** 创建后 MUST 用 DoH 回读并确认值与写入值一致

#### Scenario: 更新已有记录

- **WHEN** 以 `--publish` 运行，且已存在同名 TXT 记录（如 `RecordId=123456`）
- **THEN** 脚本 MUST 调用 `UpdateDomainRecord` 更新该记录的 `Value`
- **AND** MUST NOT 新建第二条同名记录

#### Scenario: 干跑与发布互斥

- **WHEN** 同时指定 `--dry-run` 与 `--publish`
- **THEN** 脚本 MUST 拒绝运行并说明两者语义冲突

### Requirement: 发布脚本凭据只从环境变量读取

凭据 MUST 只从环境变量读取：`ALIYUN_ACCESS_KEY` 与 `ALIYUN_ACCESS_SECRET`。

脚本 MUST NOT 接受命令行明文凭据，MUST NOT 把凭据写进留档文件，MUST NOT 在日志、异常或调试输出中回显凭据值。

凭据缺失时 MUST 明确报出缺少哪个环境变量并退出非零，且 MUST NOT 发起任何 API 请求。

#### Scenario: 凭据缺失

- **WHEN** 以 `--publish` 运行但未设置 `ALIYUN_ACCESS_SECRET`
- **THEN** 脚本 MUST 退出非零并提示缺少 `ALIYUN_ACCESS_SECRET`
- **AND** MUST NOT 发起任何 API 请求，MUST NOT 打印 `ALIYUN_ACCESS_KEY` 的值

#### Scenario: 留档不含凭据

- **WHEN** 以 `--publish` 成功写入并生成留档文件
- **THEN** 留档文件 MUST 只含时间、记录名、base64 值与解码明文
- **AND** MUST NOT 出现 `ALIYUN_ACCESS_KEY` 或 `ALIYUN_ACCESS_SECRET` 的任何内容

### Requirement: 阿里云 RPC 签名可通过官方测试向量验证

签名 MUST 遵循阿里云 RPC 风格：参数按字典序排序，percent-encode 用 RFC 3986（仅保留 `A-Z a-z 0-9 - _ . ~`），`StringToSign = GET&%2F&<encoded canonical query>`，用 `HMAC-SHA1` 以 `<secret>&` 为密钥后 base64。

实现 MUST 通过官方文档测试向量自检：参数 `AccessKeyId=testid`、`Action=DescribeRegions`、`Format=XML`、`SignatureMethod=HMAC-SHA1`、`SignatureNonce=3ee8c1b8-83d3-44af-a94f-4e0ad82fd6cf`、`SignatureVersion=1.0`、`Timestamp=2016-02-23T12:46:24Z`、`Version=2014-05-26`，secret `testsecret` 时签名 MUST 等于 `OLeaidS1JvxuMvnyHOwuJ+uX5qY=`。

#### Scenario: 测试向量匹配

- **WHEN** 用上述参数与 secret 调用签名函数
- **THEN** 返回值 MUST 等于 `OLeaidS1JvxuMvnyHOwuJ+uX5qY=`
- **AND** 该断言 MUST 作为脚本自检的一部分可离线运行，不发起网络请求

### Requirement: 写入后用 DoH 回读校验

写入完成后 MUST 用 DoH 回读该记录并与本次写入的值逐字节比对。

不一致时 MUST 报告「写入已提交但回读不一致」并给出两个值，MUST NOT 静默成功。报告 MUST 说明 TTL 生效存在延迟（当前 TTL 600 秒），因此回读不一致可能是缓存尚未过期。

#### Scenario: 回读一致

- **WHEN** 写入成功且 DoH 回读的值与写入值相同
- **THEN** 脚本 MUST 输出成功提示并退出零

#### Scenario: 回读不一致

- **WHEN** 写入成功但 DoH 回读的值仍是旧值（TTL 未过期）
- **THEN** 脚本 MUST 同时打印写入值与回读值，并提示可能需等待 TTL 过期
- **AND** MUST NOT 报告为完全成功

### Requirement: 发布脚本对短名输入做唯一前缀补全

发布脚本 MUST 对 `--today`、`--tomorrow`、`--from-file`、`--shot` 读到的每个名字做唯一前缀补全：若该词是合法名集合中某一个名字的真前缀且只命中这一个，MUST 自动替换为该全名并打印补全提示（如 `石` → `石材`、`木` → `木材`、`矿` → `矿物`）。

补全 MUST 只作用于输入；历史表与 DNS 载荷里 MUST 写规范全名。已经是合法全名的名字 MUST 保持不变；匹配到零个或多个候选时 MUST NOT 猜测，MUST 交给合法名校验报错并列出候选。

#### Scenario: 手工短名输入同样自动映射

- **WHEN** 以 `--today 石,木,矿 --dry-run` 运行
- **THEN** 脚本分别打印 `[补全] 「石」→「石材」`、`[补全] 「木」→「木材」`、`[补全] 「矿」→「矿物」`
- **AND** 载荷的日期数组里是 `石材`、`木材`、`矿物`

#### Scenario: 歧义前缀不猜

- **WHEN** 输入的词同时命中多个合法名（如 `金`）
- **THEN** 脚本 MUST NOT 替换，校验失败并列出近似候选

### Requirement: 涨价传导终点扩展为木炭与盐

引擎 MUST 在 `assets/engine.js` 顶部的 `RISE_STOP_ITEMS` 中同时包含 `木炭` 与 `盐`。清单内物品自身 MUST 仍按涨价计算（↑ 标识与售价加成保留，售价按 `ceil(原价 × (1 + 倍率))` 计算，成本仍按涨后价计入下游），但它作为原料时 MUST NOT 向使用它的产物提供任何涨价命中。

`盐` 属于此清单的依据是：盐是磨坊产出的料理半成品（`category=半成品`、`station=磨坊`），游戏内公告的「石」指石材这类被加工成砖与摆件的材料，而盐的配方「尘石 ×3」只是取材巧合，MUST NOT 因此把石材的涨价带进烹饪料理。

该清单 MUST 继续放在引擎代码里，MUST NOT 依赖 `data/items.csv` 的额外列：采集流水线 `tools/apply_live.py` 按固定列清单重写该 CSV，新增列会被静默抹掉。

#### Scenario: 石材涨价不再波及烹饪区

- **WHEN** 当日涨价名单为 `["石材"]`（或 `["尘石"]`）
- **THEN** `Engine.recommend(model, { entries: ['石材'] })` 的烹饪区 MUST 为空（`cook.hasAny === false`）
- **AND** 制造区 MUST 呈现 坚岩 与 尘石 两个子栏下的手工工艺品（彩窗装饰、新芽塔香、古力炉、雕花首饰盒、迷你狼神石俑）
- **AND** 红茄烘蛋、茄红肉丸、卷卷蛋饼、滋滋盐焗肉 MUST NOT 出现在推荐看板中

#### Scenario: 盐自身仍随尘石涨价

- **WHEN** 当日涨价名单为 `["石材"]`，倍率 35%
- **THEN** `盐` MUST 仍显示 ↑ 并按其涨后成本计价（尘石 1 → 2，盐成本 3×2 = 6）
- **AND** 使用盐的料理（如 臻品红茄烘蛋）MUST NOT 因盐而标涨，其 `risen` MUST 为空

#### Scenario: 坚岩涨价时烹饪区仍为空

- **WHEN** 当日涨价名单为 `["坚岩"]`
- **THEN** 烹饪区 MUST 为空，制造区 MUST 呈现彩窗装饰、新芽塔香、古力炉

#### Scenario: 木材涨价时木炭口径不变

- **WHEN** 当日涨价名单为 `["木材"]`
- **THEN** 木炭 MUST 仍自身标涨且不向四种矿物锭传导
- **AND** 新增的盐 MUST NOT 改变木材链上的任何既有结果
