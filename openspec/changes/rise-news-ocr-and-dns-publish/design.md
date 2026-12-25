## 背景

`tools/rise_publish.py` 目前只做三件事：校验材料名、编码成 base64、把值打印出来让人复制到阿里云 DNS 控制台。每日行情更新因此有三处人工环节，而 `--from-file` 的参数说明里写着「为后续 OCR 预留」，`README.md` 也把 OpenAPI 自动写入记为「留作后续」。本次变更把这两个预留落地。

同时存在一处归类口径问题：游戏内公告的涨价条目「石」指石材（尘石 / 坚岩）这类被加工成砖与摆件的材料，但盐的配方是「尘石 ×3」，于是石材的涨价沿 尘石 → 盐 → 料理 传导，勾「石材」时烹饪区凭空出现 4 道料理。盐是磨坊产出的料理半成品，不该把石材的涨价带进烹饪区。

### 实测事实（本次探测所得）

1. **盐的配方**：官方 Wiki（`ap-cbt3.csxylic.com/home/product/400701/`）明确 `盐` 为「关联建筑 磨坊，材料 尘石 ×3」；本地 `data/recipes.csv` 第 140 行一致。
2. **盐的归类**：`category=半成品`、`group=料理半成品`、`station=磨坊`、`tier=0`，与「石材」分类无关。
3. **当前错误表现**（只勾「石材」）：烹饪区出现红茄烘蛋 / 茄红肉丸 / 卷卷蛋饼 / 滋滋盐焗肉 4 族；制造区 5 族（彩窗装饰、新芽塔香、古力炉、雕花首饰盒、迷你狼神石俑）。预期应为烹饪区为空。
4. **新闻截图的颜色分布**（`_shot/rise.png`，519×159）：高亮文字核心像素均值 ≈ RGB(216, 146, 95)；普通正文 ≈ (158, 153, 143)；纸色背景 ≈ (233, 230, 225)。阈值 `R>175 && R-G>45 && R-B>55` 可干净切分。
5. **OCR 的两条路线实测**：
   - **整行识别**（裁剪整行 → 4× 放大 → RapidOCR）稳定：`菜园鲜摘：食材大采购！用丰盈玉米！「水灵瓜，做的产品统统涨价…` 置信度 0.95。
   - **高亮小图单独识别**（裁剪单个高亮段 → 8× 放大）不稳定：「丰盈玉米」被切成 `玉米！`，「石」被识别成 `[石]`，「木」识别成 `木！` 或 `r`。
   - **整行识别 + 高亮区间映射**可行：把高亮像素段的 x 范围按「行框宽度 ÷ 字符数」映射回 OCR 文本下标，实测得到 `丰盈玉米！`、`水灵瓜，`、`脆心红萝，`、`派派，`、`木！`，去掉标点后即为正确材料名。
6. **阿里云 RPC 签名**：用官方文档测试向量（`AccessKeyId=testid` / secret `testsecret` / `DescribeRegions`）算出 `OLeaidS1JvxuMvnyHOwuJ+uX5qY=`，与文档一致，自实现签名可行。
7. **当前 TXT 记录**（DoH 实测）：`dns.alidns.com` 与 `cloudflare-dns.com` 均返回单段带引号的 base64，TTL 600。

## 目标 / 非目标

**目标：**

1. 让「石材」这类材料性大类不再污染烹饪区：盐成为涨价传导终点。
2. `rise_publish.py --shot _shot/rise.png` 一步读出当日与次日涨价材料。
3. `rise_publish.py --publish` 一步写入阿里云 DNS，并回读校验。
4. 默认行为完全不变：不加 `--shot` / `--publish` 时仍是「校验 + 编码 + 留档 + 打印」。

**非目标：**

1. 不引入阿里云 SDK，不加任何第三方依赖。
2. 不修改盐的 `category` / `group` / `station`（数据是对的）。
3. 不改前端视图代码。
4. 不做定时任务调度。

## 关键决策

### 决策一：盐进 `RISE_STOP_ITEMS`，而不是改数据或改前端

**做法**：在 `assets/engine.js` 顶部把 `RISE_STOP_ITEMS` 从 `['木炭']` 改为 `['木炭', '盐']`。

**理由**：

