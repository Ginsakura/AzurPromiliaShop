## ADDED Requirements

### Requirement: items.csv 饱食度列契约

`data/items.csv` MUST 在表头新增 `satiety` 列，位置紧靠 `price` 列之前（第 7 列，全表 13 列）；全部数据行 MUST 含该列，允许以空值占位。饱食度数值 MUST 只允许出现在 `group` ∈ {`料理`, `食材`, `药材`} 的行（`药材` 为预留组，当前无该组行）；其余组的行 `satiety` MUST 为空。空值语义 MUST 是「数据缺失」，MUST NOT 解释为 0。合法取值为非负整数（游戏内原始饱食度点数）；0 合法（白糖、蜜汁的原始值即为 0），MUST 计入已录入并参与排名。`作物`、`花卉`、`肉蛋奶` 没有饱食度，其行 `satiety` MUST 留空。CSV MUST 只保存游戏内原始值，页面的高能量饮食法加成 MUST NOT 回写该列。

#### Scenario: 全行插列后既有数据不受扰动

- **WHEN** 在 `price` 列前为全部 401 行插入 `satiety` 列（空值）后运行 `python build.py`
- **THEN** 构建 MUST 不报错，产物物品数 MUST 仍为 401，其余各列取值 MUST 与插入前逐项一致

#### Scenario: 允许清单外的组填值被忽略并告警

- **WHEN** 某 `group=矿物` 的行填了 `satiety` 值并运行构建
- **THEN** `build.py` MUST 输出 warning 指明该行与原因，并按缺失（None）处理
- **AND** 产物中该物品的 `satiety` MUST 为 null，MUST NOT 携带所填值

#### Scenario: 非法值告警且不阻断构建

- **WHEN** 某料理行的 `satiety` 被填为 `-5` 或 `abc`
- **THEN** `build.py` MUST 输出 warning 并按缺失处理，MUST NOT 中止产物生成

#### Scenario: 0 是合法原始值而非缺失

- **WHEN** 某允许清单内的行（如 `白糖` 或 `蜜汁`）`satiety=0` 并运行构建
- **THEN** `build.py` MUST 不因此告警，产物中该物品的 `satiety` MUST 为 0（而非 null）
- **AND** 页面 MUST 显示 `0`、将其计入「已录入」，效率为 0 排在末尾；关闭加成时显示原始值 0，开启加成后仍为 0

#### Scenario: 无饱食度的作物、花卉、肉蛋奶不录入

- **WHEN** `group` 为 `作物` / `花卉` / `肉蛋奶` 的行 `satiety` 为空并运行构建
- **THEN** 产物中这些行 MUST 为 null，MUST NOT 产生 warning，页面 MUST NOT 将其计入「已录入」或渲染进排名表

### Requirement: 构建产物与数据库携带饱食度

`build.py` MUST 把 `satiety` 写入 `shop-data.js` / `shop-data.json` 的 items 条目与 `shop.db` 的 items 表；空值与非法值 MUST 落为 null / NULL。数值转换 MUST 复用 `to_number` 既有语义（`""`、`"-"`、`"?"`、`"未知"` → None，整数保持 int）。`shop.db` MUST 沿用每次构建全量重建的既有方式（build.py:237-238 先删旧库再建表），MUST NOT 引入迁移逻辑。

#### Scenario: 有值行进入全部产物

- **WHEN** 某料理行 `satiety=50` 并重跑 `python build.py`
- **THEN** `shop-data.js` / `shop-data.json` 中该物品 MUST 含 `satiety: 50`，`shop.db` items 表该行 `satiety` 列 MUST 为 50

#### Scenario: 缺失行产物为 null

- **WHEN** 某允许清单内行 `satiety` 为空并重跑构建
- **THEN** 产物中该物品 `satiety` MUST 为 null，页面 MUST 以「—」显示，MUST NOT 显示为 0

### Requirement: 采集写回不得丢失饱食度列

`tools/apply_live.py` 的 ITEM_FIELDS MUST 更新为与 `data/items.csv` 实际表头一致的完整列清单（含 `station`、`kind`、`satiety`），其整文件重写 MUST NOT 丢弃任何既有列或列值。

#### Scenario: 采集合并后列与值保留

- **WHEN** 以 `--apply` 运行 `apply_live.py` 合并新条目
- **THEN** 写回后的 `items.csv` 表头 MUST 仍为 13 列且顺序不变，既有行的 `station` / `kind` / `satiety` 值 MUST 原样保留

### Requirement: 饱食度推荐视图按效率排名

饱食度推荐视图 MUST 只收录 `satiety` 有值的物品行。排名表格列 MUST 至少包含：名称、星级（tier）、饱食度、成本、饱食度÷成本、售价、饱食度÷售价。默认 MUST 按饱食度÷成本降序。成本 MUST 采用与利润榜一致的引擎递归成本口径（`compute` 结果），并随左侧计算口径（倍率、售价口径、三个成本开关）变化实时重算；售价 MUST 采用当前售价口径。有饱食度但成本或售价缺失的行 MUST NOT 被排除：对应效率列 MUST 显示「—」并在该排序口径下置底。排序 MUST 支持点击表头在两个效率列之间切换，排序状态 MUST 仅存内存。点击任一行 MUST 调用既有 `openItem()` 打开该物品详情抽屉。

