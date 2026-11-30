## 1. 准备与基线

- [x] 1.1 用 headless Chrome 记录改动前基线：默认条件下表格 105 行；芯片数字 全部 47 / ★39 / ★★6 / ★★★0 / ★★★★0 / ★★★★★0；点 ★ 得 99 行（含 6 个 5★、6 个 4★）。结果写进 `_collect/star-filter-baseline.md`
- [x] 1.2 记录验收基准（来自 `data/shop-data.json`）：☆ 30 / ★ 45 / ★★ 12 / ★★★ 6 / ★★★★ 6 / ★★★★★ 6，合计 105；其中 ☆ 的构成为 手工 16・熔炉 5・纺织 3・制革 2・烹饪 2・磨坊 1（盐）・其他 1（坚岩砖）
- [x] 1.3 确认要改的文件只有 `assets/app.js`、`index.html`、`assets/style.css`、`README.md`、`TODO.md`；工作区里已有的 `data/items.csv`、`shop.db` 等改动不碰、不提交

## 2. 核心实现（assets/app.js）

- [x] 2.1 `STAR_LEVELS` 改为 `[0, 1, 2, 3, 4, 5]`；`tierStars(t)` 在 `t === 0` 时返回 `☆`，其余保持 ★ 重复
- [x] 2.2 `starOn(t)` 改为 `selOn(state.starSel, Number(t) || 0)`，删除原来的 `!t ||` 放行分支
- [x] 2.3 `renderFilters()` 删除 `$('starRow').hidden = !cookOn` 与 `if (!cookOn) return`，星级行常显
- [x] 2.4 `renderFilters()` 把 `cookRows` 换成「已选制造源范围内的全部行」，按 `tier || 0` 分组得到六档计数
- [x] 2.5 `renderFilters()` 星级芯片改为遍历 `STAR_LEVELS`：0 档渲染 `☆`，tooltip 写「无星级：N 个」，其余写「N★：N 个」；「全部」的数字等于全部行数
- [x] 2.6 `filtered()` 把 `if (s === '烹饪' && !starOn(r.tier)) return false` 改为对所有行 `if (!starOn(r.tier)) return false`
- [x] 2.7 `bindFilters()` 解析 `data-star` 时用 `Number(btn.dataset.star)` 并显式判断 `'*'`，禁止 `|| 1` 之类的 falsy 兜底
- [x] 2.8 `pickSel()` 的键与调用方统一改成 `starSel`，universe 传 `STAR_LEVELS`
- [x] 2.9 `loadState()`：优先读 `starSel`；缺失时把旧键 `cookStars`（数组）迁移过来；类型不符回落 `'*'`。`saveState()` 只写 `starSel`
- [x] 2.10 `productBody()`：`own` 改成 `item.tier > 0 && x.t === item.tier`；`item.tier === 0` 时在星级推算表上方补一行「无星级：按记录的底价推算」

## 3. 文案与样式（index.html / assets/style.css）

- [x] 3.1 `index.html` 筛选行：标签「烹饪星级」→「星级」，提示改为「☆ = 没有星级（手工／纺织／制革／熔炉制品、盐、部分特调菜）」
- [x] 3.2 `index.html` 说明弹窗里「星级只作用于烹饪，没标星级的菜（如金红蜜语）不受影响」整条改写为新语义
- [x] 3.3 `assets/style.css` 确认 `.fchip.stars` 对 `☆` 的金色与选中色可读；必要时给 0 档加独立类名
- [x] 3.4 `assets/app.js` 里 `cookStars` 相关的注释（含函数名 `starOn` 上方那句「没有星级的菜不参与星级筛选」）同步更新

## 4. 验证

- [x] 4.1 headless Chrome 断言六档计数 = 30 / 45 / 12 / 6 / 6 / 6，且之和等于「全部」= 表格行数 105
- [x] 4.2 断言点 ★ 后逐行读取表格星级：不存在 ★★ 及以上、也不存在无星级行
- [x] 4.3 断言 ★★ / ★★★ / ★★★★ / ★★★★★ 各档同样只出该档（四组逐行校验）
- [x] 4.4 断言只选「磨坊」+ ★ → 6 行；只选「手工」+ ★ → 0 行并显示空态文案
- [x] 4.5 断言 ☆ 单选 → 30 行；☆ + ★ 多选 → 75 行
- [x] 4.6 断言抽屉：`苗鸡木雕` 无任何「当前」标记且显示「无星级」；`臻品金麦面粉` 只在 ★★★★★ 标「当前」
- [x] 4.7 断言 localStorage 旧键迁移：预置 `{cookStars:[1]}` → 刷新后按 1★ 生效，并写出 `starSel`
- [x] 4.8 断言类别页签（成品／半成品）与搜索框变化后，六档计数之和仍等于「全部」= 表格行数
- [x] 4.9 `node tools/test_engine.js` 全绿（引擎未改动，确认无回归）

## 5. 收尾

- [x] 5.1 更新 `README.md`：「页面里能干什么」的筛选说明、星级一节补上 ☆ 与「全局生效」
- [x] 5.2 更新 `TODO.md`：记下本次修复，并把两条遗留单列出来 —— 星级推算把自身价当 1★ 底价、4★/5★ 商品的成本口径
- [x] 5.3 `openspec validate star-filter-tier-axis --strict` 通过
- [x] 5.4 `git status` 复核：只出现 `assets/`、`index.html`、`README.md`、`TODO.md`、`openspec/`，不夹带 `data/`、`shop.db`
