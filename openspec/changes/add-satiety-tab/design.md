## 背景

- 「制作推荐」视图自 2026-12-16 commit e9a8ffd9 起白屏不可用：assets/app.js:436 把视图判断误写为 `page !== 'risen'`（应为 `'recommend'`），git blame 已证实；用户确认「根本没法用」，要求先隐藏入口。rise-craft-recommend 变更已于 2026-12-20 归档，`page-nav` / `craft-recommend` 主 spec 已生效，本次以 ADDED / MODIFIED / REMOVED delta 修改 `page-nav`。
- `data/items.csv` 现为 12 列 401 行（表头 name,category,tier,group,station,kind,price,price_basis,confidence,source,alias,note）；每个星级变体是独立行（如「普通大块头炭烤肉」tier=1），饱食度按行填值天然成立。组分布：料理 225 行、食材 8 行；「药材」组当前不存在（前瞻预留）；料理半成品 31 行不在用户口径内。
- `build.py` 显式列字段携带（build.py:128-141），每次构建先删旧库再全量重建 shop.db（build.py:237-238）；校验风格为「非法值 → warning → 回退」，errors 才阻断产物。
- CSV 写入工具盘点：仅 `tools/apply_live.py` 用固定 ITEM_FIELDS（tools/apply_live.py:30-31）整文件重写，现状已缺 `station`、`kind` 两列——新增列必被抹掉，是 README 明文警告过的唯一丢列点；其余 7 个写入工具（add_products / fix_tiers / merge_items / normalize_items / parse_index / rename_item / retag_qibo）均动态读 `reader.fieldnames`，对新列安全；`tools/collect.py --apply` 委托 merge_items，安全。
- `assets/engine.js` 的 `compute` 已产出行级 `cost / sell / ratio / profit / margin / costComplete` 字段（engine.js:377-401）；`Engine.recommend` 纯函数 + `tools/test_engine.js` 离线测试有既有先例。

## 目标 / 非目标

**目标：**
- 隐藏「制作推荐」入口（按钮 hidden，代码保留），默认视图恢复利润榜。
- 在 items.csv 建立 `satiety` 数据列并打通 build.py → shop.db / shop-data.js/json → 前端的全链路携带。
- 新增「饱食度推荐」视图：按 饱食度÷成本 / 饱食度÷售价 排名，回答「吃哪个最划算」。
- 修复 apply_live.py 丢列点，保证新列在采集流水线中存活。

**非目标：**
- 不修复 app.js:436 笔误与制作推荐视图本身（保留休眠，将来另行变更恢复）。
- 不删除制作推荐代码、规格与既有 `state.recTiers` 状态。
- 不代替用户采集/猜测饱食度数值（由用户在游戏中手动补录，初期空态是预期）。
- 不动 recipes.csv、每日涨价发布链路、星级筛选与利润榜既有计算。
- 不引入任何浏览器持久化存储。

## 关键决策