- 盐的数据没错：它确实是磨坊产出的料理半成品。错的是「石材涨价要不要穿透盐传到料理」这个口径问题。
- 项目里已有同构先例：木炭「自身随涨、不向下游传导」，机制、实现、测试都在，直接复用零新增概念。
- 改数据（例如把盐移出料理半成品）会破坏成本链：料理确实要用盐，成本必须计入。
- 改前端（在视图层过滤烹饪区）等于把口径 bug 藏起来，利润榜仍然会显示被污染的涨价行。

**备选**：

- 把盐的 `category` 改成 `原材料`：会让盐从「磨坊产出」变成「市场原料」，星级推算、成本口径、`kind` 标签全部错位，否决。
- 给盐加一个 `riseStop` CSV 列：`tools/apply_live.py` 按固定列清单重写 CSV，新列会被静默抹掉（README 已记载这个坑），否决。

### 决策二：OCR 用「整行识别 + 高亮区间映射」，不用「高亮小图直识」

**做法**：

1. 用颜色阈值生成高亮掩码，按 y 聚类成行带，行带内按 x 间隙切成高亮段。
2. 每个行带裁剪整行（上下各留 6–8px），放大 4× 后送 RapidOCR 得到行文本与行框。
3. 把高亮段的 x 范围按 `(x - 行框左) / (行框宽 / 字符数)` 映射成字符下标，截取子串。
4. 去掉 `「」『』！，。、` 等标点，得到材料名。

**理由**：实测高亮小图直识的识别率极低——单字被切成 `[石]`，四字被切成 `玉米！`。原因是高亮段被裁得太紧，丢失了上下文与行高信息，RapidOCR 的检测框不稳定。整行识别有完整版面信息，置信度普遍 0.93–0.99，再按几何位置截取即可。

**风险与缓解**：区间映射依赖「字符等宽」假设。中文全角字在游戏字体里基本等宽，实测 4 行全部命中；但混排英文/数字时会偏。缓解：映射结果若不在合法名集合内，脚本报错并打印 `--ocr-debug` 的原始行文本与下标，让人一眼看出是映射偏了还是名字真错。

### 决策三：OCR 结果与手工输入走同一条校验通道

**做法**：`--shot` 读出的名字合并进 `today` / `tomorrow` 列表，之后完全复用既有的 `check_names()`（合法集合由 `data/shop-data.json` 派生，失败给编辑距离候选）。

**理由**：OCR 不是可信输入源，它只是替代「手抄」这个动作。校验强度必须与手抄一致，否则等于把 OCR 的幻觉直接写进 DNS。

### 决策四：DNS 写入自实现 RPC 签名，不引 SDK

**做法**：用 `hmac` / `hashlib` / `base64` / `urllib.parse.quote` 实现：

```
canonical = '&'.join(f'{pct(k)}={pct(v)}' for k, v in sorted(params.items()))
sts       = 'GET&%2F&' + pct(canonical)
signature = base64(hmac_sha1(key=secret + '&', msg=sts))
```

**理由**：只需要 `DescribeDomainRecords` / `AddDomainRecord` / `UpdateDomainRecord` 三个接口，官方 SDK 会带进 `aliyun-python-sdk-core` 及其依赖，与这个「零依赖、`file://` 直开」的仓库气质冲突。自实现约 30 行，且能用官方测试向量离线断言。

**风险与缓解**：签名细节（编码规则、参数排序）写错会得到 `SignatureDoesNotMatch`。缓解：测试向量作为脚本自检（`--self-test`），CI/本地都能离线跑。

### 决策五：`--publish` 显式开关 + 写后 DoH 回读

**做法**：只有显式 `--publish` 才联网写；写完用既有 DoH 逻辑回读比对。

**理由**：这个脚本会在「我还没想好要不要改」的时候被跑。默认联网写等于把「预览」变成「已发布」。回读校验则是因为 DNS 写入是异步生效的，API 返回成功不代表记录已经变了。

**风险与缓解**：回读可能读到 TTL 内的旧缓存，导致误报「不一致」。缓解：报告文案明确说明 TTL 600 秒的存在，且不把这种情况报成失败退出码（只警告），避免脚本在 CI 里因为缓存延迟而红。

### 决策六：`--publish` 与 `--dry-run` 互斥

