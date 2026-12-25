## Why

两件事合并为一次变更：

1. 「制作推荐」tab 自 2026-12-16 commit e9a8ffd9 起实际不可用：assets/app.js:436 的视图切换判断把 `'recommend'` 误写为 `'risen'`（`if (vRec) vRec.hidden = page !== 'risen';`），导致推荐面板永远隐藏、默认落在该视图时页面白屏（git blame 已证实）。当前不修复，先把入口隐藏（invisible）掉避免误导；视图与引擎代码全部保留，留待将来评估恢复。
2. 回答玩家「吃哪个料理最划算」：利润榜只回答「做什么卖得赚」，缺少饱食度维度。新增「饱食度推荐」视图，按 饱食度÷成本 / 饱食度÷售价 两个效率比值排名。饱食度数值游戏内无现成采集渠道，由用户在游戏中手动补齐：本次先在 data/items.csv 预留列（全部空值占位），页面初期以空态与计数呈现，属预期行为。

## What Changes

- `#tabs` 中「制作推荐」按钮加 `hidden` 隐藏（保留 DOM 与全部视图代码）；页面默认视图恢复为利润榜。
- `#tabs` 新增「饱食度推荐」按钮（`data-page="satiety"`）；新增第三视图面板 `#viewSatiety`，与利润榜、制作推荐三者互斥显示。
- `data/items.csv` 在 `price` 列前插入 `satiety` 列（第 7 列，共 13 列），现有 401 行全部以空值占位；仅 `料理 / 食材 / 药材` 三个组允许填值（药材为预留组，当前 0 行）。
- `build.py` 校验并携带 `satiety`：允许清单外填值或非法值按既有风格记 warning 并按缺失（None）处理；`shop.db` items 表增加 `satiety` 列；`data/shop-data.js` / `shop-data.json` 产物条目携带该字段。
- `tools/apply_live.py` 的 ITEM_FIELDS 补齐 `station`、`kind`、`satiety`（修复其现状即会抹掉 station/kind 的既有隐患，否则新列会在下次采集写回时被静默抹掉）。
- `assets/engine.js` 新增纯函数 `Engine.satietyRank`（沿用 `Engine.recommend` 先例，tools/test_engine.js 可离线测试）；`assets/app.js` / `index.html` / `style.css` 实现视图渲染与导航切换。
- README 更新：items.csv 列语义、tab 构成与默认视图描述、apply_live.py 状态。

## Capabilities

### New Capabilities
- `satiety-board`: 饱食度数据契约（items.csv 列定义与允许清单、build 校验、shop.db 与前端产物携带、采集写回保护）与饱食度推荐视图（效率排名口径、表格与排序、汇总计数、空态引导）。

### Modified Capabilities
- `page-nav`: 工具条按钮构成变化（制作推荐隐藏、新增饱食度推荐）；默认视图由制作推荐改回利润榜；视图互斥由两面板扩为三面板；刷新回到利润榜；新增饱食度视图激活时的控件可见性规则。原「制作推荐为默认视图且与利润榜互斥显示」需求更名为「利润榜为默认视图且功能视图互斥显示」。

## Impact

- 数据：`data/items.csv`（+1 列）、`shop.db`（items 表 +1 列，build.py 每次全量重建无迁移问题）、`data/shop-data.js` / `shop-data.json`（条目 +satiety 字段，null 表示缺失；旧页面代码不读该字段，向后兼容）。
- 代码：`build.py`、`tools/apply_live.py`、`assets/engine.js`、`assets/app.js`、`index.html`、`assets/style.css`（少量）。
- 流程：用户后续手动补数据的工作流为「编辑 data/items.csv 的 satiety 列 → 重跑 python build.py → 刷新页面」；采集流水线 apply_live.py 修复后写回不再丢列。
- 不受影响：`data/recipes.csv`、每日涨价发布链路（tools/rise_publish.py 等）、星级筛选、利润榜既有计算、制作推荐视图代码（保留但不可达）。

## 追加修订（2026-12-26）

用户随后完成首轮饱食度录入并提出：新增「高能量饮食法 +10%」开关（能力卡：放入奇波餐桌的食物饱食度 +10%，星识等级需达 20 级）；作物、花卉、肉蛋奶没有饱食度；开关默认开启；+10% 向上取整。据此：

- 数据：`satiety` 语义由「正整数」修正为「非负整数」；0 合法（白糖、蜜汁原始值 0 保留并计入已录入）。作物/花卉/肉蛋奶 58 个占位 0 清为空。当前已录入 233（料理 225 + 食材 8），缺 0，药材 0 行。
- UI：饱食度推荐视图汇总区新增默认开启的切换按钮；开启时生效饱食度 = ceil(CSV 原始值 ×1.1)（整数运算），关闭时用原始值；CSV 只存原始值、不写回加成；状态仅存内存，刷新恢复默认。
- 引擎：`satietyRank(model, opts)` 增 `opts.highEnergy` 与 `rows[].baseSatiety`；`satiety` 为生效值并用于两个效率比值。
- 其余范围（制作推荐保持隐藏、不修 app.js:436、apply_live 列清单、不引入浏览器存储）不变。