1. **列名 `satiety`、插在 `price` 前**：用户指定位置；英文列名与既有表头一致。空值语义为「缺失」而非 0，数值转换复用 `to_number`（`""`、`-`、`?`、`未知` → None），与 price 行为一致，前端显示「—」。
2. **允许清单 group ∈ {料理, 食材, 药材}**：用户口径；「药材」当前 0 行，属前瞻预留；「料理半成品」（盐、红茄酱等 31 行）不纳入（见待确认问题）。清单外填值 → warning + 按 None 处理，沿用 build.py「非法值不阻断构建」的既有风格。
3. **隐藏而非移除制作推荐**：用户原话要求 hidden/invisible。按钮保留 DOM 加 `hidden`（同时移出 Tab 序），`#viewRecommend`、`Engine.recommend`、`state.recTiers` 全部不动——不可达即无害；根因与恢复路径记录在 proposal，避免将来接手者重查一遍。
4. **效率分母用引擎递归成本并随左侧口径实时重算**：与利润榜、制作推荐同一成本口径，避免同页出现两套成本数字对不上；同时给出 饱食度÷售价 列与排序切换，覆盖「自己做」（成本口径）与「买了吃」（售价口径）两种提问。备选「静态 CSV 原价做分母」被否：与全站实时重算的交互范式割裂。
5. **排名下沉为纯函数 `Engine.satietyRank(model, opts)`**：沿用 `Engine.recommend` 先例，app.js 只做 DOM 渲染；`tools/test_engine.js` 可离线断言幂等与口径联动，无需起浏览器。
6. **apply_live.py 列清单连 `station` / `kind` 一起补齐**：本次新增列后该工具必然抹掉 `satiety`，修复属新列存活的必要条件；顺手补齐它现状就在丢的两列，是对既有隐患的最小必要修复（README 已警告过），不算范围蔓延。
7. **page-nav delta 用 REMOVED + ADDED 替换两条过时需求，一条原地 MODIFIED**：openspec 1.15.0 验证器要求 MODIFIED 块保留主 spec 既有的全部场景名（场景名按精确名称比对，改名即判丢失，见 dist/core/validation/validator.js 的 findScenarioLossIssues）。原需求「视图入口并入既有工具条 #tabs，不新增独立全局导航」的场景「工具条同时呈现类别筛选与制作推荐入口」、原需求「制作推荐为默认视图且与利润榜互斥显示」的场景「首次打开默认落在制作推荐」把旧行为写进了场景名，保留名字会与新内容自相矛盾，故这两条整条 REMOVED（附 Reason / Migration）再以新名 ADDED：「视图入口并入既有工具条 #tabs，饱食度推荐为可见功能入口」「利润榜为默认视图且功能视图互斥显示」。不用 RENAMED 的原因：RENAMED 后 MODIFIED 仍按旧场景名比对，绕不开场景名保留约束；且同名 REMOVED + ADDED 被验证器禁止，新名必须不同。「推荐视图与利润榜筛选状态独立且仅存内存」的场景名「与利润榜星级筛选互不污染且刷新复位」在新行为下仍然成立，原地 MODIFIED 保留场景名、更新内容（刷新回利润榜、饱食度排序独立）；「制作推荐 filterbar 复用」「制作推荐收起控件」两条保持不动（休眠条款，入口隐藏后不可达但无需删改）。饱食度视图自己的控件可见性作为 page-nav 新增需求，与既有「推荐视图收起控件」条款平行。
8. **数据能力与视图能力合为一个 `satiety-board` capability**：数据列存在的唯一目的就是该视图，拆成两个 capability 会造成契约碎片化；数据契约（CSV/build/采集保护）与视图行为（排名/汇总/空态）各成需求，边界仍清晰。

## 风险 / 权衡

- **初期全空，视图只有空态**：用户已接受（澄清问答确认）。缓解：空态文案给出明确补录指引（items.csv 的 satiety 列 → `python build.py` → 刷新），汇总行常驻显示「已录入 N / 缺 M」让进度可见。
- **401 行插列的错位风险**：手工编辑易错列。缓解：tasks 规定用脚本（csv 模块）插列并逐行校验 13 列、既有列值逐项不变；build.py 的 warning 兜底异常值。
- **apply_live.py 改动回归面**：它服务采集核对流程。缓解：dry-run 对比写回前后列保留（tasks 3.3）；改动只是补全 ITEM_FIELDS 常量，不动合并逻辑。
- **产物字段新增的兼容性**：shop-data.js/json 多一个 `satiety` 字段，旧页面代码不读它，无破坏；shop.db 全量重建无迁移。
- **饱食度数值语义不受控**：星级是否影响饱食度由用户游戏内观察决定；结构上每星级行独立填值，两种答案都能表达（同值就填同值）。
- **成本口径联动的副作用**：倍率拖动会改变「最划算」排序，可能被误读为数据不稳。缓解：表格同时展示成本与售价原值列，悬停/表头说明口径来自左侧设置。

## 迁移计划

