## 背景

「集市利润台」是一个零依赖的单页静态站点：`index.html` 承载页面结构，`assets/engine.js`（UMD，基线约 440 行）负责纯函数成本/售价/涨价计算，`assets/app.js`（IIFE，基线约 1190 行）负责 DOM 交互与行情拉取，`assets/style.css` 提供暖羊皮纸底 + 陶土红 / 松石绿 / 麦金的视觉体系，`data/shop-data.js` 与 `data/avatars/` 提供构建期数据快照与 160+ 物品头像。站点支持双击 `index.html` 以 `file://` 协议直接打开。

项目存在两条必须坚守的约束：
1. **既有能力不变**：`daily-rise`（DNS TXT 行情与 `RISE_STOP_ITEMS` 终点截断）、`star-filter`（利润榜七项星级筛选）、`help-bubble`、`repo-link` 在利润榜中的行为保持原样。
2. **禁止浏览器持久化**：MUST NOT 使用 `localStorage` / `sessionStorage` / cookie，所有视图与筛选选择仅存在页面内存中，刷新即恢复默认。

### 数据现状与实测事实（基于当前 `data/shop-data.json`）

1. **工位天然一分为二**：
   - **烹饪区**：`烹饪`（料理成品，1★~5★ 为主、含少量单档特调菜）+ `磨坊`（料理半成品，1★~5★ + 单档「盐」）；
   - **制造区**：`手工` + `熔炉` + `制革` + `纺织`（全部为 `tier === 0` 单档产物）。
   - 跨两区的条目仅有「石材」大类及其成员「尘石」（尘石 → 盐 → 烹饪料理；尘石 / 坚岩 → 砖 → 手工工艺品）。按 `row.station` 逐行分流无需硬编码例外表。
2. **历史每日行情形态稳定**：留档的全部日期（20261203–20261212）均由 **2 个烹饪材料族 + 1 个制造大类**构成（如 红茄 / 丰盈玉米 / 矿物；金麦 / 金沙南瓜 / 矿物；丰盈玉米 / 水灵瓜 / 石材）。
3. **半成品消费关系**：17 个半成品族被成品直接消费（红茄酱、金麦面粉、青铜锭、硬木板、粗糙皮革、盐等），仅有「木炭」属于未被任何成品直接引用的终端半成品（且 `木炭` 位于 `RISE_STOP_ITEMS`，不向下游矿物锭传导涨价）。
4. **同档位多料三态实测（倍率 35%、全部商品 +35%、三开关全开）**：
   - **20261203（红茄 + 丰盈玉米 + 矿物）**：烹饪区「暖洋洋炖菜」1★~5★ 全部严格高于红茄与丰盈玉米同档单料最佳（如 5★ 8.01× > 丰盈玉米 6.27× & 红茄 5.39×）→ 全部判为 `superior`（双料更优）。
   - **20261206（金麦 + 金沙南瓜 + 矿物）**：
     - 「南瓜杰克蛋糕」1★~5★ 全部高于金沙南瓜同档单料最佳（圆滚滚南瓜包，5★ 5.05×）但低于金麦同档单料最佳（金麦腿扒千层，5★ 10.36×）→ 全部判为 `mixed`（优于金沙南瓜 · 不如金麦）；
     - 「秋日田园派」（5★ 4.09×）与「谷仓满溢」（5★ 3.95×）1★~5★ 全部低于两者同档单料最佳 → 全部判为 `inferior`（不如单料）。
   - **矿物大类内跨族共享**：制造区「轻羽冠」（5.02×）同时依赖风铜矿与闪锡矿（经青铜锭）。风铜矿单料最佳为「凝辉吊坠」（5.36×），而闪锡矿没有任何单料成品 → 轻羽冠为闪锡矿的唯一出路，同时不如风铜矿单料最佳，判为 `mixed`（闪锡矿唯一成品 · 不如风铜矿 5.36×）。

## 目标 / 非目标

**目标：**

