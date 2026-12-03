## 1. 前置与数据准备

- [x] 1.1 先归档或同步 `rise-via-dns-txt`，让 `daily-rise` 主规格落库（`openspec archive rise-via-dns-txt` 或 `openspec sync specs --change rise-via-dns-txt`），否则本变更的 MODIFIED 增量没有基线
- [x] 1.2 `data/items.csv` 表头末尾追加 `rise_stop` 列，木炭行填 `1`，其余行留空
- [x] 1.3 复核空铁矿行（`category=原材料` / `group=矿物` / 无工位 / 价格 5）与 `recipes.csv` 中 `空铁矿 ← 镜铁矿` 已删除

## 2. 构建管线

- [x] 2.1 `build.py` 的物品字典透传 `riseStop`：`1/true/是/y/yes`（忽略大小写）为真，空值与 `0/false/否/n` 为假，其它非空值给 warning 并按假处理
- [x] 2.2 `build.py` 的建表语句与 `INSERT INTO items` 同步增加 `rise_stop INTEGER`，保持 `shop.db` 与 `shop-data.json` 同构
- [x] 2.3 运行 `python build.py`，确认无 error、warnings 与改动前一致
- [x] 2.4 抽查产物：`data/shop-data.json` 里木炭 `riseStop === true`、空铁矿 `category === '原材料'` 且 `model.hasRecipe('空铁矿') === false`
- [x] 2.5 `serve.py` 的 `/api/data` 映射补 `riseStop`（页面走 HTTP 时数据来自 `shop.db` 而不是内嵌快照，漏了它浏览器里就看不到终点语义）

## 3. 引擎实现

- [x] 3.1 `assets/engine.js` 在 `compute()` 内建立 `riseStop` 集合（由 `model.items` 的 `riseStop` 派生）
- [x] 3.2 把 `risenInfo` 拆成两个函数：`risenSelf(name)`（自身判定，递归时调 `riseSub`）与 `riseSub(name)`（`riseStop` 命中则直接返回空，否则转调 `risenSelf`），`risenMemo` 保持单键
- [x] 3.3 递归点改为 `riseSub(resolve(ingredient))`；`sellPrice()` 与 `parts[].risen` 仍走 `risenSelf`，使木炭在他人配方里照常显示 ↑
- [x] 3.4 确认 `flatten()` 的 `isRisen` 不需要改（只对叶子材料判定），并在函数旁补一行注释说明为何不受终点影响

## 4. 发布工具

- [x] 4.1 `tools/rise_publish.py`：`check_names` 增加家族数/大类数入参，报错文案改为 `让…不在合法名集合内（当前 N 个家族名 + M 个大类名）` 的实际计数
- [x] 4.2 干跑校验通过路径：`python tools/rise_publish.py --today 空铁矿 --dry-run` 应成功，证明新原材料已进入合法集合
- [x] 4.3 干跑校验拒绝路径：传入不存在的名字时，报错文案显示 70 与 11 两个数字

## 5. 引擎测试

- [x] 5.1 `tools/test_engine.js` 增加终点回归用例：木材日木炭 `risen` 含「木材」且 `sell === 2`、风铜锭 `risen === null` 且 `cost === 8`
- [x] 5.2 同一测试里补空铁矿迁移用例：矿物日空铁锭 `cost === 22`、木材日 `cost === 17`
- [x] 5.4 修 `tools/build_star_rates.py` 的 BOM 读取（`config.json` 与 `star_rates.json` 都用 `utf-8-sig`，此前该脚本一跑就崩），重建星级倍率：新增「金麦奶早餐」1 族、既有 57 族数值 0 变化
- [x] 5.3 运行 `node tools/test_engine.js`，全部通过（含既有的 200+ 条星级还原校验）

## 6. 验收

- [x] 6.1 全量对照：今日（红茄/丰盈玉米/矿物）标涨 110 行、明日（脆心红萝/派派/木材）标涨 49 行
- [x] 6.2 核对明日摘掉的 9 行正好是风铜锭、镜铁锭、青铜锭、空铁锭、公正之仪摆件、浮音风铃、轻羽冠、彩窗装饰、铁艺花园雕塑；旋转小马音乐盒仍标涨
- [x] 6.3 浏览器手测：切「明日预告」后这 5 件手工品不再显示 ↑、木炭仍显示 ↑；抽屉配方明细里木炭显示 ↑ 与单价 2
- [x] 6.4 浏览器手测：切回「今日行情」行数不变、无 console 报错；「涨价链」标签页数量与表格筛选项一致

## 7. 文档与收尾

- [x] 7.1 `README.md` 的 `items.csv` 列表格补 `rise_stop` 一行，说明「自身涨但不向下游传导」
- [x] 7.2 `openspec validate rise-chain-terminal --strict` 通过
- [x] 7.3 在变更说明里记录两条遗留待确认项：矿场货是否参与集市涨价、`空铁锭 ← 空铁矿×3` 的置信度待补