1. 数据层先行：脚本插列（全空）→ build.py 携带与校验 → 跑构建确认 401 行、产物字段就位、无新 warning。
2. apply_live.py 列清单修复 + dry-run 验证。
3. engine.js `satietyRank` + test_engine.js 用例通过。
4. index.html / app.js / style.css 视图与导航改动，手工实测（默认页、互斥、状态保持、空态）。
5. README 更新，整体验收后交用户开始补录数据（编辑 CSV → build → 查看）。
- **回滚**：整体 revert 提交即可；若只回滚代码不回滚 CSV，旧 build.py 以 DictReader 按列名取字段，多出的 `satiety` 列会被忽略，不破坏旧构建。

## 待确认问题

- 「料理半成品」组（盐、红茄酱、金麦面粉等 31 行）是否需要纳入允许清单？当前用户口径（料理/食材/药材）不含；若游戏内这些可直接食用且有饱食度，扩清单即可（build.py 允许清单一处改动）。
- 同菜不同星级的饱食度是否不同：结构上按行独立填值已兼容两种情况，无需现在决定。
- 排序交互以「点击表头切换」为 v1 方案；是否需要独立的成本/售价口径切换按钮，实现时按体验再定。
- 制作推荐的恢复（app.js:436 一行修复 + 按钮去 hidden + 默认视图策略）将来另立变更处理。

## 追加修订（2026-12-26）：用户录入数据后的口径澄清

用户已在游戏内录入原始饱食度，并提出三点追加要求：① 新增「高能量饮食法 +10%」开关按钮（能力卡：放入奇波餐桌的食物饱食度 +10%，星识等级需达 20 级）；② 作物、花卉、肉蛋奶没有饱食度；③ 开关默认开启；随后补充「+10% 是向上取整」。以下决策覆盖上文初始版本的「全部空值占位」「正整数」表述：

- **实际数据**：用户录入 291 个非空值：料理 225（4–100，无 0）、食材 8（0/1）、作物 50 全为 0、肉蛋奶 4 全为 0、花卉 4 全为 0；黄金作物/制造作物留空。作物/花卉/肉蛋奶的 58 个 0 是「无饱食度」占位，清为空；食材的 0（白糖、蜜汁）是真实原始值，保留。清理后已录入 233 = 料理 225 + 食材 8，缺 0；药材当前 0 行。
- **0 合法**：satiety 接受非负整数；0 计入已录入并参与排名（效率 0 排底）；只有空值（及 -、?、未知、非法值）按缺失。这修正了原「正整数」规格。非法（负数、非整数）或允许清单外组仍 warning + None，不阻断构建。
- **加成只在页面算，CSV 存原始值**：开启时生效饱食度 = ceil(原始值 × 1.1)，关闭时 = 原始值。因 30×1.1 = 33.000000000000004 会让 Math.ceil 得到 34，采用等价整数运算 `Math.floor((base * 11 + 9) / 10)`。例：30→33、20→22、10→11、5→6、1→2、0→0。
- **开关与状态**：位于饱食度视图汇总条右侧，默认开启（`state.highEnergyDiet = true`）；仅内存，切视图保持，刷新恢复默认开启；不写 localStorage / sessionStorage / cookie / URL。按钮带 aria-pressed，Enter/Space 可切换并在重渲染后恢复焦点（`nextBtn.focus()`）；悬停 title 与单元格 title 说明原始值与换算。
- **引擎契约**：`satietyRank(model, opts)` 新增 `opts.highEnergy`（严格 === true，缺省 false，纯函数保持无副作用）；rows 增 `baseSatiety`（CSV 原始值），`satiety` 为生效值；perCost / perSell 用生效值。界面 render 时显式传 `state.highEnergyDiet !== false`。
- **验证**：`node tools/test_engine.js` 133 通过 / 4 失败（4 个均为既有 recommend 期望漂移，HEAD 基线相同）；真实数据 engine 校验 off/on total=233 missing=0 rows=233、向上取整不一致 0；本地 serve.py 浏览器核对初始/切换/关闭/刷新/键盘/360px 均符合。原设计中的「排序状态仅存内存」「不引入浏览器持久化」等条款不变。