1. 将「制作推荐」以单枚 Tab 并入既有 `#tabs` 并设为默认落地页；点既有四枚类别按钮回到利润榜表格。
2. 在「制作推荐」单页内分「烹饪区」与「制造区」两段呈现，打开首页即可看全当日全部涨价条目，复用既有 `#filterbar` 星级行仅筛选烹饪区（六项复选、互斥、无 `☆`）。
3. 在 `assets/engine.js` 提供精简纯函数 `Engine.recommend(model, opts)`（约 180–220 行），输出按区段、共享优先带、材料分栏与产物族组织的纯数据，零像素计算、零 DOM 依赖、全口径透传。
4. 用纯 CSS 暖纸卡片看板替代手算像素 SVG 流程图：每道产物族一张卡（带物品头像、排名/主推标、内嵌 `1★~5★` 利润条与配方芯片），将单列高度压缩约 5 倍，并清晰呈现同档位三态多料对比结论。
5. 保持零依赖、`file://` 直开、纯内存状态与既有四条能力零回归。

**非目标：**

1. 不引入任何前端框架、路由库、打包工具或 CSS 框架。
2. 不改动 `model.compute()` 既有的成本、售价、星级推算与涨价判定逻辑，不改动 `data/` 数据文件、`build.py` 或采集工具。
3. 不绘制 SVG 连线流程图，也不在引擎层计算任何像素坐标或估算字体宽度。
4. 不使用 `localStorage` / `sessionStorage` / cookie。
5. 不做导出、历史跨天对比或库存数量录入。

## 关键决策

### 决策一：`#tabs` 合并为单枚「制作推荐」Tab，页内分「烹饪区 / 制造区」两段

**做法**：`#tabs` 顺序为「全部 / 成品 / 半成品 / 涨价链 | 制作推荐」，共 5 枚原生 `button`；首次进入默认激活「制作推荐」。推荐页内部自上而下依次渲染「烹饪区（烹饪 · 磨坊）」与「制造区（手工 · 熔炉 · 制革 · 纺织）」，任一区无候选产物时自动隐藏，两区都有内容时顶部摘要条提供计数与锚点跳转。

**理由**：实测历史每日行情 100% 是「2 个烹饪材料族 + 1 个制造大类」。旧方案在 `#tabs` 拆成「烹饪类 / 制造类」两枚 Tab，用户每天打开只能看到 2 个烹饪料，必须多点一次才能看当天的矿物/木材/皮/奇波素材/石材，且只勾制造材料时会落在空烹饪页。单页双区让每日全部 3 个涨价条目一次看全，同时保持 `#tabs` 紧贴单行、不新增全局导航条。

**备选**：
- 保留「烹饪类 / 制造类」双 Tab：每天多一次切换且存在跨类盲区，已否决。
- 拆出独立顶部模式切换条：多占一行纵向空间，违背复用 `#tabs` 诉求，已否决。

### 决策二：引擎与视图彻底解耦——纯数据 `Engine.recommend` + 纯 CSS 看板排版

**做法**：在 `assets/engine.js` 新增纯函数 `recommend(model, opts)`，只输出业务语义结构（区段、共享卡、条目分组、材料分栏、产物族卡片、星级数组、三态判定与对比明细），**不包含任何 `x/y/w/h/midY` 坐标或字宽估算**。视图层全部使用标准 CSS Grid / Flexbox 排版，并复用 `assets/app.js` 已有的 `avatarClass()`、`avatarInner()` 与 `openItem()`。

**理由**：旧方案在 `engine.js` 中写入约 970 行像素估算与 SVG 折线几何代码，导致不同字体/缩放/窄屏极易裁切错位、大类合并节出现大面积空白，且与站点原有暖纸头像风格割裂。去掉像素图引擎后，内核代码量减少约 75%，可测试性更强，视觉也与既有站点融为一体。

**备选**：保留 SVG 连线但改用渲染后 `getBoundingClientRect` 动态连线。因需要维护窗口 resize 重绘、滚动容器重算与多车道横滚，复杂度高于收益，已由用户确认采用纯 CSS 看板方案。

### 决策三：一族一卡 + 内嵌星级利润条（解决 5 倍高度膨胀与非单调可见性）

**做法**：同一产物族只渲染一张卡片：
- 烹饪区多档产物在卡内嵌入一行紧凑横向星级条（`1★` 至 `5★`），逐格显示利润比并高亮当前筛选下的峰值星级（如金麦面包高亮 `4★ 3.70×`）；点击某一星级格直接调用 `openItem(该星级商品名, true)`，点击卡片其余位置打开代表档位详情抽屉。
- 单档产物（制造区全部 + 烹饪区单档特调菜）在标题旁标「单档」徽标，不占星级条行。
- 复用 `#filterbar` 的六项复选星级行（`全部 / ★~★★★★★`，与「全部」互斥，无 `☆`；仅在烹饪区有候选产物时显示，且只过滤烹饪区）：选中星级子集后，卡片仅渲染所选档位并按所选档位重算代表档位、峰值星级与分栏排序；单档烹饪产物仅在「全部」下渲染。

