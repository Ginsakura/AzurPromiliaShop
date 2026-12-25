/*!
 * engine.js —— 集市利润计算引擎（纯函数，无依赖）
 * 浏览器里挂到 window.ShopEngine，Node 里 module.exports。
 *
 * 口径说明：
 *   基础价 base      = 原价；若截图带 35% 徽标（price_basis = 涨后），则 base = 标价 / (1 + rate)
 *   材料单价 unit    = 原材料取 base（涨价时 ×(1+rate)）；半成品优先按配方递归计算
 *   售价 sell        = 产物 base × (1 + rate)，当「全部按涨价价」或该产物处于涨价链上时
 *   利润比 ratio     = sell / cost
 *   食材星级         = 配方里的食材默认按最低星级（普通）计价
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ShopEngine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var DEFAULT_TIER_PREFIXES = ['普通', '优质', '卓越', '稀有', '传说'];

  // 涨价终点：物品自己可以随上游材料涨价，但不把涨价传给使用它的产物。
  // 为什么硬编码而不放 items.csv：采集流水线 tools/apply_live.py 用固定列清单重写 CSV，
  // 新增列会被静默抹掉，机制会在下一次并表时无声失效。
  //
  // 木炭：实测依据是木材涨价时木炭自己会涨（1 → 2），可四种矿物锭（配方里都带木炭×1）不涨。
  // 盐：盐是磨坊产出的料理半成品，配方「尘石 ×3」只是取材巧合。游戏公告里的涨价条目「石」
  //     指石材（尘石 / 坚岩）这类被加工成砖与摆件的材料，不指盐。若让涨价穿透盐，勾「石材」
  //     时烹饪区会凭空冒出红茄烘蛋 / 茄红肉丸 / 卷卷蛋饼 / 滋滋盐焗肉四族，把石材表现成
  //     一个横跨烹饪与制造的大类。盐自身仍随尘石涨价，只是不往下游料理传导。
  var RISE_STOP_ITEMS = ['木炭', '盐'];

  function round(v, d) {
    if (v == null || !isFinite(v)) return null;
    var p = Math.pow(10, d == null ? 2 : d);
    return Math.round(v * p) / p;
  }

  function stripPrefix(name, prefixes) {
    for (var i = 0; i < prefixes.length; i++) {
      var p = prefixes[i];
      if (name.length > p.length && name.indexOf(p) === 0) return name.slice(p.length);
    }
    return name;
  }

  function fmt(n, digits) {
    if (n == null || !isFinite(n)) return '—';
    var v = round(n, digits == null ? 0 : digits);
    return v.toLocaleString('zh-CN', {
      minimumFractionDigits: digits == null ? 0 : digits,
      maximumFractionDigits: digits == null ? 0 : digits
    });
  }

  /**
   * @param {{items:Array, recipes:Array, config?:Object}} data
   */
  function createModel(data) {
    var cfg = data.config || {};
    var prefixes = cfg.tierPrefixes && cfg.tierPrefixes.length ? cfg.tierPrefixes : DEFAULT_TIER_PREFIXES;
    var starRates = cfg.starRates || { 1: 1.0, 2: 1.25, 3: 1.5, 4: 2.0, 5: 2.5 };
    var starOverride = cfg.starOverride || {};
    function rateOf(tier) { return starRates[String(tier || 1)] || starRates[1] || 1; }
    // 实测过星级的族优先用自己的倍率（金麦这种廉价作物走等差，不能套通用阶梯）
    function rateFor(family, tier) {
      var row = starOverride[family];
      var t = tier || 1;
      if (row && row.length >= t && row[t - 1] > 0) return row[t - 1];
      return rateOf(t);
    }
    function tierNumber(name, item) {
      if (item && item.tier) return item.tier;
      for (var i = 0; i < prefixes.length; i++) {
        if (name.indexOf(prefixes[i]) === 0) return i + 1;
      }
      return 0;
    }
    var items = (data.items || []).map(function (it) {
      var tier = Number(it.tier) || 0;
      if (!tier) {
        for (var i = 0; i < prefixes.length; i++) {
          if (it.name.indexOf(prefixes[i]) === 0) { tier = i + 1; break; }
        }
      }
      return Object.assign({}, it, { tier: tier, family: stripPrefix(it.name, prefixes) });
    });

    var byName = new Map();
    var byFamily = new Map();
    items.forEach(function (it) {
      byName.set(it.name, it);
      if (!byFamily.has(it.family)) byFamily.set(it.family, []);
      byFamily.get(it.family).push(it);
    });
    byFamily.forEach(function (list) { list.sort(function (a, b) { return a.tier - b.tier; }); });

    var recipeOf = new Map();   // 产物 -> [{ingredient, qty}]
    var usedIn = new Map();     // 材料 -> [产物]
    (data.recipes || []).forEach(function (r) {
      if (!recipeOf.has(r.product)) recipeOf.set(r.product, []);
      recipeOf.get(r.product).push(r);
      if (!usedIn.has(r.ingredient)) usedIn.set(r.ingredient, []);
      usedIn.get(r.ingredient).push(r.product);
    });

    // 原材料分组（供“今日行情”选择）：大类 + 家族两种粒度
    var groups = new Map();
    var materialFamilies = new Map();
    items.forEach(function (it) {
      if (it.category !== '原材料') return;
      if (!groups.has(it.group)) groups.set(it.group, []);
      groups.get(it.group).push(it);
      if (!materialFamilies.has(it.family)) materialFamilies.set(it.family, []);
      materialFamilies.get(it.family).push(it);
    });

    // 同族共用配方：高星变体（优质X）常常没有自己的截图，直接沿用同族配方
    function recipeFor(name) {
      var own = recipeOf.get(name);
      if (own && own.length) return own;
      var it = byName.get(name);
      if (!it) return [];
      var list = byFamily.get(it.family) || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].name === name) continue;
        var r = recipeOf.get(list[i].name);
        if (r && r.length) return r;
      }
      return [];
    }

    // 同族里找「有标价」的那一档，用作推导价格的基准
    function priceSibling(name) {
      var it = byName.get(name);
      if (!it) return null;
      var list = byFamily.get(it.family) || [];
      var best = null;
      for (var i = 0; i < list.length; i++) {
        var sib = list[i];
        if (sib.price == null) continue;
        if (!best) { best = sib; continue; }
        var dNew = Math.abs((sib.tier || 1) - (it.tier || 1));
        var dOld = Math.abs((best.tier || 1) - (it.tier || 1));
        if (dNew < dOld) best = sib;
      }
      return best;
    }

    // 升星：产物星级 = floor(Σ(份数×原料星级) / Σ份数)，小数部分 = 升一星的概率。
    // 所以「稳出 N★」= 全部原料都是 N★；只升一部分时按加权平均给概率。
    function starPlan(name) {
      var rec = recipeFor(name);
      if (!rec.length) return null;
      var totalQty = 0, parts = [];
      rec.forEach(function (r) {
        totalQty += r.qty;
        parts.push({ name: r.ingredient, qty: r.qty });
      });
      var rows = [];
      for (var t = 2; t <= 5; t++) {
        var avgHalf = 1 + (t - 1) / 2;      // 一半份数升到 t ★ 时的加权平均
        var baseHalf = Math.floor(avgHalf + 1e-9);
        rows.push({
          tier: t,
          avgAll: t,                         // 全部升到 t ★ → 平均正好 t
          avgHalf: avgHalf,
          baseHalf: baseHalf,                // 保底星级
          chanceHalf: Math.round((avgHalf - baseHalf) * 100) / 100  // 再升一星的概率
        });
      }
      return { totalQty: totalQty, parts: parts, rows: rows };
    }

    var model = {
      items: items,
      byName: byName,
      byFamily: byFamily,
      recipeOf: recipeOf,
      recipeFor: recipeFor,
      priceSibling: priceSibling,
      rateOf: rateOf,
      rateFor: rateFor,
      starOverride: starOverride,
      starPlan: starPlan,
      usedIn: usedIn,
      groups: groups,
      materialFamilies: materialFamilies,
      prefixList: prefixes,
      config: cfg,
      categoryOf: function (name) { var it = byName.get(name); return it ? it.category : ''; },
      hasRecipe: function (name) { return recipeFor(name).length > 0; }
    };

    model.compute = function (opts) { return compute(model, opts || {}); };
    model.flatten = function (name, opts) { return flatten(model, name, opts || {}); };
    model.defaultState = function () {
      return {
        rate: typeof cfg.riseRate === 'number' ? cfg.riseRate : 0.35,
        sellMode: 'all',
        costUplift: true,
        lowestTier: true,
        sameTierCost: true,
        risenGroups: (cfg.defaultRisenGroups || []).slice()
      };
    };
    return model;
  }

  function compute(model, opts) {
    var rate = typeof opts.rate === 'number' ? opts.rate : 0.35;
    var sellMode = opts.sellMode || 'all';           // 'all' | 'chain'
    var costUplift = opts.costUplift !== false;
    var lowestTier = opts.lowestTier !== false;
    // 同星级成本：N★ 商品按 N★ 原料计价（缺档回落到不高于它的最高档）
    var sameTierCost = opts.sameTierCost !== false;
    var risenGroups = new Set(opts.risenGroups || []);

    var baseMemo = new Map();
    function basePrice(name) {
      if (baseMemo.has(name)) return baseMemo.get(name);
      var it = model.byName.get(name);
      var v = null;
      if (it && it.price != null) {
        // 「涨后」标价是游戏 ceil(原价×倍率) 显示出来的，反算取 floor 才还原得准
        v = it.basis === '涨后' ? Math.floor(it.price / (1 + rate)) : it.price;
      } else if (it) {
        // 没标价的高星变体：用同族有价的那档按星级倍率推（2★=1.25、3★=1.5…）
        // 实测过的族走自己的倍率表，例如金麦链路 2★ 是 1.56 而不是 1.25
        var sib = model.priceSibling(name);
        if (sib) {
          var sibBase = sib.basis === '涨后' ? Math.floor(sib.price / (1 + rate)) : sib.price;
          var rSelf = model.rateFor(it.family, it.tier), rSib = model.rateFor(sib.family, sib.tier);
          v = Math.round(sibBase * rSelf / rSib);
        }
      }
      baseMemo.set(name, v);
      return v;
    }

    function resolve(name) {
      var it = model.byName.get(name);
      // 配方里写的是族名（如「新月薯」），库里只有带星级的全名，按族落到最低星级
      var fam = model.byFamily.get(it ? it.family : name);
      if (!fam || !fam.length) return name;
      if (!lowestTier && it) return name;
      for (var i = 0; i < fam.length; i++) {
        if (fam[i].price != null) return fam[i].name;
      }
      return fam[0].name;
    }

    // 同星级取料：优先正好 T★，没有就取不高于 T 的最高档，再没有就取最低有价档
    function pickTier(name, tier) {
      if (!sameTierCost || !lowestTier || !tier || tier <= 1) return resolve(name);
      var it = model.byName.get(name);
      var fam = model.byFamily.get(it ? it.family : name);
      if (!fam || !fam.length) return name;
      var lower = null, higher = null;
      for (var i = 0; i < fam.length; i++) {
        if (fam[i].price == null) continue;
        var t = fam[i].tier;
        if (t === tier) return fam[i].name;
        if (t < tier && (!lower || t > lower.tier)) lower = fam[i];
        if (t > tier && (!higher || t < higher.tier)) higher = fam[i];
      }
      if (lower) return lower.name;
      if (higher) return higher.name;
      return resolve(name);
    }

    // 涨价终点清单在文件顶部（RISE_STOP_ITEMS）：自身照涨，但不向下游贡献。
    var riseStop = new Set(RISE_STOP_ITEMS);

    var risenMemo = new Map();
    // 自身判定：自己的家族/大类命中，或任一原料给出了涨价贡献。
    // 行的 ↑、售价加成（chain 口径）、涨价链筛选与计数都用这个视角。
    function risenSelf(name, visiting) {
      if (risenMemo.has(name)) return risenMemo.get(name);
      var stack = visiting || new Set();
      if (stack.has(name)) return null;
      stack.add(name);
      var out = new Set();
      var it = model.byName.get(name);
      if (it) {
        // 命中大类（如「奇波素材」用的 group）或具体家族（如「糖心包菜」）都算涨价
        if (it.group && risenGroups.has(it.group)) out.add(it.group);
        if (it.family && risenGroups.has(it.family)) out.add(it.family);
      }
      var rec = model.recipeFor(name);
      for (var i = 0; i < rec.length; i++) {
        // 原料按「贡献」取值：终点物品在这里返回空，涨价就此截断
        var sub = riseSub(resolve(rec[i].ingredient), stack);
        if (sub) sub.forEach(function (g) { out.add(g); });
      }
      stack.delete(name);
      var val = out.size ? Array.from(out) : null;
      risenMemo.set(name, val);
      return val;
    }

    // 作为原料时的贡献：终点物品一律不给下游贡献（包括它自己被直接点名涨价的情况）。
    // 只是「查表 + 转调」，所以 risenMemo 仍然只按物品名单键缓存，不存在两种视角互相污染。
    function riseSub(name, visiting) {
      if (riseStop.has(name)) return null;
      return risenSelf(name, visiting);
    }

    var costMemo = new Map();
    function unitCost(name, stack) {
      if (costMemo.has(name)) return costMemo.get(name);
      var st = stack || new Set();
      var it = model.byName.get(name);
      if (st.has(name)) {
        return { unit: null, complete: false, cycle: true, parts: [], hasRecipe: model.hasRecipe(name) };
      }
      st.add(name);
      var rec = model.recipeFor(name);
      // 原材料一律按市场价算：它就算有配方（硬木=软木×3、坚岩砖=坚岩×3），
      // 也是「能买到的原料」，成本口径应该跟着商店走，不然下游全被手搓价压低。
      var isRaw = it && it.category === '原材料';
      var res;
      if (rec.length && !isRaw) {
        var total = 0, complete = true, missing = [], parts = [];
        var ownTier = it && it.tier ? it.tier : 0;
        for (var i = 0; i < rec.length; i++) {
          var ing = pickTier(rec[i].ingredient, ownTier);
          var sub = unitCost(ing, st);
          var unit = sub.unit;
          var subtotal = unit == null ? null : unit * rec[i].qty;
          if (unit == null) { complete = false; missing.push(ing); }
          else total += subtotal;
          if (!sub.complete) complete = false;
          parts.push({
            name: ing,
            requested: rec[i].ingredient,
            qty: rec[i].qty,
            unit: unit,
            subtotal: subtotal,
            complete: sub.complete,
            hasRecipe: sub.hasRecipe,
            risen: risenSelf(ing),   // 材料自己涨没涨，与产物行是否标涨无关
            note: rec[i].note || ''
          });
        }
        res = { unit: total, complete: complete, parts: parts, missing: missing, hasRecipe: true };
      } else {
        var b = basePrice(name);
        if (b == null) {
          res = { unit: null, complete: false, parts: [], hasRecipe: rec.length > 0, missing: [name] };
        } else {
          var ri = risenSelf(name);
          var mult = (costUplift && ri) ? 1 + rate : 1;
          var unit = mult > 1 ? Math.ceil(b * mult) : b;  // 涨价时按游戏显示值（向上取整）
          res = { unit: unit, complete: true, parts: [], hasRecipe: rec.length > 0,
                  risen: ri, base: b, mult: mult };
        }
      }
      st.delete(name);
      costMemo.set(name, res);
      return res;
    }

    function sellPrice(name) {
      var b = basePrice(name);
      if (b == null) return null;
      var ri = risenSelf(name);
      var boosted = sellMode === 'all' ? true : !!ri;
      var mult = boosted ? 1 + rate : 1;
      // 涨价时游戏显示 ceil(原价×倍率)
      var value = boosted && mult > 1 ? Math.ceil(b * mult) : b;
      return { value: value, base: b, mult: mult, boosted: boosted, risen: ri };
    }

    var rows = [];
    model.items.forEach(function (it) {
      if (!model.hasRecipe(it.name)) return;
      var c = unitCost(it.name);
      var s = sellPrice(it.name);
      var cost = c.unit;
      var sell = s ? s.value : null;
      var complete = c.complete && sell != null && cost > 0;
      var ratio = complete ? sell / cost : null;
      rows.push({
        name: it.name,
        category: it.category,
        kind: it.kind || '',
        tier: it.tier,
        group: it.group,
        station: it.station || '',
        confidence: it.confidence,
        source: it.source,
        note: it.note,
        sell: sell,
        sellBase: s ? s.base : null,
        sellMult: s ? s.mult : 1,
        boosted: s ? s.boosted : false,
        risen: s ? s.risen : null,
        cost: cost,
        costComplete: c.complete,
        missing: c.missing || [],
        profit: complete ? sell - cost : null,
        margin: complete ? (sell - cost) / sell : null,
        ratio: ratio,
        direct: c.parts
      });
    });

    rows.sort(function (a, b) {
      if (a.ratio == null && b.ratio == null) return a.name.localeCompare(b.name, 'zh');
      if (a.ratio == null) return 1;
      if (b.ratio == null) return -1;
      return b.ratio - a.ratio;
    });

    var rated = rows.filter(function (r) { return r.ratio != null; });
    var summary = {
      products: rows.length,
      rated: rated.length,
      avgRatio: rated.length ? rated.reduce(function (s, r) { return s + r.ratio; }, 0) / rated.length : null,
      best: rated.length ? rated[0] : null,
      worst: rated.length ? rated[rated.length - 1] : null,
      boostedCount: rows.filter(function (r) { return r.boosted && r.risen; }).length
    };

    return {
      rows: rows,
      summary: summary,
      rate: rate,
      sellMode: sellMode,
      costUplift: costUplift,
      lowestTier: lowestTier,
      sameTierCost: sameTierCost,
      risenGroups: Array.from(risenGroups),
      basePrice: basePrice,
      risenInfo: function (n) { return risenSelf(n); },
      unitCost: function (n) { return unitCost(n); },
      sellPrice: sellPrice
    };
  }

  /* ============================================================
     饱食度效率榜（纯数据）
     - 入参：{ compute, highEnergy } —— compute 与 recommend 相同的五项口径
       （rate / sellMode / costUplift / lowestTier / sameTierCost）；
       highEnergy=true 时按「高能量饮食法」给饱食度 +10% 并向上取整（0 仍为 0）
     - 出参：{ rows, total, missing }
       rows    仅在允许清单（料理 / 食材 / 药材）内且饱食度有值的物品行，每项
               { name, tier, group, baseSatiety, satiety, cost, sell, perCost, perSell }；
               baseSatiety 是 CSV 原始值；satiety 是本次生效值（未开启时等于原始值，
               开启后为 ceil(原始值 × 1.1)）；效率用生效值计算。
               默认按 饱食度÷成本 降序，缺失置底、同值按名称
       total   允许清单内的行总数
       missing 其中缺饱食度的行数（0 是合法饱食度，不算缺失）
     - 成本、售价复用与利润榜相同的引擎递归口径；返回纯数据，无副作用
     ============================================================ */
  var SATIETY_GROUPS = { '料理': 1, '食材': 1, '药材': 1 };

  // 「高能量饮食法」：饱食度 +10%，游戏内向上取整。
  // 用整数运算，避免 30 * 1.1 = 33.000000000000004 被 Math.ceil 算成 34。
  function highEnergySatiety(base) {
    return Math.floor((base * 11 + 9) / 10);
  }

  function satietyRank(model, opts) {
    opts = opts || {};
    var co = opts.compute || {};
    var highEnergy = opts.highEnergy === true;
    var comp = compute(model, {
      rate: typeof co.rate === 'number' ? co.rate : 0.35,
      sellMode: co.sellMode || 'all',
      costUplift: co.costUplift !== false,
      lowestTier: co.lowestTier !== false,
      sameTierCost: co.sameTierCost !== false,
      risenGroups: Array.isArray(co.risenGroups) ? co.risenGroups : []
    });
    var rows = [];
    var total = 0;
    var missing = 0;
    model.items.forEach(function (it) {
      if (!SATIETY_GROUPS[it.group]) return;
      total++;
      var baseSat = it.satiety == null || it.satiety === '' ? null : Number(it.satiety);
      if (baseSat == null || !isFinite(baseSat) || baseSat < 0) { missing++; return; }
      var sat = highEnergy ? highEnergySatiety(baseSat) : baseSat;
      var c = comp.unitCost(it.name);
      var s = comp.sellPrice(it.name);
      var cost = c && c.complete && c.unit != null && c.unit > 0 ? c.unit : null;
      var sell = s && s.value != null && s.value > 0 ? s.value : null;
      rows.push({
        name: it.name,
        tier: it.tier,
        group: it.group,
        baseSatiety: baseSat,
        satiety: sat,
        cost: cost,
        sell: sell,
        perCost: cost == null ? null : sat / cost,
        perSell: sell == null ? null : sat / sell
      });
    });
    rows.sort(function (a, b) {
      if (a.perCost == null && b.perCost == null) return a.name.localeCompare(b.name, 'zh');
      if (a.perCost == null) return 1;
      if (b.perCost == null) return -1;
      if (b.perCost !== a.perCost) return b.perCost - a.perCost;
      return a.name.localeCompare(b.name, 'zh');
    });
    return { rows: rows, total: total, missing: missing };
  }

  /* ============================================================
     制作推荐（纯数据）
     - 入参：{ entries, tiers, compute }
       entries  已勾选的涨价条目（大类或材料族，保持勾选顺序）
       tiers    烹饪区星级复选（1★–5★；空数组 = 全部）
       compute  compute 的五个口径参数（rate / sellMode / costUplift / lowestTier / sameTierCost）
     - 出参：{ entries, tiers, cook, craft, summary }，全部是纯数据，不含 DOM 或像素坐标
     - 两个区段共用同一次 model.compute() 结果，看板与利润榜口径保持一致
     ============================================================ */
  var COOK_STATIONS = { '烹饪': 1, '磨坊': 1 };
  var CRAFT_STATIONS = { '手工': 1, '熔炉': 1, '制革': 1, '纺织': 1 };
  var VERDICT_RANK = { superior: 0, mixed: 1, regular: 2, inferior: 3 };

  // 工位 → 区段：烹饪 / 磨坊 归烹饪区，手工 / 熔炉 / 制革 / 纺织 归制造区
  function stationZone(row) {
    var s = row && typeof row === 'object' ? row.station : row;
    if (!s) return null;
    if (COOK_STATIONS[s]) return 'cook';
    if (CRAFT_STATIONS[s]) return 'craft';
    return null;
  }

  function recommend(model, opts) {
    opts = opts || {};

    var entries = [];
    var seenEntry = {};
    (Array.isArray(opts.entries) ? opts.entries : []).forEach(function (n) {
      if (typeof n !== 'string' || !n || seenEntry[n]) return;
      seenEntry[n] = 1;
      entries.push(n);
    });

    var tiers = [];
    (Array.isArray(opts.tiers) ? opts.tiers : []).forEach(function (t) {
      t = Number(t);
      if (t >= 1 && t <= 5 && tiers.indexOf(t) < 0) tiers.push(t);
    });
    tiers.sort(function (a, b) { return a - b; });

    function emptyZone(zone) {
      return {
        zone: zone, hasAny: false, filteredEmpty: false, shared: [], groups: [],
        stats: { entries: 0, families: 0, shared: 0, stars: 0 }
      };
    }

    var comp = opts.compute || {};
    var computeOpts = {
      rate: typeof comp.rate === 'number' ? comp.rate : 0.35,
      sellMode: comp.sellMode || 'all',
      costUplift: comp.costUplift !== false,
      lowestTier: comp.lowestTier !== false,
      sameTierCost: comp.sameTierCost !== false,
      risenGroups: entries
    };

    // ---- 条目展开：大类 → 其下原材料族；材料族 → 自身 ----
    var sel = [];
    var activeRawFams = [];
    function noteFam(f) { if (activeRawFams.indexOf(f) < 0) activeRawFams.push(f); }
    entries.forEach(function (name) {
      if (model.groups.has(name)) {
        var fams = [];
        model.groups.get(name).forEach(function (it) {
          if (it.category !== '原材料') return;
          if (fams.indexOf(it.family) < 0) fams.push(it.family);
          noteFam(it.family);
        });
        sel.push({ name: name, kind: 'group', fams: fams });
      } else if (model.materialFamilies.has(name)) {
        noteFam(name);
        sel.push({ name: name, kind: 'fam', fams: [name] });
      }
      // 没有归属的名字（未归类）直接忽略
    });

    if (!activeRawFams.length) {
      var summaryEmpty = {
        entries: entries.length, cookFamilies: 0, craftFamilies: 0, sharedCount: 0,
        hasCookAny: false, hasCraftAny: false
      };
      return { entries: entries, tiers: tiers, cook: emptyZone('cook'), craft: emptyZone('craft'), summary: summaryEmpty };
    }

    var activeFamSet = new Set(activeRawFams);
    var famRank = {};
    activeRawFams.forEach(function (f, i) { famRank[f] = i; });
    function famSort(a, b) {
      var ra = famRank[a] == null ? 9999 : famRank[a];
      var rb = famRank[b] == null ? 9999 : famRank[b];
      return ra - rb || a.localeCompare(b, 'zh');
    }

    // 大类与子族同勾时：子族独立成栏，并从大类子栏里排除
    var directSel = {};
    sel.forEach(function (s) { if (s.kind === 'fam') directSel[s.name] = 1; });
    var famEntry = {};
    sel.forEach(function (s, i) {
      if (s.kind === 'group') {
        s.laneFams = s.fams.filter(function (f) { return !directSel[f]; });
        s.laneFams.forEach(function (f) { if (famEntry[f] == null) famEntry[f] = i; });
      } else {
        s.laneFams = [s.name];
      }
    });
    sel.forEach(function (s, i) { if (s.kind === 'fam') famEntry[s.name] = i; });

    // 同一次 compute：五口径 + 勾选条目作为 risenGroups
    var res = model.compute(computeOpts);

    function resolveName(n) {
      var it = model.byName.get(n);
      var fam = model.byFamily.get(it ? it.family : n);
      if (!fam || !fam.length) return n;
      if (!computeOpts.lowestTier && it) return n;
      for (var i = 0; i < fam.length; i++) if (fam[i].price != null) return fam[i].name;
      return fam[0].name;
    }
    function familyOf(n) { var it = model.byName.get(n); return it ? it.family : n; }

    // ---- 溯源：产物实际依赖的、属于 activeRawFams 的原材料族 ----
    // 与 compute 的 risenSelf 同一口径：遇 RISE_STOP_ITEMS 截断，不再向下游传导。
    var traceMemo = new Map();
    function traceFams(name, visiting) {
      if (traceMemo.has(name)) return traceMemo.get(name);
      var stack = visiting || new Set();
      if (stack.has(name)) return new Set();
      stack.add(name);
      var out = new Set();
      var it = model.byName.get(name);
      if (it && it.category === '原材料' && activeFamSet.has(it.family)) {
        out.add(it.family);
      } else {
        var rec = model.recipeFor(name);
        for (var i = 0; i < rec.length; i++) {
          var ing = resolveName(rec[i].ingredient);
          if (RISE_STOP_ITEMS.indexOf(ing) >= 0) continue;
          traceFams(ing, stack).forEach(function (f) { out.add(f); });
        }
      }
      stack.delete(name);
      traceMemo.set(name, out);
      return out;
    }

    // ---- 行分流：只留成品 / 半成品，按工位归区 ----
    var works = [];
    res.rows.forEach(function (r) {
      if (r.category !== '成品' && r.category !== '半成品') return;
      var zone = stationZone(r);
      if (!zone) return;
      var fams = Array.from(traceFams(r.name)).sort(famSort);
      if (!fams.length) return;
      works.push({ row: r, zone: zone, fams: fams, family: familyOf(r.name), half: false });
    });

    // ---- 中间半成品：被本区段成品直接引用 → 不单独成卡；其余半成品是终端 → 保留虚线卡 ----
    var middle = { cook: {}, craft: {} };
    res.rows.forEach(function (r) {
      if (r.category !== '成品') return;
      var zone = stationZone(r);
      if (!zone) return;
      model.recipeFor(r.name).forEach(function (p) {
        var ing = resolveName(p.ingredient);
        var it = model.byName.get(ing) || model.byName.get(p.ingredient);
        if (it && it.category === '半成品') middle[zone][it.family] = 1;
      });
    });
    works = works.filter(function (w) {
      if (w.row.category !== '半成品') return true;
      if (middle[w.zone][w.family]) return false;
      w.half = true;
      return true;
    });

    var zoneCand = { cook: [], craft: [] };
    works.forEach(function (w) { zoneCand[w.zone].push(w); });

    // ---- 单料成品参照表：同区段、同 (原料族, 档位) 下最强的单料成品 ----
    function buildSingleRef(list) {
      var ref = new Map();
      list.forEach(function (w) {
        var r = w.row;
        if (w.half || r.category !== '成品' || r.ratio == null || w.fams.length !== 1) return;
        var key = w.fams[0] + '|' + r.tier;
        var cur = ref.get(key);
        if (!cur || r.ratio > cur.ratio) ref.set(key, { ratio: r.ratio, family: w.family });
      });
      return ref;
    }

    // ---- 同档位三态：多料产物 vs 各原料的单料最强产物 ----
    function rowVerdict(w, ref) {
      var r = w.row;
      if (r.ratio == null || w.fams.length < 2) return { verdict: 'regular', comparisons: [] };
      var comps = [], refs = 0, better = 0, worse = 0, sole = 0;
      w.fams.forEach(function (f) {
        var hit = ref.get(f + '|' + r.tier);
        if (!hit) {
          comps.push({ rawFam: f, refFamily: '', refRatio: null, relation: 'sole' });
          sole++;
          return;
        }
        refs++;
        if (r.ratio > hit.ratio) {
          comps.push({ rawFam: f, refFamily: hit.family, refRatio: hit.ratio, relation: 'better' });
          better++;
        } else {
          comps.push({ rawFam: f, refFamily: hit.family, refRatio: hit.ratio, relation: 'worse' });
          worse++;
        }
      });
      var verdict;
      if (!refs) verdict = 'regular';
      else if (!worse) verdict = 'superior';
      else if (better || sole) verdict = 'mixed';
      else verdict = 'inferior';
      return { verdict: verdict, comparisons: verdict === 'regular' ? [] : comps };
    }

    function cmpTier(a, b) {
      var ar = a.ratio, br = b.ratio;
      if (ar == null && br == null) return a.tier - b.tier;
      if (ar == null) return -1;
      if (br == null) return 1;
      if (ar !== br) return ar > br ? 1 : -1;
      return a.tier - b.tier;
    }

    function cardRecipe(row) {
      return (row && row.direct ? row.direct : []).map(function (p) {
        return { name: p.name, qty: p.qty, risen: !!(p.risen && p.risen.length), missing: p.unit == null };
      });
    }

    // 一族一卡：可见档位 → 星级数组；代表档位取利润比最高者
    function makeCard(f, allW, visW, ref) {
      var first = allW[0];
      var isSingleTier = allW.every(function (w) { return !w.row.tier; });
      var tiersOut = visW.map(function (w) {
        var r = w.row;
        var v = rowVerdict(w, ref);
        return {
          tier: r.tier,
          name: r.name,
          ratio: r.ratio,
          margin: r.margin,
          sell: r.sell,
          cost: r.cost,
          complete: !!(r.costComplete && r.ratio != null),
          isPeak: false,
          verdict: v.verdict,
          comparisons: v.comparisons
        };
      }).sort(function (a, b) { return a.tier - b.tier; });

      var best = null, peak = null;
      tiersOut.forEach(function (t) {
        if (!best || cmpTier(t, best) > 0) best = t;
        if (!peak || cmpTier(t, peak) > 0) peak = t;
      });
      tiersOut.forEach(function (t) { t.isPeak = t === peak; });

      var vset = {};
      tiersOut.forEach(function (t) { vset[t.verdict] = 1; });

      var famUnion = [];
      visW.forEach(function (w) {
        w.fams.forEach(function (f2) { if (famUnion.indexOf(f2) < 0) famUnion.push(f2); });
      });
      famUnion.sort(famSort);

      var bestW = null;
      visW.forEach(function (w) { if (w.row.name === best.name) bestW = w; });

      return {
        family: f,
        category: first.row.category,
        station: first.row.station || '',
        half: !!first.half,
        star: false,
        starRole: null,
        risenFams: famUnion,
        verdict: best.verdict,
        verdictMixedTiers: Object.keys(vset).length > 1,
        comparisons: best.comparisons || [],
        bestTier: best.tier,
        bestName: best.name,
        bestRatio: best.ratio,
        bestMargin: best.margin,
        complete: best.complete,
        isSingleTier: isSingleTier,
        tiers: tiersOut,
        recipe: cardRecipe(bestW && bestW.row)
      };
    }

    function sortCards(a, b) {
      var ar = a.bestRatio, br = b.bestRatio;
      if (ar == null && br == null) return a.family.localeCompare(b.family, 'zh');
      if (ar == null) return 1;
      if (br == null) return -1;
      return br - ar || a.family.localeCompare(b.family, 'zh');
    }

    function sortShared(a, b) {
      var ra = VERDICT_RANK[a.verdict] == null ? 9 : VERDICT_RANK[a.verdict];
      var rb = VERDICT_RANK[b.verdict] == null ? 9 : VERDICT_RANK[b.verdict];
      if (ra !== rb) return ra - rb;
      var ar = a.bestRatio, br = b.bestRatio;
      if (ar == null && br == null) return a.family.localeCompare(b.family, 'zh');
      if (ar == null) return 1;
      if (br == null) return -1;
      return br - ar || a.family.localeCompare(b.family, 'zh');
    }

    function buildZone(zone) {
      var list = zoneCand[zone];
      var hasAny = list.length > 0;
      var tierSet = (zone === 'cook' && tiers.length) ? new Set(tiers) : null;
      var visList = list.filter(function (w) {
        if (!tierSet) return true;
        return w.row.tier > 0 && tierSet.has(w.row.tier);
      });
      var ref = buildSingleRef(list);

      var allByFam = new Map();
      list.forEach(function (w) {
        if (!allByFam.has(w.family)) allByFam.set(w.family, []);
        allByFam.get(w.family).push(w);
      });
      var visByFam = new Map();
      visList.forEach(function (w) {
        if (!visByFam.has(w.family)) visByFam.set(w.family, []);
        visByFam.get(w.family).push(w);
      });

      var cards = [];
      visByFam.forEach(function (visW, f) {
        cards.push(makeCard(f, allByFam.get(f) || visW, visW, ref));
      });

      // ---- 单料分栏 / 共享卡分拣 ----
      var laneCards = new Map();
      var zoneShared = [];
      var groupShared = {};
      cards.forEach(function (c) {
        if (c.risenFams.length === 1) {
          var lf = c.risenFams[0];
          if (!laneCards.has(lf)) laneCards.set(lf, []);
          laneCards.get(lf).push(c);
          return;
        }
        var idxs = {};
        var count = 0;
        c.risenFams.forEach(function (f) {
          var idx = famEntry[f];
          if (idx == null) return;
          if (!idxs[idx]) { idxs[idx] = 1; count++; }
        });
        var keys = Object.keys(idxs);
        var host = count === 1 ? sel[Number(keys[0])] : null;
        if (host && host.kind === 'group') {
          var gi = Number(keys[0]);
          if (!groupShared[gi]) groupShared[gi] = [];
          groupShared[gi].push(c);
        } else {
          zoneShared.push(c);
        }
      });

      zoneShared.sort(sortShared);
      Object.keys(groupShared).forEach(function (k) { groupShared[k].sort(sortShared); });
      function markStar(c) {
        c.star = c.verdict === 'superior';
        c.starRole = c.star ? 'superior' : null;
      }
      zoneShared.forEach(markStar);
      Object.keys(groupShared).forEach(function (k) { groupShared[k].forEach(markStar); });

      var allShared = zoneShared.slice();
      Object.keys(groupShared).forEach(function (k) { allShared = allShared.concat(groupShared[k]); });
      allShared.sort(sortShared);

      function buildLane(f) {
        var laneList = (laneCards.get(f) || []).slice().sort(sortCards);
        var refs = [];
        allShared.forEach(function (c) {
          if (c.risenFams.indexOf(f) >= 0) {
            refs.push({ family: c.family, verdict: c.verdict, bestRatio: c.bestRatio });
          }
        });
        var starred = false;
        laneList.forEach(function (c) {
          if (!starred && c.category === '成品' && c.complete && c.bestRatio != null) {
            c.star = true;
            c.starRole = 'single';
            starred = true;
          }
        });
        var bestRatio = null;
        laneList.forEach(function (c) {
          if (c.bestRatio != null && (bestRatio == null || c.bestRatio > bestRatio)) bestRatio = c.bestRatio;
        });
        return { family: f, bestRatio: bestRatio, cards: laneList, sharedRefs: refs };
      }

      function sortLanes(a, b) {
        var ar = a.bestRatio, br = b.bestRatio;
        if (ar == null && br == null) return a.family.localeCompare(b.family, 'zh');
        if (ar == null) return 1;
        if (br == null) return -1;
        return br - ar || a.family.localeCompare(b.family, 'zh');
      }

      var groups = [];
      sel.forEach(function (s, i) {
        if (s.kind === 'group') {
          var lanes = [];
          var emptyFams = [];
          s.laneFams.forEach(function (f) {
            var lane = buildLane(f);
            if (lane.cards.length || lane.sharedRefs.length) lanes.push(lane);
            else emptyFams.push(f);
          });
          lanes.sort(sortLanes);
          var gshared = (groupShared[i] || []).slice();
          if (!lanes.length && !gshared.length) return;
          var compactGrid = lanes.length >= 5 && lanes.every(function (l) { return l.cards.length <= 1; });
          groups.push({
            entry: s.name,
            kind: 'group',
            compactGrid: compactGrid,
            shared: gshared,
            lanes: lanes,
            emptyFams: emptyFams
          });
        } else {
          var lane1 = buildLane(s.name);
          if (!lane1.cards.length && !lane1.sharedRefs.length) return;
          groups.push({ entry: s.name, kind: 'fam', compactGrid: false, shared: [], lanes: [lane1], emptyFams: [] });
        }
      });

      var families = 0, stars = 0, sharedCount = zoneShared.length;
      zoneShared.forEach(function (c) { families++; if (c.star) stars++; });
      groups.forEach(function (g) {
        g.shared.forEach(function (c) { families++; if (c.star) stars++; sharedCount++; });
        g.lanes.forEach(function (l) {
          l.cards.forEach(function (c) { families++; if (c.star) stars++; });
        });
      });

      return {
        zone: zone,
        hasAny: hasAny,
        filteredEmpty: hasAny && visList.length === 0,
        shared: zoneShared,
        groups: groups,
        stats: { entries: groups.length, families: families, shared: sharedCount, stars: stars }
      };
    }

    var cook = buildZone('cook');
    var craft = buildZone('craft');

    return {
      entries: entries,
      tiers: tiers,
      cook: cook,
      craft: craft,
      summary: {
        entries: entries.length,
        cookFamilies: cook.stats.families,
        craftFamilies: craft.stats.families,
        sharedCount: cook.stats.shared + craft.stats.shared,
        hasCookAny: cook.hasAny,
        hasCraftAny: craft.hasAny
      }
    };
  }

  /** 递归展开为纯原材料需求（每 1 单位产物） */
  function flatten(model, name, opts) {
    var rate = typeof opts.rate === 'number' ? opts.rate : 0.35;
    var lowestTier = opts.lowestTier !== false;
    var sameTierCost = opts.sameTierCost !== false;
    var risenGroups = new Set(opts.risenGroups || []);
    var costUplift = opts.costUplift !== false;

    function resolve(n) {
      var it = model.byName.get(n);
      var fam = model.byFamily.get(it ? it.family : n);
      if (!fam || !fam.length) return n;
      if (!lowestTier && it) return n;
      for (var i = 0; i < fam.length; i++) if (fam[i].price != null) return fam[i].name;
      return fam[0].name;
    }
    // 与成本口径一致：摊料时也按「产物星级」取同档原料
    function pickTier(n, tier) {
      if (!sameTierCost || !lowestTier || !tier || tier <= 1) return resolve(n);
      var it = model.byName.get(n);
      var fam = model.byFamily.get(it ? it.family : n);
      if (!fam || !fam.length) return n;
      var lower = null, higher = null;
      for (var i = 0; i < fam.length; i++) {
        if (fam[i].price == null) continue;
        var t = fam[i].tier;
        if (t === tier) return fam[i].name;
        if (t < tier && (!lower || t > lower.tier)) lower = fam[i];
        if (t > tier && (!higher || t < higher.tier)) higher = fam[i];
      }
      if (lower) return lower.name;
      if (higher) return higher.name;
      return resolve(n);
    }
    function basePrice(n) {
      var it = model.byName.get(n);
      if (!it || it.price == null) return null;
      return it.basis === '涨后' ? it.price / (1 + rate) : it.price;
    }
    // 摊料表用：判断「这个叶子原材料自己涨没涨」。
    // 这里刻意不查 riseStop —— 摊料表要如实标出每种原料的现价状态（木炭确实涨到 2），
    // 涨价终点的作用范围只到「产物行是否标涨」，改成本口径会让账算错。
    function isRisen(n, stack) {
      var st = stack || new Set();
      if (st.has(n)) return false;
      st.add(n);
      var it = model.byName.get(n);
      if (it && it.group && risenGroups.has(it.group)) return true;
      var rec = model.recipeFor(n);
      for (var i = 0; i < rec.length; i++) if (isRisen(resolve(rec[i].ingredient), st)) return true;
      return false;
    }

    var out = new Map();
    var rootTier = (model.byName.get(name) || {}).tier || 0;
    (function walk(n, mult, stack, tier) {
      if (stack.has(n) || mult <= 0) return;
      var rec = model.recipeFor(n);
      if (!rec.length) {
        var b = basePrice(n);
        var up = costUplift && isRisen(n) ? 1 + rate : 1;
        var unit = b == null ? null : (up > 1 ? Math.ceil(b * up) : b);
        var cur = out.get(n) || { name: n, qty: 0, unit: unit, risen: isRisen(n) };
        cur.qty += mult;
        out.set(n, cur);
        return;
      }
      var next = new Set(stack); next.add(n);
      rec.forEach(function (r) { walk(pickTier(r.ingredient, tier), mult * r.qty, next, tier); });
    })(name, 1, new Set(), rootTier);

    return Array.from(out.values())
      .map(function (r) {
        return Object.assign({}, r, { subtotal: r.unit == null ? null : r.unit * r.qty });
      })
      .sort(function (a, b) { return (b.subtotal || 0) - (a.subtotal || 0); });
  }

  /** 反查：哪些产物用到了这个材料（直接 / 间接） */
  function consumersOf(model, name, directOnly) {
    var hits = [];
    model.items.forEach(function (it) {
      if (!model.hasRecipe(it.name) || it.name === name) return;
      var rec = model.recipeOf.get(it.name) || [];
      var direct = rec.some(function (r) { return r.ingredient === name; });
      if (direct || (!directOnly && flatten(model, it.name, {}).some(function (x) { return x.name === name; }))) {
        hits.push({ product: it.name, direct: direct });
      }
    });
    return hits;
  }

  return {
    version: '1.0.0',
    createModel: createModel,
    consumersOf: consumersOf,
    flatten: function (model, name, opts) { return flatten(model, name, opts || {}); },
    recommend: recommend,
    satietyRank: satietyRank,
    stationZone: stationZone,
    fmt: fmt,
    round: round
  };
});
