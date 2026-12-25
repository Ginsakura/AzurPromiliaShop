## 1. 数据层（CSV 与构建管线）

- [x] 1.1 用脚本（Python csv 模块）在 data/items.csv 的 price 列前插入 satiety 列：表头 13 列、401 数据行全部空值占位；插入后逐行校验列数为 13 且既有各列值与插入前逐项一致（先留 .backup 备份，校验通过后删除）
- [x] 1.2 build.py：items 字典新增 satiety 字段（复用 to_number 语义）；校验规则：group ∈ {料理, 食材, 药材} 的行接受非负整数（0 合法，表示原始值确为 0），允许清单外的行填值或非法值记 warning 并置 None，不阻断构建
- [x] 1.3 build.py：shop.db CREATE TABLE items 与 INSERT 语句增加 satiety 列（缺失落 NULL）；确认 payload.items 进入 shop-data.js / shop-data.json 时携带 satiety（缺失为 null）
- [x] 1.4 运行 python build.py 验证：无 error、物品数仍 401、三个产物字段就位；临时给某矿物行填 satiety 值再跑一次，确认出现 warning 且产物为 null，验证后恢复为空
- [x] 1.5 tools/apply_live.py：ITEM_FIELDS 按 items.csv 实际表头补全 station、kind、satiety（共 13 列、顺序一致）；以既有 _collect 样例或构造样例 dry-run，确认写回不丢列不丢值

## 2. 引擎与前端

- [x] 2.1 assets/engine.js：新增纯函数 satietyRank(model, opts) 并 UMD 导出——入参含 compute 五项口径，返回 { rows, total, missing }（rows 含 name/tier/group/baseSatiety/satiety/cost/sell/perCost/perSell；total/missing 按允许清单组统计）；tools/test_engine.js 增加用例：幂等（两次调用深度相等）、无像素字段、口径开关联动 perCost 变化
- [x] 2.2 index.html：「制作推荐」按钮加 hidden 属性；分隔线后新增「饱食度推荐」按钮（data-page="satiety"、aria-pressed="false"）；新增 #viewSatiety section（role="tabpanel"、hidden，内含汇总行、表格容器、空态容器三个挂载点）
- [x] 2.3 assets/app.js：默认视图回利润榜（app.js:72 的兜底从 'recommend' 改为 'board'）；bindToolbar / syncPage 支持三面板互斥（board / recommend / satiety）与 #tabs 可见按钮唯一高亮；不新增任何 location.hash / pushState 写入
- [x] 2.4 assets/app.js：renderSatiety——调用 Engine.satietyRank 渲染表格（名称/星级/饱食度/成本/饱食度÷成本/售价/饱食度÷售价），默认按饱食度÷成本降序，点击表头在两个效率列间切换排序（null 置底），行点击调用 openItem()；汇总行显示「已录入 N / 缺 M」；N=0 时渲染空态引导（含补录步骤文案）不渲染表格
- [x] 2.5 assets/app.js：饱食度视图激活时隐藏搜索框、排序下拉、.kpi-grid 与 #filterbar，切回利润榜恢复；左侧口径/倍率变化时若当前在饱食度视图则触发重算（挂进既有 render 调度，不另起监听）
- [x] 2.6 assets/style.css：复用既有表格样式，仅补效率列强调、缺失「—」弱化与空态容器所需的最小样式

## 3. 验证与收尾

- [x] 3.1 手工实测导航：首开默认利润榜（涨价链高亮）；「制作推荐」按钮不可见、不占位、不可聚焦；饱食度推荐 ↔ 利润榜往返切换不重置倍率/成本开关/涨价勾选/类别/搜索/排序/星级筛选；URL 与历史栈不变；刷新回利润榜
- [x] 3.2 手工实测数据链路：临时给 3-5 行料理/食材填样例饱食度并重跑 build，验证排名降序、口径拖动实时重算、缺成本行「—」置底、行点击开抽屉、汇总计数正确、初始空态文案；验证后恢复样例为空并重跑 build
- [x] 3.3 回归检查：apply_live.py dry-run 列保留；星级筛选、每日行情、利润榜排序、详情抽屉不受影响；merge_items / rename_item / add_products 等动态列工具抽查其二确认对新列无损
- [x] 3.4 README 更新：items.csv 列语义表加 satiety（允许清单与空值语义）；tab 构成与默认视图描述改为「利润榜默认 + 饱食度推荐」；apply_live.py 丢列警告改为已修复说明；制作推荐标注为已隐藏（附根因一行）
- [x] 3.5 向用户汇报验收：说明补录工作流（编辑 data/items.csv 的 satiety 列 → python build.py → 刷新页面），等待用户开始游戏内补数

> 实施备注：除上述 16 条外，`serve.py` 的 `payload()` 也补了 `satiety` 字段（items 字典是手工映射，不补则 HTTP 模式 `/api/data` 不带该字段）。

## 4. 追加修订：高能量饮食法与原始值口径（2026-12-26）

- [x] 4.1 数据整理：保留用户录入的 料理 225 + 食材 8 条原始值（含 白糖=0、蜜汁=0）；把 作物 / 花卉 / 肉蛋奶 的 58 个「无饱食度」占位 0 清为空并逐项校验其余单元格不变；重跑 build 后 已录入 233 / 缺 0 / 药材 0 行
- [x] 4.2 build.py：satiety 校验改为「允许清单内非负整数（0 合法）」，负数/非整数记 warning 按缺失；warning 文案同步
- [x] 4.3 assets/engine.js：satietyRank 新增 opts.highEnergy（缺省 false）与整数向上取整公式 Math.floor((base*11+9)/10)；rows 增加 baseSatiety，satiety 为生效值，效率用生效值；关闭时用原始值
- [x] 4.4 assets/app.js / style.css：饱食度视图汇总区新增「高能量饮食法 +10%」开关按钮（由 renderSatiety 动态渲染，index.html 无需新增节点）——默认开启（state.highEnergyDiet=true），aria-pressed / 悬停说明 / 原始值换算提示 / Enter 与 Space 可切换且焦点保持 / 切视图保持内存状态 / 刷新恢复默认 / 不写任何浏览器存储与 URL
- [x] 4.5 tools/test_engine.js：用例与真实录入解耦；新增 highEnergy 取整（30→33、20→22、10→11、5→6、1→2、0→0）、效率用生效值、未传 highEnergy 用原始值、0 计入已录入的断言；node --check 与 node tools/test_engine.js 通过（仅余 4 个既有 recommend 期望漂移失败）
- [x] 4.6 浏览器实测（serve.py 本地预览）：默认利润榜 / 制作推荐隐藏；饱食度视图已录入 233 / 缺 0；开关默认开、悬停/键盘/切换视图/刷新行为；首行与 普通金麦面包(34→38) 数值核对；关闭后首行与 金麦面包(34) 回到原始值；localStorage/sessionStorage/cookie 为空、URL 与历史不变；360px 视口按钮完整可点且页面无横向溢出
- [x] 4.7 文档同步：README 饱食度推荐与 satiety 列语义（非负整数、0 合法、无饱食度分组留空、当前 233/401 已录入）；satiety-board delta spec、design 追加修订、proposal 追加修订
