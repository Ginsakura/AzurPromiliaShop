## 1. 盐成为涨价传导终点

- [x] 1.1 `assets/engine.js` 顶部 `RISE_STOP_ITEMS` 由 `['木炭']` 改为 `['木炭', '盐']`，并补一行注释说明盐的依据（磨坊料理半成品，配方尘石×3 只是取材巧合，游戏公告「石」指石材加工品）
- [x] 1.2 跑 `node tools/test_engine.js`，确认既有 95 条断言零回归
- [x] 1.3 `tools/test_engine.js` 新增断言：`entries: ['石材']` 时 `rec.cook.hasAny === false` 且 `rec.craft.hasAny === true`
- [x] 1.4 `tools/test_engine.js` 新增断言：`entries: ['石材']` 时推荐看板不出现红茄烘蛋 / 茄红肉丸 / 卷卷蛋饼 / 滋滋盐焗肉
- [x] 1.5 `tools/test_engine.js` 新增断言：`entries: ['石材']` 时盐自身仍 `risen` 非空、成本为 6（尘石 1→2 ×3）
- [x] 1.6 `tools/test_engine.js` 新增断言：`entries: ['石材']` 时臻品红茄烘蛋的 `risen` 为空
- [x] 1.7 `tools/test_engine.js` 新增断言：`entries: ['坚岩']` 时 `cook.hasAny === false`，制造区含彩窗装饰 / 新芽塔香 / 古力炉
- [x] 1.8 `tools/test_engine.js` 新增断言：`entries: ['木材']` 时木炭仍标涨且矿物锭不涨（回归保护，确认加盐未破坏木炭口径）

## 2. 发布脚本：截图 OCR

- [x] 2.1 `tools/rise_publish.py` 新增颜色掩码函数：`R > 175 and R - G > 45 and R - B > 55`，返回布尔掩码
- [x] 2.2 新增行带聚类：按 y 聚类（间隙 ≤ 4px 归同一行），行带内按 x 间隙（≤ 6px）切高亮段
- [x] 2.3 新增整行 OCR：行带上下各留 6–8px 裁剪整行，放大 4× 送 RapidOCR，还原坐标到原图
- [x] 2.4 新增高亮区间映射：`(x - 行框左) / (行框宽 / 字符数)` 映射成字符下标，截取子串
- [x] 2.5 新增标点清洗：去掉 `「」『』！，。、：；` 等，得到候选材料名
- [x] 2.6 新增标题分拣：识别「今日新闻」「明日预告」标题行，把其后新闻行分到今日 / 明日；标题缺失时全部归今日并打印警告
- [x] 2.7 新增 `--shot PATH`（可重复），读入的图片逐个 OCR，结果合并进 `today` / `tomorrow`
- [x] 2.8 新增 `--ocr-debug`，逐行打印 OCR 文本、高亮区间下标与置信度
- [x] 2.9 OCR 结果复用既有 `check_names()` 校验；失败时按现有格式报错并给近似候选
- [x] 2.10 截图无任何高亮时 `fail()` 报「未在截图中找到涨价材料高亮」，不生成空载荷
- [x] 2.11 缺依赖（`rapidocr_onnxruntime` / `PIL`）时给出可执行的安装提示，不抛裸 ImportError

## 3. 发布脚本：阿里云 DNS 自动写入

