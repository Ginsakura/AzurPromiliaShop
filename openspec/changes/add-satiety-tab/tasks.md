## 1. 数据层（CSV 与构建管线）

- [ ] 1.1 用脚本（Python csv 模块）在 data/items.csv 的 price 列前插入 satiety 列：表头 13 列、401 数据行全部空值占位；插入后逐行校验列数为 13 且既有各列值与插入前逐项一致（先留 .backup 备份，校验通过后删除）
- [ ] 1.2 build.py：items 字典新增 satiety 字段（复用 to_number 语义）；校验规则：group ∈ {料理, 食材, 药材} 的行接受正整数，允许清单外的行填值或非法值记 warning 并置 None，不阻断构建
- [ ] 1.3 build.py：shop.db CREATE TABLE items 与 INSERT 语句增加 satiety 列（缺失落 NULL）；确认 payload.items 进入 shop-data.js / shop-data.json 时携带 satiety（缺失为 null）
- [ ] 1.4 运行 python build.py 验证：无 error、物品数仍 401、三个产物字段就位；临时给某矿物行填 satiety 值再跑一次，确认出现 warning 且产物为 null，验证后恢复为空
- [ ] 1.5 tools/apply_live.py：ITEM_FIELDS 按 items.csv 实际表头补全 station、kind、satiety（共 13 列、顺序一致）；以既有 _collect 样例或构造样例 dry-run，确认写回不丢列不丢值

## 2. 引擎与前端

- [ ] 2.1 assets/engine.js：新增纯函数 satietyRank(model, opts) 并 UMD 导出——入参含 compute 五项口径，返回 { rows, total, missing }（rows 含 name/tier/group/satiety/cost/sell/perCost/perSell；total/missing 按允许清单组统计）；tools/test_engine.js 增加用例：幂等（两次调用深度相等）、无像素字段、口径开关联动 perCost 变化
- [ ] 2.2 index.html：「制作推荐」按钮加 hidden 属性；分隔线后新增「饱食度推荐」按钮（data-page="satiety"、aria-pressed="false"）；新增 #viewSatiety section（role="tabpanel"、hidden，内含汇总行、表格容器、空态容器三个挂载点）
- [ ] 2.3 assets/app.js：默认视图回利润榜（app.js:72 的兜底从 'recommend' 改为 'board'）；bindToolbar / syncPage 支持三面板互斥（board / recommend / satiety）与 #tabs 可见按钮唯一高亮；不新增任何 location.hash / pushState 写入
- [ ] 2.4 assets/app.js：renderSatiety——调用 Engine.satietyRank 渲染表格（名称/星级/饱食度/成本/饱食度÷成本/售价/饱食度÷售价），默认按饱食度÷成本降序，点击表头在两个效率列间切换排序（null 置底），行点击调用 openItem()；汇总行显示「已录入 N / 缺 M」；N=0 时渲染空态引导（含补录步骤文案）不渲染表格
- [ ] 2.5 assets/app.js：饱食度视图激活时隐藏搜索框、排序下拉、.kpi-grid 与 #filterbar，切回利润榜恢复；左侧口径/倍率变化时若当前在饱食度视图则触发重算（挂进既有 render 调度，不另起监听）
- [ ] 2.6 assets/style.css：复用既有表格样式，仅补效率列强调、缺失「—」弱化与空态容器所需的最小样式

## 3. 验证与收尾

- [ ] 3.1 手工实测导航：首开默认利润榜（涨价链高亮）；「制作推荐」按钮不可见、不占位、不可聚焦；饱食度推荐 ↔ 利润榜往返切换不重置倍率/成本开关/涨价勾选/类别/搜索/排序/星级筛选；URL 与历史栈不变；刷新回利润榜
- [ ] 3.2 手工实测数据链路：临时给 3-5 行料理/食材填样例饱食度并重跑 build，验证排名降序、口径拖动实时重算、缺成本行「—」置底、行点击开抽屉、汇总计数正确、初始空态文案；验证后恢复样例为空并重跑 build
- [ ] 3.3 回归检查：apply_live.py dry-run 列保留；星级筛选、每日行情、利润榜排序、详情抽屉不受影响；merge_items / rename_item / add_products 等动态列工具抽查其二确认对新列无损
- [ ] 3.4 README 更新：items.csv 列语义表加 satiety（允许清单与空值语义）；tab 构成与默认视图描述改为「利润榜默认 + 饱食度推荐」；apply_live.py 丢列警告改为已修复说明；制作推荐标注为已隐藏（附根因一行）
- [ ] 3.5 向用户汇报验收：说明补录工作流（编辑 data/items.csv 的 satiety 列 → python build.py → 刷新页面），等待用户开始游戏内补数