**理由**：同一道菜的 1★~5★ 配方结构完全一致，旧方案按 `(族, 档)` 拆成 5 张 94px 重复大卡，导致 20261205/1206 单列高达 7800–7900px（90–120 卡），要滚过 5 张暖洋洋炖菜才看到第 2 道菜。改为一族一卡内嵌星级条后，20261203（19 族）、20261205（26 族）、20261206（19 族）的卡片数直接压缩 5 倍，且读者能在同一视线内横向对比 1★~5★ 的非单调变化。

### 决策四：以展开后的涨价原材料族 `risenFams` 作为唯一溯源基准

**做法**：
1. 将 `opts.entries` 展开为生效涨价原材料族集合 `activeRawFams`（大类展开为其下 `category === '原材料'` 的全部家族，材料族条目取自身）。
2. 对每条 `row.risen` 非空的产物行，沿 `model.recipeFor()` 递归回溯其所依赖的属于 `activeRawFams` 的原材料族集合 `risenFams`；遇到 `RISE_STOP_ITEMS`（当前为 `木炭`）立即终止向下游传导（与 `model.compute()` 的 `riseSub` 语义完全一致）。
3. 若某大类与其子材料族被同时勾选（如 `矿物` + `风铜矿`），展示归栏时该子族归入其独立条目栏并从大类子栏中排除，避免重复渲染；`activeRawFams` 与共享判定仍按并集统一计算。

**理由**：`model.compute()` 的 `row.risen` 在勾选大类时只记录大类名（如 `["矿物"]`），无法区分大类内部的单料产物（空铁矿 → 旋转小马音乐盒）与跨族共享产物（风铜矿 + 闪锡矿 → 轻羽冠）。统一回溯到 `risenFams` 后，「勾选两个材料族」与「勾选一个大类内部多族共享」走完全同一套判定与去重逻辑，零特判。

### 决策五：同档位三态多料判定（纠正数学误区并覆盖唯一出路边界）

**先澄清数学事实**：对于任意可核算产物（`sell > 0, cost > 0`），利润比 `ratio = sell / cost` 与毛利率 `margin = (sell - cost) / sell = 1 - 1 / ratio` 互为严格单调递增函数，二者排序与大小比较**完全等价**。本设计不再编造两者不同向，卡片同时展示利润比（主数字）与毛利率（辅助数字），统一以 `ratio` 比较。

**判定规则**（基于当前这批勾选的**同一次 `model.compute()`** 输出，不发起二次计算）：
1. 在同区段（`cook` / `craft`）内，按 `(rawFam, tier)` 建立单料参照表 `singleRef`：仅取 `risenFams.length === 1`、非终端半成品（即 `category === '成品'`）且 `ratio != null` 的行，记录该 `(rawFam, tier)` 下最高的 `ratio` 及对应产物族名。
2. 对每条 `risenFams.length >= 2` 且 `ratio != null` 的展示行，在**同一 `tier`**下逐个比对 `u ∈ risenFams`：
   - 若所有 `u` 在同档位均无单料参照（例如全选场景下所有料理都用了 ≥2 种涨价料）→ **`regular`（无单料参照）**，不做优劣判定；
   - 否则将 `risenFams` 分为三组：
     - `betterThan`：`singleRef(u, tier)` 存在且 `row.ratio > ref.ratio`（严格大于）
     - `soleOutlet`：`singleRef(u, tier)` 不存在（该多料产物是 `u` 在本区同档的唯一出路，如矿物中的闪锡矿 → 轻羽冠）
     - `worseOrEq`：`singleRef(u, tier)` 存在且 `row.ratio <= ref.ratio`
   - 裁定：
     - `worseOrEq.length === 0` → **`superior`（双料更优）**：绝对优于所涉全部有参照单料；
     - `worseOrEq.length > 0 && (betterThan.length > 0 || soleOutlet.length > 0)` → **`mixed`（仅优于弱料 / 兼顾唯一出路）**：附结构化对比文案，如「优于 金沙南瓜(5.05×) · 不如 金麦(10.36×)」或「闪锡矿唯一成品 · 不如 风铜矿(5.36×)」；
     - `worseOrEq.length > 0 && betterThan.length === 0 && soleOutlet.length === 0` → **`inferior`（不如单料）**：低于所涉全部单料最佳。