- [x] 3.1 实现 RFC 3986 percent-encode（仅保留 `A-Z a-z 0-9 - _ . ~`）
- [x] 3.2 实现 RPC 签名：参数排序 → canonical query → `GET&%2F&` → HMAC-SHA1(`secret + '&'`) → base64
- [x] 3.3 新增 `--self-test`：断言官方测试向量签名等于 `OLeaidS1JvxuMvnyHOwuJ+uX5qY=`，并跑一遍 `_shot/rise.png` 的 OCR 样本断言，全程不联网、不写文件
- [x] 3.4 新增凭据读取：`ALIYUN_ACCESS_KEY` / `ALIYUN_ACCESS_SECRET`，缺失时报出具体变量名并退出非零，不打印密钥值
- [x] 3.5 新增 `DescribeDomainRecords` 调用：按 `DomainName` + `RRKeyWord` + `Type=TXT` 查询既有记录
- [x] 3.6 新增 `AddDomainRecord` / `UpdateDomainRecord`：查到则更新、未查到则新增；`RR` 与 `DomainName` 由记录名 + `rise.zone` 拆分（`shop-daily-rise.azurpromilia` / `gakutada.cn`），不写死
- [x] 3.7 新增 `--publish` 开关：仅在显式指定时联网写入；未指定时不发起任何网络写请求
- [x] 3.8 `--publish` 与 `--dry-run` 互斥，同时出现时 `fail()`
- [x] 3.9 写入后用 DoH 回读比对：一致则成功退出零；不一致则同时打印两个值并提示 TTL 600 秒延迟，以警告形式退出
- [x] 3.10 确认留档文件（`tools/out/rise-*.txt`）不含任何凭据内容

## 4. 文档与数据同步

- [x] 4.1 `README.md` 每日行情章节：补 `--shot` / `--ocr-debug` / `--publish` / `--self-test` 用法与凭据环境变量说明
- [x] 4.2 `README.md` 涨价终点段落：由「目前只有木炭」改为「木炭与盐」，并写明盐的依据
- [x] 4.3 `tools/gen_groups.py` 第 236 行关于盐的复核提示更新为「盐是涨价传导终点，不把石材涨价带进烹饪区」
- [x] 4.4 重跑 `python tools/gen_groups.py` 刷新 `GROUPS.md` 与 `groups-review.csv`
- [x] 4.5 `openspec/specs/daily-rise/spec.md` 中「涨价终点清单当前只含木炭」的表述同步为「木炭与盐」（在归档时由 delta 合并，此处仅确认 delta 已覆盖）

## 5. 验证与收尾

- [x] 5.1 跑 `node tools/test_engine.js`，全部断言通过
- [x] 5.2 跑 `.venv/Scripts/python tools/rise_publish.py --self-test`，签名向量与 OCR 样本均通过
- [x] 5.3 跑 `--shot _shot/rise.png --dry-run`，确认读出 丰盈玉米 / 水灵瓜 与 脆心红萝 / 派派，且不写留档
- [x] 5.4 跑 `--shot _shot/rise.png --ocr-debug --dry-run`，确认调试输出包含每行文本、下标与置信度
- [x] 5.5 跑不带任何新参数的旧命令，确认行为与变更前完全一致（只打印 + 留档）
- [x] 5.6 跑 `--publish --dry-run`，确认被拒绝并说明语义冲突
- [x] 5.7 未设凭据时跑 `--publish`，确认报出缺少的环境变量名且不发起请求
- [x] 5.8 浏览器验证（`file://` 直开）：只勾「石材」，烹饪区隐藏、制造区显示 5 族；再勾「木材」，确认木炭口径未变
- [x] 5.9 跑 `openspec validate rise-news-ocr-and-dns-publish --strict`，通过
- [x] 5.10 清理 `_collect/proto/tmp_*.py`、`_collect/proto/tmp_*.js` 与 `_shot/_*.png` 等临时探测文件

## 6. 输入短名自动映射

- [x] 6.1 `tools/rise_publish.py` 把唯一前缀补全从 `--shot` 专用提升到全部输入来源（`--today` / `--tomorrow` / `--from-file` / `--shot`）：`石`→`石材`、`木`→`木材`、`矿`→`矿物`
- [x] 6.2 `--self-test` 增加短名补全断言：三个映射、全名不变、多义前缀不猜
- [x] 6.3 同步 README 与 `openspec/specs/daily-rise/spec.md`
- [x] 6.4 实测 `--today "石,木,矿" --dry-run`、`--tomorrow "新月薯,糖心包菜,矿" --dry-run`、`--from-file`（短名）均映射成功，歧义输入 `金` 被拒并给候选
