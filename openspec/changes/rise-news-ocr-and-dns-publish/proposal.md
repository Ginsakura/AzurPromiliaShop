## Why

每日行情目前有两条硬伤，都在「更新行情」这条链路上：

1. **归类错误让「石材」污染了烹饪区**。游戏公告里的涨价条目是「石」——指石材这类被加工成砖与摆件的材料；但数据里 `盐` 的配方是「尘石 ×3」（已核对官方 Wiki：磨坊产出，材料 尘石 ×3），于是涨价沿 尘石 → 盐 → 料理 一路传导。勾「石材」时烹饪区凭空出现 4 道料理（红茄烘蛋 / 茄红肉丸 / 卷卷蛋饼 / 滋滋盐焗肉），把「石材」表现成了一个跨烹饪与制造的大类。盐是磨坊产出的料理半成品，不属于石材分类，不该把石材的涨价带进烹饪区。项目里已有同类先例：`木炭` 在 `RISE_STOP_ITEMS` 中「自身随涨、不向下游传导」，盐应按同一口径处理。
2. **更新行情要人肉搬运三次**。作者每天要（a）看游戏内新闻截图、（b）把涨价材料名手抄进 `--today/--tomorrow`、（c）把脚本打印的 base64 粘贴进阿里云 DNS 控制台。三处都能出错，而 `--from-file` 的注释写着「为后续 OCR 预留」——预留到现在还没落地；`README.md` 也明确写着「自动化写入（OpenAPI）留作后续，需要 AccessKey 和一条常驻任务，这一版没做」。

本次变更把这条链路补完：用截图 OCR 直接读出新闻里的涨价材料，再用阿里云 DNS OpenAPI 直接写 TXT 记录，把人肉搬运压缩成一条命令。

## What Changes

**修改**

1. **盐成为涨价传导终点（BREAKING，行为变更）**：把 `盐` 加入 `assets/engine.js` 的 `RISE_STOP_ITEMS`（现有 `木炭`）。盐自身仍随尘石涨价（↑ 与售价加成保留、成本仍按涨后价计入），但作为原料时不再向下游料理传导涨价命中。结果：勾「石材」时烹饪区不再出现任何料理，石材只落在制造区。
2. **发布脚本增加截图 OCR 输入**：`tools/rise_publish.py` 新增 `--shot <png>`（可重复），自动识别游戏内「今日新闻 / 明日预告」面板，按**橙色高亮**定位涨价材料，输出可直接参与校验与编码的名字列表；新增 `--ocr-debug` 打印每个识别片段（行文本、高亮区间、置信度）便于人工复核。
3. **发布脚本增加阿里云 DNS 自动写入**：新增 `--publish`，用环境变量里的 AccessKey 调用阿里云 DNS OpenAPI（RPC 签名 HMAC-SHA1），自动查找并更新 `shop-daily-rise` 这条 TXT 记录，写完用 DoH 回读校验。默认仍然只打印、不联网，只有显式 `--publish` 才写。
4. **文案与文档同步**：`README.md`、`GROUPS.md`（由 `tools/gen_groups.py` 生成）、`openspec/specs/daily-rise/spec.md` 更新盐的终点口径与新的发布流程。

**不做**

1. 不引入阿里云官方 SDK：只需两个接口，自实现 RPC 签名可避免给这个零依赖仓库塞进一串传递依赖；签名算法已用官方文档的测试向量验证（`OLeaidS1JvxuMvnyHOwuJ+uX5qY=`）。
2. 不改 `data/items.csv` 里盐的 `category` / `group` / `station`：盐确实是磨坊产出的料理半成品，数据本身没错，错的是「涨价要不要穿透它」。
3. 不改前端 `assets/app.js` 与 `index.html`：烹饪区消失是引擎口径变化的结果，视图层无需特判。
4. 不做常驻定时任务、不接管系统计划任务；何时运行仍由人决定。

## Capabilities

### New Capabilities

无。本次变更完全落在既有 `daily-rise` 能力内。

### Modified Capabilities

- `daily-rise`: 涨价终点清单由「只含木炭」扩展为「木炭 + 盐」，并明确盐作为磨坊料理半成品不向烹饪下游传导；发布脚本的输入侧新增截图 OCR、输出侧新增阿里云 DNS 自动写入与写后 DoH 回读校验，同时保留人工粘贴这条兜底路径。

## Impact

- **前端引擎**：`assets/engine.js` 顶部 `RISE_STOP_ITEMS` 加一项。`model.compute()` 与 `Engine.recommend()` 的代码逻辑不变，仅数据口径变化。
- **发布脚本**：`tools/rise_publish.py` 新增 OCR 与 DNS 两个模块（同文件内函数段，保持单文件可复制执行），新增环境变量 `ALIYUN_ACCESS_KEY` / `ALIYUN_ACCESS_SECRET`。
- **依赖**：OCR 复用仓库已有的 `requirements-tools.txt`（RapidOCR + OpenCV + Pillow + numpy），不新增第三方包；DNS 写入只用标准库 `urllib` / `hmac` / `hashlib`。
- **测试**：`tools/test_engine.js` 增加盐终点断言与「石材不再进烹饪区」断言；`tools/rise_publish.py` 增加签名向量自检与 OCR 解析的离线用例（用 `_shot/rise.png` 作为固定样本）。
- **文档**：`README.md` 每日行情章节、`GROUPS.md` 复核提示。
- **兼容性**：未设 `--publish` 时脚本行为与现在一致（只打印 + 留档），老用法不受影响；`--today` / `--tomorrow` / `--from-file` 全部保留。
- **安全**：AccessKey 只从环境变量读取，不写进任何文件、不进留档、不回显；`--publish` 是显式开关，默认不联网。