3. **产物族卡片级汇总**：卡片取当前可见档位中 `ratio` 最高者为代表档位 `bestTier`（并列取高星），卡片主判定取 `bestTier.verdict`；若同一族内不同可见档位的 `verdict` 存在分歧，对应档位格附带独立标记与 `title` 提示。

**理由**：彻底消除了旧设计的三个隐患——① 不再跨星级拿 5★ 去压 1★；② 面对「南瓜杰克蛋糕（5.64×）」和「轻羽冠（5.02×）」这类真实折中/唯一出路产物，不再粗暴一刀切打入「不推荐」，而是把真实权衡透明交给玩家；③ 全选场景自然回落 `regular`，不会整页灰化。

### 决策六：共享优先带去重 + 材料分栏联动，保留各单料自身最优

**做法**：
- 每个区段（及大类内部存在跨子族共享产物时，如矿物内的轻羽冠）将 `risenFams.length >= 2` 的产物去重归入顶部的「跨料共享区」，每族只渲染一张卡片，按 `superior → mixed → regular → inferior`、同档按 `bestRatio` 降序排列。
- 下方单料分栏只列 `risenFams` 恰好为该单料的产物，按 `bestRatio` 降序排，第 1 张可核算成品恒标 `★ 单料最优`（即使顶部已有 `superior` 双料主推，下方单料栏仍标出各材料不混料时的最佳去向，方便玩家按库存自由选择）。
- 若某材料族没有单料产物、仅参与了共享区产物（如矿物中的「闪锡矿」、食材中的「苦阳果 / 汁石」），该材料族保留紧凑分栏并展示指向共享卡的关联引导（点击聚焦/滚动到该共享卡，悬停双向高亮），不误判为「今日无产物」。
- 鼠标悬停或键盘聚焦任一共享卡时，利用 `data-fams` 属性双向高亮下方对应的材料分栏边框。

### 决策七：大类横向并列与形态自适应

**做法**：
- 大类展开为其下所有有产物的原材料族子栏，子栏按各自代表最优利润比降序排列（仅参与共享的原料按其最佳共享产物利润比参与排序）。
- **常规多卡大类**（如石材 2 栏、矿物 4 栏、木材 2 栏、皮 2 栏、作物 10 栏）：子栏横向并列，设合理栏宽（如 `minmax(260px, 1fr)` / 横滚最小栏宽 `260px`），既实现石材「坚岩 | 尘石」、矿物「4 矿石」的一屏对比，又在窄屏或 10 栏作物时平滑横向滚动、不截断文字。
- **单卡多族大类**（满足子栏数 ≥ 5 且每子栏卡片数 ≤ 1，如奇波素材 8 族各 1 张卡）：自动切换为响应式多列卡片网格（`grid-template-columns: repeat(auto-fill, minmax(240px, 1fr))`），一屏排成 3–4 列 × 2 行，避免拉出 1648px 细长横条。
- 无任何产物的原材料族收拢在大类底部一行紧凑「今日无产物原料」胶囊条中，超过 12 个截断并注「等 N 个」。

### 决策八：完整口径透传与数据驱动

**做法**：`renderRecommend()` 调用 `Engine.recommend(model, { entries: state.risenGroups, tiers: state.recTiers, compute: { rate: state.rate, sellMode: state.sellMode, costUplift: state.costUplift, lowestTier: state.lowestTier, sameTierCost: state.sameTierCost } })`，修复旧实现硬编码三个成本开关为 `true` 的缺陷。引擎与测试一律从 `model` 动态计算，不写死全库物品数、行数或卡片像素尺寸。

## 数据结构约定（`Engine.recommend`）