**做法**：两者同时出现时直接 `fail()`。

**理由**：`--dry-run` 的语义是「不产生任何副作用」。允许两者共存会让「干跑」这个安全阀失效。

## 数据结构与接口

### 新增命令行参数

```
--shot PATH            截图路径，可重复；与 --today/--tomorrow/--from-file 可叠加
--ocr-debug            打印每行 OCR 文本、高亮区间与置信度
--publish              生成后调用阿里云 DNS 写入（需环境变量凭据）
--self-test            跑签名测试向量与 OCR 样本断言后退出，不写任何文件
```

### 新增环境变量

```
ALIYUN_ACCESS_KEY         AccessKey ID（RAM 用户的长期 AK；脚本不支持 STS SecurityToken / RAM 角色）
ALIYUN_ACCESS_SECRET      AccessKey Secret
ALIYUN_DNS_ENDPOINT    可选，默认 https://dns.aliyuncs.com/
```

### OCR 中间结构

```python
# 一行 OCR 结果
{
  "text": "菜园鲜摘：食材大采购！用丰盈玉米！「水灵瓜，做的产品统统涨价…",
  "score": 0.95,
  "box": [x0, y0, x1, y1],           # 原图坐标（已从放大图还原）
  "spans": [[12, 17], [18, 22]],     # 高亮区间（字符下标）
  "names": ["丰盈玉米", "水灵瓜"],   # 去标点后的候选名
}
```

### DNS 调用

```
# 2026-12-26 修正：记录实际挂在云解析域名 gakutada.cn 下（控制台里的「域名」），
# 不是 azurpromilia.gakutada.cn。记录名与域名从 config.json 的 rise.record / rise.zone 读取。
DescribeDomainRecords  DomainName=gakutada.cn, RRKeyWord=shop-daily-rise.azurpromilia, Type=TXT
AddDomainRecord       DomainName=gakutada.cn, RR=shop-daily-rise.azurpromilia, Type=TXT, Value=<base64>, TTL=600
UpdateDomainRecord    RecordId, RR=shop-daily-rise.azurpromilia, Type=TXT, Value=<base64>, TTL=600
```

## 风险 / 权衡

1. **行为变更影响既有使用者**：勾「石材」时烹饪区从 4 族变为空。这是修正而非退化，但需要在 `README.md` 与 `GROUPS.md` 里写清楚，避免被当成 bug。
2. **OCR 对字体/分辨率敏感**：本次样本 519×159 可用，但换分辨率或语言可能失准。缓解：`--ocr-debug` 让人能复核；失败时退回 `--today` 手抄。
3. **区间映射的等宽假设**：见决策二，用「映射结果必须过合法名校验」兜底。
4. **凭据泄露面**：环境变量比命令行安全，但仍可能被打进日志。缓解：所有打印路径都不输出凭据，测试断言留档文件不含凭据。
5. **DNS 写入不可逆**：覆盖后旧值只能从 `tools/out/rise-*.txt` 留档找回。缓解：保留「先写留档再写 DNS」的既有顺序，且 `--publish` 失败时不删留档。

## 迁移计划

1. 先改 `assets/engine.js` 的 `RISE_STOP_ITEMS`，跑 `node tools/test_engine.js` 确认既有 95 条断言全绿（盐不进任何既有断言，预期零回归）。
2. 补 `tools/test_engine.js` 的盐终点断言与「石材不进烹饪区」断言。
3. 改 `tools/rise_publish.py`：先加 `--self-test`（签名向量 + OCR 样本），再接入 `--shot` 与 `--publish`。
4. 用 `_shot/rise.png` 端到端验证：`--shot` 应得到 `丰盈玉米/水灵瓜` 与 `脆心红萝/派派`。
5. 更新 `README.md` 与 `tools/gen_groups.py` 里关于盐的说明，重跑 `gen_groups.py` 刷新 `GROUPS.md` / `groups-review.csv`。

**回滚**：`RISE_STOP_ITEMS` 去掉 `盐` 即恢复旧行为；脚本的新参数都是可选的，不传即旧行为。

## 待确认问题

无。用户已明确「盐不属于石材分类」，并指定 `_shot/rise.png` 作为 OCR 样本、`ALIYUN_ACCESS_KEY` 作为凭据环境变量。