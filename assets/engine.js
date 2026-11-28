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

    // 原材料分组（供“今日行情”选择）
    var groups = new Map();
    items.forEach(function (it) {
      if (it.category !== '原材料') return;
      if (!groups.has(it.group)) groups.set(it.group, []);
      groups.get(it.group).push(it);
    });

    var model = {
      items: items,
      byName: byName,
      byFamily: byFamily,
      recipeOf: recipeOf,
      usedIn: usedIn,
      groups: groups,
      prefixList: prefixes,
      config: cfg,
      categoryOf: function (name) { var it = byName.get(name); return it ? it.category : ''; },
      hasRecipe: function (name) { var r = recipeOf.get(name); return !!r && r.length > 0; }
    };

    model.compute = function (opts) { return compute(model, opts || {}); };
    model.flatten = function (name, opts) { return flatten(model, name, opts || {}); };
    model.defaultState = function () {
      return {
        rate: typeof cfg.riseRate === 'number' ? cfg.riseRate : 0.35,
        sellMode: 'all',
        costUplift: true,
        lowestTier: true,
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
    var risenGroups = new Set(opts.risenGroups || []);

    var baseMemo = new Map();
    function basePrice(name) {
      if (baseMemo.has(name)) return baseMemo.get(name);
      var it = model.byName.get(name);
      var v = null;
      if (it && it.price != null) {
        v = it.basis === '涨后' ? it.price / (1 + rate) : it.price;
      }
      baseMemo.set(name, v);
      return v;
    }

    function resolve(name) {
      if (!lowestTier) return name;
      var it = model.byName.get(name);
      if (!it) return name;
      var fam = model.byFamily.get(it.family);
      if (!fam || fam.length < 2) return name;
      for (var i = 0; i < fam.length; i++) {
        if (fam[i].price != null) return fam[i].name;
      }
      return name;
    }

    var risenMemo = new Map();
    function risenInfo(name, visiting) {
      if (risenMemo.has(name)) return risenMemo.get(name);
      var stack = visiting || new Set();
      if (stack.has(name)) return null;
      stack.add(name);
      var out = new Set();
      var it = model.byName.get(name);
      if (it && it.group && risenGroups.has(it.group)) out.add(it.group);
      var rec = model.recipeOf.get(name) || [];
      for (var i = 0; i < rec.length; i++) {
        var sub = risenInfo(resolve(rec[i].ingredient), stack);
        if (sub) sub.forEach(function (g) { out.add(g); });
      }
      stack.delete(name);
      var val = out.size ? Array.from(out) : null;
      risenMemo.set(name, val);
      return val;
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
      var rec = model.recipeOf.get(name) || [];
      var res;
      if (rec.length) {
        var total = 0, complete = true, missing = [], parts = [];
        for (var i = 0; i < rec.length; i++) {
          var ing = resolve(rec[i].ingredient);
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
            risen: risenInfo(ing),
            note: rec[i].note || ''
          });
        }
        res = { unit: total, complete: complete, parts: parts, missing: missing, hasRecipe: true };
      } else {
        var b = basePrice(name);
        if (b == null) {
          res = { unit: null, complete: false, parts: [], hasRecipe: false, missing: [name] };
        } else {
          var ri = risenInfo(name);
          var mult = (costUplift && ri) ? 1 + rate : 1;
          res = { unit: b * mult, complete: true, parts: [], hasRecipe: false, risen: ri, base: b, mult: mult };
        }
      }
      st.delete(name);
      costMemo.set(name, res);
      return res;
    }

    function sellPrice(name) {
      var b = basePrice(name);
      if (b == null) return null;
      var ri = risenInfo(name);
      var boosted = sellMode === 'all' ? true : !!ri;
      var mult = boosted ? 1 + rate : 1;
      return { value: b * mult, base: b, mult: mult, boosted: boosted, risen: ri };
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
        tier: it.tier,
        group: it.group,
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
      risenGroups: Array.from(risenGroups),
      basePrice: basePrice,
      risenInfo: function (n) { return risenInfo(n); },
      unitCost: function (n) { return unitCost(n); },
      sellPrice: sellPrice
    };
  }

  /** 递归展开为纯原材料需求（每 1 单位产物） */
  function flatten(model, name, opts) {
    var rate = typeof opts.rate === 'number' ? opts.rate : 0.35;
    var lowestTier = opts.lowestTier !== false;
    var risenGroups = new Set(opts.risenGroups || []);
    var costUplift = opts.costUplift !== false;

    function resolve(n) {
      if (!lowestTier) return n;
      var it = model.byName.get(n);
      if (!it) return n;
      var fam = model.byFamily.get(it.family);
      if (!fam || fam.length < 2) return n;
      for (var i = 0; i < fam.length; i++) if (fam[i].price != null) return fam[i].name;
      return n;
    }
    function basePrice(n) {
      var it = model.byName.get(n);
      if (!it || it.price == null) return null;
      return it.basis === '涨后' ? it.price / (1 + rate) : it.price;
    }
    function isRisen(n, stack) {
      var st = stack || new Set();
      if (st.has(n)) return false;
      st.add(n);
      var it = model.byName.get(n);
      if (it && it.group && risenGroups.has(it.group)) return true;
      var rec = model.recipeOf.get(n) || [];
      for (var i = 0; i < rec.length; i++) if (isRisen(resolve(rec[i].ingredient), st)) return true;
      return false;
    }

    var out = new Map();
    (function walk(n, mult, stack) {
      if (stack.has(n) || mult <= 0) return;
      var rec = model.recipeOf.get(n) || [];
      if (!rec.length) {
        var b = basePrice(n);
        var up = costUplift && isRisen(n) ? 1 + rate : 1;
        var cur = out.get(n) || { name: n, qty: 0, unit: b == null ? null : b * up, risen: isRisen(n) };
        cur.qty += mult;
        out.set(n, cur);
        return;
      }
      var next = new Set(stack); next.add(n);
      rec.forEach(function (r) { walk(resolve(r.ingredient), mult * r.qty, next); });
    })(name, 1, new Set());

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