```js
// 输入
Engine.recommend(model, {
  entries: ['红茄', '丰盈玉米', '矿物'], // 按勾选顺序
  tiers: [],                              // 烹饪区复选星级（空数组 = 全部含单档；[1..5] 子集）
  compute: {
    rate: 0.35,
    sellMode: 'all',                      // 'all' | 'chain'
    costUplift: true,
    lowestTier: true,
    sameTierCost: true
  }
})

// 输出（纯数据，无 DOM，无像素坐标）
{
  entries: ['红茄', '丰盈玉米', '矿物'],
  tiers: [],
  cook: ZoneResult,
  craft: ZoneResult,
  summary: {
    entries: 3,
    cookFamilies: 19,
    craftFamilies: 8,
    sharedCount: 2,
    hasCookAny: true,    // 忽略 tiers 筛选前烹饪区是否有候选（用于决定是否显示 #filterbar）
    hasCraftAny: true
  }
}

// ZoneResult
{
  zone: 'cook' | 'craft',
  hasAny: true,          // 未套用 tiers 筛选前是否存在候选产物
  filteredEmpty: false,  // hasAny 为真但套用 tiers 后为空
  shared: [ FamilyCard, ... ],  // 跨条目共享产物（每族 1 张）
  groups: [
    // 材料族条目：kind = 'fam'，lanes 含 1 栏
    // 大类条目：kind = 'group'，lanes 含该大类有产物子族（横向并列），shared 含大类内跨子族共享卡（如轻羽冠），emptyFams 含无产物子族
    {
      entry: '矿物',
      kind: 'group' | 'fam',
      compactGrid: false,       // 大类子栏多且每栏 <=1 卡时为 true（如奇波素材）
      shared: [ FamilyCard, ... ],
      lanes: [
        {
          family: '空铁矿',
          bestRatio: 9.18,
          cards: [ FamilyCard, ... ],       // 单料产物族卡（第 1 张成品带 star: true）
          sharedRefs: [ { family: '轻羽冠', verdict: 'mixed', bestRatio: 5.02 } ] // 指向共享卡的关联
        }
      ],
      emptyFams: ['焰光石原石', ...]
    }
  ],
  stats: { entries, families, shared, stars }
}

// FamilyCard
{
  family: '暖洋洋炖菜',
  category: '成品' | '半成品',
  station: '烹饪',
  half: false,           // 终端半成品为 true
  star: true,            // 主推标（双料 superior 或单料第 1 成品）
  starRole: 'superior' | 'single' | null,
  risenFams: ['丰盈玉米', '红茄'],
  verdict: 'superior' | 'mixed' | 'inferior' | 'regular',
  verdictMixedTiers: false,
  comparisons: [         // 多料同档对比明细
    { rawFam: '丰盈玉米', refFamily: '南瓜杰克蛋糕', refRatio: 6.27, relation: 'better' | 'worse' | 'sole' }
  ],
  bestTier: 5,
  bestName: '臻品暖洋洋炖菜',
  bestRatio: 8.01,
  bestMargin: 0.875,
  complete: true,
  isSingleTier: false,   // true = 仅 tier 0 单档
  tiers: [
    { tier: 1, name: '普通暖洋洋炖菜', ratio: 7.79, margin: 0.872, sell: ..., cost: ..., complete: true, isPeak: false, verdict: 'superior' },
    // ...
  ],
  recipe: [              // 按 bestName 解析的直接配方
    { name: '臻品红茄酱', qty: 1, risen: true, missing: false }
  ]
}
```

> **跨区共享归属补充**：若某个共享产物的 `risenFams` 全部来自同一个大类条目内部（例如只勾选「矿物」时的「轻羽冠」），归入该大类容器的 `group.shared`，使之紧贴矿物子栏上方；若跨越两个不同勾选条目（例如「红茄」+「丰盈玉米」→「暖洋洋炖菜」，或同时勾「矿物」+「风铜矿」+「凝形晶核」→「凝辉吊坠」），归入区段顶层的 `zone.shared`，并可同时在关联材料栏的 `sharedRefs` 中给出跳转提示。

## 风险 / 权衡

