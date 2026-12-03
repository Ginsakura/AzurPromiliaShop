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
  // 实测依据：木材涨价时木炭自己会涨（1 → 2），可四种矿物锭（配方里都带木炭×1）不涨。
  var RISE_STOP_ITEMS = ['木炭'];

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
    fmt: fmt,
    round: round
  };
});