#### Scenario: 有数据后按效率降序呈现

- **WHEN** 用户为三道料理补录饱食度并重跑构建后打开饱食度推荐视图
- **THEN** 表格 MUST 只列出这三行并按饱食度÷成本降序排列，其余无数据行 MUST NOT 出现

#### Scenario: 口径变化实时重算

- **WHEN** 用户拖动左侧倍率滑块或切换任一成本开关
- **THEN** 视图内成本、售价与两个效率比值 MUST 全部实时重算，行序 MUST 随之更新

#### Scenario: 缺成本行仍展示但置底

- **WHEN** 某食材行有饱食度但引擎无法算出成本（缺配方且缺价）
- **THEN** 该行 MUST 仍显示，饱食度÷成本 MUST 为「—」并在默认排序下置于末尾

### Requirement: 高能量饮食法加成开关

饱食度推荐视图 MUST 在汇总区提供「高能量饮食法 +10%」开关按钮，默认开启。开启时生效饱食度 MUST = CSV 原始值 ×1.1 后向上取整（用整数运算，0 仍为 0），关闭时 MUST = CSV 原始值；显示的饱食度与两个效率比值 MUST 以生效饱食度计算，并 MUST 提供原始值提示。加成 MUST 只影响页面显示与效率，CSV MUST NOT 被改写。状态切换视图后保持、刷新页面后恢复默认开启，且 MUST 只存内存：MUST NOT 写入 localStorage / sessionStorage / cookie 或 URL。按钮 MUST 支持键盘操作并带 aria-pressed。

#### Scenario: 高能量饮食法默认开启且向上取整

- **WHEN** CSV 中某料理原始饱食度为 30（或 5 / 1 / 0），用户进入饱食度推荐视图
- **THEN** 开关 MUST 默认呈开启态，饱食度 MUST 显示 33（分别对应 6 / 2 / 0），饱食度÷成本与饱食度÷售价 MUST 用生效值计算
- **AND** 点击开关或用键盘 Enter / Space 切换为关闭后 MUST 显示并计算原始值（30 / 5 / 1 / 0），再次开启 MUST 恢复加成；切换视图后状态保持，刷新页面 MUST 恢复默认开启，全程 CSV 原始值不变

#### Scenario: 关闭加成后恢复原始值排序

- **WHEN** 用户关闭「高能量饮食法 +10%」
- **THEN** 表格与效率比值 MUST 全部按 CSV 原始值重算、重排，原始饱食度为 0 的白糖、蜜汁 MUST 仍为 0 并留在榜底

### Requirement: 排名计算为纯函数 Engine.satietyRank

`assets/engine.js` MUST 新增并 UMD 导出纯函数 `satietyRank(model, opts)`，入参含与 `recommend` 相同的 `compute` 五项口径（rate / sellMode / costUplift / lowestTier / sameTierCost）与可选布尔 `highEnergy`（缺省 false，即引擎默认不加成；界面默认开启并显式传入）。开启时生效饱食度 MUST 按 ceil(原始值 × 1.1) 向上取整（整数运算）并用于 perCost / perSell。返回值 MUST 为纯数据对象 `{ rows, total, missing }`：`rows` 每项含 name / tier / group / baseSatiety / satiety / cost / sell / perCost / perSell（baseSatiety 为 CSV 原始值，satiety 为生效值），`total` 为允许清单内行总数，`missing` 为其中缺饱食度的行数。返回值 MUST NOT 含 DOM 引用或像素几何字段，无副作用，相同输入连续两次调用 MUST 深度相等。

#### Scenario: 纯函数可离线测试且幂等

- **WHEN** 在 `tools/test_engine.js` 中以相同参数连续调用两次 `Engine.satietyRank(model, opts)`
- **THEN** 两次返回值 MUST 深度相等且不含像素坐标字段
- **AND** 切换 `opts.compute` 中任一成本开关后返回的 perCost MUST 同步变化
- **AND** `opts.highEnergy=true` 时 30→33、20→22、10→11、5→6、1→2、0→0，`baseSatiety` MUST 保持原始值，`perCost` / `perSell` MUST 用生效值计算；不传 `highEnergy` 时 MUST 按原始值计算

### Requirement: 汇总行与空态引导

视图顶部 MUST 显示汇总：已录入 N 条 / 允许清单内缺 M 条（M 按 `料理 / 食材 / 药材` 组当前行数统计，随数据录入递减）。当 N = 0 时 MUST 显示引导空态（说明尚未录入任何饱食度数据，指引「在 data/items.csv 的 satiety 列填值后重跑 python build.py」），MUST NOT 渲染空表格。

#### Scenario: 初始全空时的空态

- **WHEN** 全部行 `satiety` 为空（交付初始状态）时用户进入饱食度推荐视图
- **THEN** MUST 显示空态引导文案与「已录入 0 条 / 缺 233 条」式计数（233 = 当前料理 225 行 + 食材 8 行 + 药材 0 行）
- **AND** MUST NOT 出现无行的空表格

#### Scenario: 部分录入后汇总更新

- **WHEN** 用户补录部分数据并重跑构建后再进入视图
- **THEN** 汇总计数 MUST 反映最新录入/缺失数，表格 MUST 只列出有值行