1. **默认视图变为「制作推荐」（BREAKING）**：老用户打开默认不再直接看到全量表格。缓解：`#tabs` 仍在内容区最显眼位置，点「全部 / 成品 / 半成品 / 涨价链」任意一枚一键回到原利润榜；不写持久化状态，刷新行为可预期；`README.md` 清晰说明。
2. **大类全选或极端多选时页面较长**：勾选全部 50+ 材料时烹饪区条目较多。缓解：卡片已按族合并（比旧方案少 5 倍），单页摘要条提供「烹饪区 / 制造区」锚点跳转，复选星级筛选可迅速收窄，多栏区支持平滑横向滚动且不压缩文字。
3. **同族不同星级出现三态判定分歧**：当前数据中同一道菜 1★~5★ 判定一致，但未来新增配方可能出现某档 `superior`、另一档 `mixed`。缓解：引擎对每个档位独立算 `verdict`，卡片标 `verdictMixedTiers`，并在对应星级格上附加颜色提示与 `title` 说明。
4. **缺价格 / 成本不全产物**：缺价产物无法计算 `ratio`。缓解：卡片照常展示并标「数据不全」，排在所在栏末尾，不参与主推星标与单料参照表竞争；配料中缺价项以红色虚线下划线标出。
5. **与既有未 stage 实现的衔接**：当前工作区存在上一版旧方案未提交的代码改动（`assets/engine.js` 等）。缓解：实施阶段须先对照 `HEAD` 清理旧方案残留的 `craftGraph` 与三面板 `viewCook/viewCraft` 代码，再按本设计全新实现，避免两套代码混杂。
6. **可访问性与窄屏适配**：共享卡与单料栏的视觉层级不能只靠颜色区分。缓解：三态判定均带清晰中文徽标文字（`双料更优` / `优于 X · 不如 Y` / `不如单料`），主推卡带 `★` 与说明文字；`#tabs` 与星级芯片均为原生 `button` 支持键盘操作；卡片与星级格提供焦点样式与清晰 `title`。

## 迁移计划

**实施步骤**

1. **清理旧草案残留（若工作区存在未提交的旧版 `craftGraph` 实现）**：回到干净的 `HEAD` 前端基线（仅保留用户已确认的数据文件状态，不动 `data/` 有效数据），确认基线 `node tools/test_engine.js` 全绿。
2. **实现引擎层（`assets/engine.js`）**：新增 `stationZone`、`rawRiseSources`、`buildRecommendations` 与 UMD 导出的 `recommend(model, opts)`（可辅助导出 `stationZone` 便于单测）；`createModel` 与 `compute` 保持零改动。
3. **改造页面结构（`index.html`）**：`#tabs` 保留 4 枚 `data-cat` 按钮 + `span.tabs-sep` + 1 枚 `data-page="recommend"` 按钮；`#viewBoard` 包裹既有表格与待补面板（默认 `hidden`）；新增 `#viewRecommend` 面板承载摘要条与双区看板；`#filterbar` 的提示文案节点加 `id="starHint"`。
4. **实现视图与交互（`assets/app.js`）**：扩展内存状态 `page: 'recommend'`、`recTiers: []`；改造 `#tabs`、`#filterbar` 绑定与 `syncPage()`；实现 `renderRecommend()`（双区、共享优先带、大类横向子栏/奇波紧凑网格、复用 `avatarClass/avatarInner` 的族卡与内嵌星级条、点击星级格或卡片调 `openItem()`、共享卡与分栏双向悬停高亮）。
5. **编写暖纸风格样式（`assets/style.css`）**：新增 `.tabs-sep`、`[data-page="recommend"]` 控件隐藏规则、推荐摘要条、双区段、共享优先带、三态徽标、分栏与自适应网格、产物族卡片、内嵌星级利润条、配方芯片与窄屏适配样式。
6. **补齐测试与文档**：在 `tools/test_engine.js` 中新增 `Engine.recommend` 全面断言并跑通；手工在浏览器中检查 1280px 与 360px 视口、`file://` 直开、全部真实行情组合与切换交互；更新 `README.md`。

**兼容性与回滚**

- 改动仅涉及 `index.html`、`assets/engine.js`、`assets/app.js`、`assets/style.css`、`tools/test_engine.js` 与 `README.md`；CI 静态发布流与 `build.py` 无需修改。
- 无数据迁移、无浏览器存储污染，回滚只需单次 `git revert`。

## 待确认问题

当前无未决问题。以下三项核心架构决策已在重新提案阶段与用户明确确认：

1. **展现形态与星级粒度**：采用「按材料分栏卡片看板 + 一族一卡内嵌星级条」，废除手算像素坐标与 SVG 流程图。
2. **视图入口与烹饪/制造组织**：在 `#tabs` 合并为单枚「制作推荐」Tab（设为默认视图），页内分烹饪区 / 制造区呈现，复用 `#filterbar` 六项复选星级行仅筛选烹饪区。
3. **多涨价料判定口径**：采用同星级档位对比 + 三态判定（`superior` 双料更优 / `mixed` 仅优于弱料或兼顾唯一出路 / `inferior` 不如单料，无单料参照回落 `regular`），并修正旧设计中关于毛利率与利润比不等价的错误表述。
