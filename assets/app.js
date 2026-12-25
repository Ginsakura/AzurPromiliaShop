/* ============================================================
   app.js —— 集市利润台交互层
   数据来自 data/shop-data.js（由 build.py 生成）
   ============================================================ */
(function () {
  'use strict';

  var DATA = window.SHOP_DATA;
  var Engine = window.ShopEngine;
  if (!DATA || !Engine) {
    document.body.innerHTML =
      '<div style="padding:48px;font-family:sans-serif;line-height:1.8">' +
      '<h2>数据还没生成</h2><p>先在项目目录执行 <code>python build.py</code>，再刷新本页。</p></div>';
    return;
  }

  var OVER_HTTP = location.protocol === 'http:' || location.protocol === 'https:';
  // 涨价行情的四个来源状态：远端命中 / 远端缺当日数据 / 用户手动点选 / 未与远端同步
  var RISE_SOURCES = ['remote', 'remote-empty', 'manual', 'local'];
  var model = null;         // 由 start() 建立
  var cfg = {};
  var state = null;
  var last = null;          // 最近一次计算结果
  var activeName = null;    // 当前抽屉里的物品
  var navStack = [];

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var money = function (v, d) {
    if (v == null) return '—';
    return Engine.fmt(v, d == null ? 1 : d);
  };
  var ratioText = function (v) { return v == null ? '—' : Engine.fmt(v, 2) + '×'; };
  var pct = function (v) { return v == null ? '—' : Engine.fmt(v * 100, 0) + '%'; };
  // 0 档 = 没有星级，用 ☆ 表示；1–5 档按星级重复 ★
  var tierStars = function (t) {
    var n = Number(t) || 0;
    return n > 0 ? '★'.repeat(Math.min(n, 5)) : '☆';
  };

  // 状态只存在内存里：每次加载都从默认值开始，不读写任何浏览器存储。
  function loadState() {
    var base = {
      rate: typeof cfg.riseRate === 'number' ? cfg.riseRate : 0.35,
      sellMode: 'all',
      costUplift: true,
      lowestTier: true,
      sameTierCost: true,
      risenGroups: (cfg.defaultRisenGroups || []).slice(),
      risenSource: 'local',   // remote / remote-empty / manual / local
      risenDate: null,        // 该行情适用的 UTC+8 日期键 YYYYMMDD
      riseScope: 'today',     // today / tomorrow：当前展示今日行情还是明日预告
      cat: 'risen',
      sort: 'ratio',
      dir: 'desc',
      search: '',
      sources: '*',        // '*' = 全部；否则是选中的制造源数组
      starSel: '*',        // '*' = 全部；否则是选中的星级数组（0 = 没有星级）
      page: 'board',   // board = 利润榜（默认）；satiety = 饱食度推荐；recommend = 制作推荐（入口隐藏，逻辑保留休眠）
      recTiers: [],        // 烹饪区星级复选（1–5）；空数组 = 全部（随制作推荐一起保留休眠）
      satietySort: 'perCost', // 饱食度推荐排序：perCost = 饱食度÷成本 / perSell = 饱食度÷售价（仅内存）
      highEnergyDiet: true    // 高能量饮食法（奇波餐桌：饱食度 +10% 向上取整）默认开启；仅内存，刷新恢复开启
    };
    if (base.sources !== '*' && !Array.isArray(base.sources)) base.sources = '*';
    if (base.starSel !== '*' && (!Array.isArray(base.starSel) || !base.starSel.length)) base.starSel = '*';
    if (base.riseScope !== 'today' && base.riseScope !== 'tomorrow') base.riseScope = 'today';
    if (RISE_SOURCES.indexOf(base.risenSource) < 0) base.risenSource = 'local';
    if (typeof base.risenDate !== 'string' || !/^\d{8}$/.test(base.risenDate)) base.risenDate = null;
    if (!Array.isArray(base.risenGroups)) base.risenGroups = [];
    if (base.page !== 'board' && base.page !== 'satiety') base.page = 'board';
    if (base.satietySort !== 'perSell') base.satietySort = 'perCost';
    base.recTiers = (Array.isArray(base.recTiers) ? base.recTiers : [])
      .map(Number)
      .filter(function (t) { return t >= 1 && t <= 5; })
      .filter(function (t, i, arr) { return arr.indexOf(t) === i; })
      .sort(function (a, b) { return a - b; });
    return base;
  }
  function saveState() {
    // 不使用 Web Storage：状态只保存在内存里，刷新即恢复默认。
    // 保留空实现，避免逐个改动现有交互里的调用点。
  }

  /* ---------------- 涨价行情：DoH 读取层 ---------------- */
  // 记录值 = base64(UTF-8 JSON)，JSON 形如 {"20261201":["糖心包菜",...],"20261202":[...]}
  // 键是 UTC+8 的 YYYYMMDD，只放今天与明天两条。

  // UTC+8 当日键，不依赖浏览器本地时区
  function utc8Key(offsetDays) {
    var t = Date.now() + 8 * 3600 * 1000 + (offsetDays || 0) * 86400 * 1000;
    var d = new Date(t);
    var y = d.getUTCFullYear();
    var m = d.getUTCMonth() + 1;
    var day = d.getUTCDate();
    return String(y) + (m < 10 ? '0' : '') + m + (day < 10 ? '0' : '') + day;
  }

  // 阿里云的 DNS 接口用阿里自家参数，其余端点（Cloudflare / Google）都认 dns-json
  function isAliyun(url) { return url.indexOf('dns.alidns.com') >= 0; }

  function txtFromAnswer(json) {
    var answers = (json && json.Answer) || [];
    var parts = [];
    for (var i = 0; i < answers.length; i++) {
      if (answers[i] && answers[i].type === 16 && typeof answers[i].data === 'string') {
        parts.push(answers[i].data);
      }
    }
    return parts.join('');
  }

  // TXT 值在不同 DoH 上格式不同：阿里云/Cloudflare 带引号且长值分段，Google 直接给裸串。
  // 首字符不是引号就原样返回；是引号才按 "…" 逐段拼接，并还原 \" 与 \\。
  function unquoteTxt(raw) {
    if (!raw) return '';
    if (raw.charAt(0) !== '"') return raw;
    var out = '';
    var re = /"((?:[^"\\]|\\.)*)"/g;
    var m;
    while ((m = re.exec(raw)) !== null) {
      out += m[1].replace(/\\(.)/g, '$1');
    }
    return out;
  }

  function b64ToText(b64) {
    var bin = atob(b64.replace(/\s+/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  function fetchOne(url, name) {
    var target = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'name=' + encodeURIComponent(name) +
      '&type=TXT&_=' + Date.now() + Math.random().toString(36).slice(2, 8);
    var opts = { cache: 'no-store' };
    if (!isAliyun(url)) opts.headers = { accept: 'application/dns-json' };
    return fetch(target, opts).then(function (r) {
      if (!r.ok) throw new Error(url + ' HTTP ' + r.status);
      return r.json();
    }).then(function (json) {
      var txt = unquoteTxt(txtFromAnswer(json));
      if (!txt) throw new Error(url + ' 无 TXT 记录');
      return JSON.parse(b64ToText(txt));
    });
  }

  // 按 doh 列表顺序尝试，首个成功即返回；全失败则 reject（调用方当「拉取失败」处理）
  function fetchRise() {
    var rise = cfg.rise || {};
    if (!rise.enabled || !rise.record) return Promise.reject(new Error('未开启远端行情'));
    var endpoints = Array.isArray(rise.doh) ? rise.doh.filter(Boolean) : [];
    if (!endpoints.length) return Promise.reject(new Error('未配置 DoH 端点'));
    var i = 0;
    function next(err) {
      if (i >= endpoints.length) throw err || new Error('所有 DoH 端点均失败');
      var url = endpoints[i++];
      return fetchOne(url, rise.record).catch(next);
    }
    return Promise.resolve().then(function () { return next(); });
  }

  /* ---------------- 涨价行情：状态机与横幅 ---------------- */
  var riseNote = null;   // 顶部横幅的补充说明（拉取失败时用）
  var riseDays = { today: null, tomorrow: null };  // 最近一次远端返回的日期与条目数，用于按钮副标题

  function applyRise(remote, scope, force) {
    // remote = 解码后的对象；抛错或为 null 视为「拉取失败」，保持原状态不动
    var today = utc8Key(0);
    var tomorrow = utc8Key(1);
    var todayNames = remote && remote[today];
    var tomorrowNames = remote && remote[tomorrow];
    riseDays.today = { key: today, count: Array.isArray(todayNames) ? todayNames.length : 0 };
    riseDays.tomorrow = { key: tomorrow, count: Array.isArray(tomorrowNames) ? tomorrowNames.length : 0 };
    var want = (scope === 'today' || scope === 'tomorrow')
      ? scope
      : (state.riseScope === 'tomorrow' ? 'tomorrow' : 'today');
    var names = want === 'tomorrow' ? tomorrowNames : todayNames;

    if (want === 'tomorrow' && (!Array.isArray(names) || !names.length)) {
      // 远端只写今天与明天；明天的键还没更新时，显式点击给出提示，不套固定组合
      if (force) { toast('远端还没有明日行情'); renderPresets(); renderRiseBanner(); return; }
      want = 'today';
      names = todayNames;
    }

    // 当天的手动选择优先：用户点过就以他点的为准；显式点「今日行情」时 force 覆盖
    if (want === 'today' && !force && state.risenSource === 'manual' && state.risenDate === today) {
      renderPresets();
      renderRiseBanner();
      return;
    }

    state.riseScope = want;
    if (want === 'tomorrow') {
      state.risenSource = 'remote';
      state.risenDate = tomorrow;
      state.risenGroups = names.slice();
    } else {
      state.risenSource = Array.isArray(names) && names.length ? 'remote' : 'remote-empty';
      state.risenDate = today;
      // 行情缺口：必须清零，绝不沿用旧数据或 config.json 的默认值，并立刻落盘，
      // 否则刷新后本地存储里的旧涨价会复活
      state.risenGroups = state.risenSource === 'remote' ? names.slice() : [];
    }
    saveState();
    buildChips();
    syncControls();
    render();
    renderRiseBanner();
  }

  function riseFailed() {
    // 拉取失败不等于行情缺失：保留用户当前选择，只提示状态
    riseNote = '行情服务暂时连不上';
    renderRiseBanner();
  }

  function resolveRise(scope, force) {
    riseNote = null;
    var want = (scope === 'today' || scope === 'tomorrow')
      ? scope
      : (state.riseScope === 'tomorrow' ? 'tomorrow' : 'today');
    if (!OVER_HTTP) {
      renderRiseBanner();
      if (force) toast('离线打开时无法拉取远端行情');
      return Promise.resolve();
    }
    return fetchRise().then(function (remote) {
      applyRise(remote, want, !!force);
    }).catch(function () {
      riseFailed();
    });
  }

  function renderRiseBanner() {
    var el = $('riseBanner');
    if (!el) return;
    var src = state.risenSource;
    var html = '';
    if (riseNote) {
      html = '<b>暂时无法获取涨价信息</b>' +
        '<span>' + esc(riseNote) + '。下面是本地保留的上一次行情（' + esc(state.risenDate || '未知日期') + '），' +
        '可能已过期，请以游戏内为准。</span>';
    } else if (state.riseScope === 'tomorrow') {
      html = '<b>正在预览明日行情</b>' +
        '<span>当前按 ' + esc(state.risenDate || utc8Key(1)) + ' 的涨价材料计算，不是今天的行情。点「今日行情」回到今天。</span>';
    } else if (src === 'remote-empty') {
      html = '<b>暂时无法获取涨价信息</b>' +
        '<span>作者还没更新今天的行情（' + esc(state.risenDate || utc8Key(0)) + '）。' +
        '在行情补上之前，页面按「今天没有材料涨价」计算，利润比与毛利都是未涨价口径。</span>';
    }
    el.innerHTML = html;
    el.hidden = !html;
    el.classList.toggle('preview', !riseNote && state.riseScope === 'tomorrow');
  }

  function dropStaleManual() {
    // 跨天后手动选择失效，交回远端判定
    if (state.risenSource === 'manual') {
      if (state.risenDate === utc8Key(0)) {
        state.riseScope = 'today';
        return false;
      }
      state.risenSource = 'local';
      state.risenDate = null;
      state.riseScope = 'today';
      saveState();
      return true;
    }
    // 明日预览跨天后失效：旧日期的材料不能当今天用
    if (state.riseScope === 'tomorrow' && state.risenDate !== utc8Key(1)) {
      state.riseScope = 'today';
      state.risenSource = 'local';
      state.risenDate = null;
      state.risenGroups = [];
      saveState();
      return true;
    }
    return false;
  }
  var clockTimer = null;
  // 待补数据底部的当前时间：浏览器本地时区，每秒刷新。
  function startClock() {
    var el = $('clock');
    if (!el) return;
    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function tick() {
      var d = new Date();
      el.textContent = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
        ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    }
    tick();
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(tick, 1000);
  }

  /* ---------------- 启动 ---------------- */
  function start(data) {
    DATA = data;
    model = Engine.createModel(DATA);
    cfg = DATA.config || {};
    state = loadState();
    saveState();   // 空实现：状态不落盘，刷新后回到默认

    $('pageTitle').textContent = cfg.title || '集市利润台';
    $('pageSubtitle').textContent = cfg.subtitle || '售价 / 成本 实时比值';
    $('buildTime').textContent = (DATA.meta && DATA.meta.builtAt) || '—';
    startClock();

    bindRate();
    bindSeg();
    bindSwitches();
    bindToolbar();
    bindFilters();
    bindRecommend();
    bindSatiety();
    bindDrawer();
    bindGuide();
    bindHeaderBubble();
    buildChips();
    renderStatus();
    renderPending();
    dropStaleManual();
    renderRiseBanner();

    $('btnReset').addEventListener('click', function () {
      var d = model.defaultState();
      state.rate = d.rate;
      state.sellMode = 'all';
      state.costUplift = true;
      state.lowestTier = true;
      state.sameTierCost = true;
      state.risenGroups = d.risenGroups;
      state.risenSource = 'local';
      state.risenDate = null;
      state.riseScope = 'today';
      syncControls();
      saveState();
      render();
      renderRiseBanner();
      resolveRise();
      toast('已恢复默认口径与今日行情');
    });

    syncControls();
    render();

    // 行情与 api/data 各自独立：谁先回来都不挡对方，各自走自己的降级路径
    resolveRise();
  }

  function bindRate() {
    var el = $('rate');
    el.addEventListener('input', function () {
      state.rate = Number(el.value) / 100;
      $('rateVal').textContent = '+' + el.value + '%';
      el.style.setProperty('--pct', el.value + '%');
      saveState();
      render();
    });
  }

  function bindSeg() {
    var seg = $('sellModeSeg');
    seg.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-mode]');
      if (!btn) return;
      state.sellMode = btn.dataset.mode;
      syncSeg();
      saveState();
      render();
    });
  }
  function syncSeg() {
    Array.prototype.forEach.call($('sellModeSeg').querySelectorAll('button'), function (b) {
      b.classList.toggle('on', b.dataset.mode === state.sellMode);
    });
    $('sellModeHint').textContent = state.sellMode === 'all'
      ? '按你的口径：所有成品都按涨价价卖出，不和行情挂钩；材料涨价只影响成本。'
      : '只有配方里直接用/间接用到所选涨价材料的商品才享受 +倍率售价。';
  }

  function bindSwitches() {
    $('costUplift').addEventListener('change', function (e) {
      state.costUplift = e.target.checked; saveState(); render();
    });
    $('lowestTier').addEventListener('change', function (e) {
      state.lowestTier = e.target.checked; saveState(); render();
    });
    $('sameTierCost').addEventListener('change', function (e) {
      state.sameTierCost = e.target.checked; saveState(); render();
    });
  }

  function bindToolbar() {
    $('search').addEventListener('input', function (e) {
      state.search = e.target.value; saveState(); render();
    });
    $('tabs').addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.page) {
        // 制作推荐：保留当前表格的类别、搜索、排序与筛选，切回来时原样恢复
        state.page = btn.dataset.page;
        saveState(); render();
        return;
      }
      if (btn.dataset.cat === undefined) return;
      // 点类别按钮 = 回利润榜并应用该类别
      state.page = 'board';
      state.cat = btn.dataset.cat;
      saveState(); render();
    });
    $('sort').addEventListener('change', function (e) {
      state.sort = e.target.value;
      state.dir = (e.target.value === 'cost') ? 'asc' : (e.target.value === 'name' ? 'asc' : 'desc');
      saveState(); render();
    });
    Array.prototype.forEach.call(document.querySelectorAll('th.sortable'), function (th) {
      th.addEventListener('click', function () {
        var key = th.dataset.sort;
        if (state.sort === key) state.dir = state.dir === 'desc' ? 'asc' : 'desc';
        else { state.sort = key; state.dir = key === 'cost' ? 'asc' : 'desc'; }
        $('sort').value = ['ratio', 'profit', 'sell', 'cost'].indexOf(key) >= 0 ? key : 'ratio';
        saveState(); render();
      });
    });
  }
  // 视图与类别共用一条 tab 栏：可见按钮始终只有一枚 .on + aria-pressed="true"
  // 三块面板互斥：board = 利润榜，satiety = 饱食度推荐，recommend = 制作推荐（入口已隐藏，逻辑保留休眠）。
  // 注意：下面 vRec 的 page !== 'risen' 是既有笔误，本变更要求它保持休眠，不修复、不删除。
  function syncPage() {
    var page = state.page === 'satiety' ? 'satiety' : (state.page === 'board' ? 'board' : 'recommend');
    var content = $('content');
    if (content) content.dataset.page = page;
    var vRec = $('viewRecommend'), vBoard = $('viewBoard'), vSat = $('viewSatiety');
    if (vRec) vRec.hidden = page !== 'risen';
    if (vBoard) vBoard.hidden = page !== 'board';
    if (vSat) vSat.hidden = page !== 'satiety';
    Array.prototype.forEach.call($('tabs').querySelectorAll('button'), function (b) {
      // 隐藏的入口按钮（hidden 的「制作推荐」）不参与高亮
      var on = b.dataset.page ? (page === b.dataset.page) : (page === 'board' && b.dataset.cat === state.cat);
      if (on && b.hidden) on = false;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function syncTabs() {
    syncPage();
  }

  /* ---------------- 侧栏 ---------------- */
  function buildChips() {
    var box = $('chips');

    // 每个材料/大类能影响多少个可核算产物（用递归展开算，一次算完）
    var famCount = {}, grpCount = {};
    model.items.forEach(function (p) {
      if (p.category === '原材料' || !model.hasRecipe(p.name)) return;
      var fams = {}, grps = {};
      try {
        model.flatten(p.name, state).forEach(function (f) {
          var it = model.byName.get(f.name) || {};
          if (it.family) fams[it.family] = 1;
          if (it.group) grps[it.group] = 1;
        });
      } catch (e) { /* 配方不完整就跳过 */ }
      Object.keys(fams).forEach(function (k) { famCount[k] = (famCount[k] || 0) + 1; });
      Object.keys(grps).forEach(function (k) { grpCount[k] = (grpCount[k] || 0) + 1; });
    });

    function chip(name, kind, count) {
      return '<button type="button" class="chip" data-kind="' + kind + '" data-name="' + esc(name) + '" title="' +
        esc(name + '：影响 ' + (count || 0) + ' 个可核算产物') + '">' +
        '<span class="up">↑</span>' + esc(name) +
        '<span class="cnt">' + (count || '·') + '</span></button>';
    }

    var fams = Array.from(model.materialFamilies.keys())
      .map(function (f) { return { name: f, n: famCount[f] || 0 }; })
      .sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name, 'zh'); });
    var groups = Array.from(model.groups.keys())
      // 名字本身就是某个材料的，已经在「材料」行里了，不重复出现在大类里
      .filter(function (g) { return !model.materialFamilies.has(g); })
      .map(function (g) { return { name: g, n: grpCount[g] || 0 }; })
      .sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name, 'zh'); });

    var FAM_SHOW = state.famShowAll ? fams.length : 14;
    var famHtml = fams.slice(0, FAM_SHOW).map(function (f) { return chip(f.name, 'family', f.n); }).join('');
    if (fams.length > FAM_SHOW) {
      famHtml += '<button type="button" class="chip more" data-more-fam="1">更多材料 ' + (fams.length - FAM_SHOW) + ' …</button>';
    }
    var grpHtml = groups.map(function (g) { return chip(g.name, 'group', g.n); }).join('');
    // 选了但库里没有的名字（比如「奇波素材」这种还没归类的标签）也显示出来，免得以为没生效
    var known = {};
    fams.forEach(function (f) { known[f.name] = 1; });
    groups.forEach(function (g) { known[g.name] = 1; });
    var ghost = (state.risenGroups || []).filter(function (n) { return !known[n]; })
      .map(function (n) {
        return '<button type="button" class="chip on ghost" data-kind="unknown" data-name="' + esc(n) +
          '" title="库里还没有归到这个名称下的材料"><span class="up">↑</span>' + esc(n) +
          '<span class="cnt">?</span></button>';
      }).join('');

    box.innerHTML =
      '<div class="chip-row"><span class="chip-label">材料</span>' + famHtml + '</div>' +
      '<div class="chip-row"><span class="chip-label">大类</span>' + grpHtml + '</div>' +
      (ghost ? '<div class="chip-row"><span class="chip-label">未归类</span>' + ghost + '</div>' : '');

    if (!box.dataset.bound) {
      box.addEventListener('click', function (e) {
        var more = e.target.closest('[data-more-fam]');
        if (more) {
          state.famShowAll = true;
          buildChips();
          return;
        }
        var btn = e.target.closest('.chip');
        if (!btn || btn.classList.contains('more')) return;
        toggleGroup(btn.dataset.name);
      });
      box.dataset.bound = '1';
    }
    renderPresets();
    syncChips();
  }

  function renderPresets() {
    var scope = state.riseScope === 'tomorrow' ? 'tomorrow' : 'today';
    var active = function (s) { return scope === s ? ' on' : ''; };
    var dateHtml = function (info) {
      var k = info && String(info.key || '');
      if (!info || !info.count || !/^\d{8}$/.test(k)) {
        return '<span class="scope-date is-empty">无数据</span>';
      }
      return '<span class="scope-date">' + k.slice(0, 4) + '-' + k.slice(4, 6) + '-' + k.slice(6, 8) + '</span>';
    };
    var html = '<div class="chip-action-row scope-row">';
    html += '<button type="button" data-rise-scope="today" class="scope' + active('today') + '" aria-pressed="' + (scope === 'today') + '" title="从远端拉取今天的涨价行情"><span class="scope-title">今日行情</span>' + dateHtml(riseDays.today) + '</button>';
    html += '<button type="button" data-rise-scope="tomorrow" class="scope' + active('tomorrow') + '" aria-pressed="' + (scope === 'tomorrow') + '" title="从远端拉取明天的涨价行情（预览）"><span class="scope-title">明日预告</span>' + dateHtml(riseDays.tomorrow) + '</button>';
    html += '</div><div class="chip-action-row action-row">';
    html += '<button type="button" data-preset="__clear" title="清空当前涨价材料">清空</button>';
    // 手动接管或明日预览时，给一个明确的「回到远端今日」出口
    if (state.risenSource === 'manual' || scope === 'tomorrow') {
      html += '<button type="button" class="refetch" data-refetch-rise="1" title="放弃当前选择，重新从 DNS 拉取今日行情">重新拉取行情</button>';
    }
    html += '</div>';
    var box = $('chipActions');
    box.innerHTML = html;
    if (box.dataset.bound === '1') return;
    box.dataset.bound = '1';
    box.addEventListener('click', function (e) {
      var scopeBtn = e.target.closest('button[data-rise-scope]');
      if (scopeBtn) {
        resolveRise(scopeBtn.dataset.riseScope, true);
        return;
      }
      var refetch = e.target.closest('button[data-refetch-rise]');
      if (refetch) {
        toast('正在重新拉取行情…');
        resolveRise('today', true);
        return;
      }
      var btn = e.target.closest('button[data-preset]');
      if (!btn) return;
      if (btn.dataset.preset === '__clear') {
        if (state.riseScope === 'tomorrow') { toast('先点「今日行情」回到今天再清空'); return; }
        state.risenGroups = [];
        markManual();
        saveState();
        syncChips();
        render();
      }
    });
  }

  function toggleGroup(g) {
    if (state.riseScope === 'tomorrow') {
      toast('明日预告仅供预览，点「今日行情」回到今天再调整');
      return;
    }
    var i = state.risenGroups.indexOf(g);
    if (i >= 0) state.risenGroups.splice(i, 1);
    else state.risenGroups.push(g);
    markManual();
    syncChips(); saveState(); render();
  }

  // 用户手动点选即接管当日行情：远端不得再覆盖，跨天才回到远端判定
  function markManual() {
    state.riseScope = 'today';
    state.risenSource = 'manual';
    state.risenDate = utc8Key(0);
    riseNote = null;
    renderRiseBanner();
    renderPresets();
  }
  function syncChips() {
    Array.prototype.forEach.call($('chips').querySelectorAll('.chip'), function (c) {
      var n = c.dataset.name;
      if (!n) return;
      c.classList.toggle('on', state.risenGroups.indexOf(n) >= 0);
    });
  }

  function renderStatus() {
    var items = model.items;
    var withPrice = items.filter(function (i) { return i.price != null; }).length;
    var noPrice = items.length - withPrice;
    var crafted = items.filter(function (i) { return model.hasRecipe(i.name); }).length;
    var needRecipe = items.filter(function (i) {
      return (i.category === '成品' || i.category === '半成品') && !model.hasRecipe(i.name);
    }).length;
    var low = items.filter(function (i) { return i.confidence === '低'; }).length;

    $('statusList').innerHTML =
      '<li><span>物品总数</span><b>' + items.length + '</b></li>' +
      '<li><span>配方条目</span><b>' + (DATA.recipes || []).length + '</b></li>' +
      '<li><span>可算成本</span><b>' + crafted + '</b></li>' +
      '<li class="' + (noPrice ? 'warn' : '') + '"><span>缺价格</span><b>' + noPrice + '</b></li>' +
      '<li class="' + (needRecipe ? 'warn' : '') + '"><span>缺配方</span><b>' + needRecipe + '</b></li>' +
      '<li><span>低置信条目</span><b>' + low + '</b></li>';

    var warns = (DATA.meta && DATA.meta.warnings) || [];
    $('warnCount').textContent = warns.length;
    $('warnList').innerHTML = warns.slice(0, 60).map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('');
    $('warnBox').hidden = warns.length === 0;
  }

  function renderPending() {
    var CAP = 10;
    var noRecipe = model.items.filter(function (i) {
      return (i.category === '成品' || i.category === '半成品') && !model.hasRecipe(i.name);
    });
    var noPrice = model.items.filter(function (i) { return i.price == null; });

    $('cntNoRecipe').textContent = noRecipe.length;
    $('cntNoPrice').textContent = noPrice.length;
    $('pendingNote').textContent = '补完 data/recipes.csv 与 data/items.csv 后重跑 python build.py';

    function pills(list, cls, withPrice, kind) {
      var shown = list.slice(0, CAP);
      var html = shown.map(function (i) {
        return '<button type="button" class="pill ' + cls + '" data-open="' + esc(i.name) + '">' + esc(i.name) +
          (withPrice && i.price != null ? '<small>' + Engine.fmt(i.price, 0) + '</small>' : '') + '</button>';
      }).join('');
      if (list.length > CAP) {
        html += '<button type="button" class="pill more" data-more="' + kind + '">还有 ' + (list.length - CAP) + ' 条 …</button>';
      }
      return html || '<span class="pending-note">都齐了</span>';
    }

    $('pendingRecipe').innerHTML = pills(noRecipe, '', true, 'recipe');
    $('pendingPrice').innerHTML = pills(noPrice, 'warn', false, 'price');
  }

  function expandPending(kind) {
    var list = model.items.filter(function (i) {
      return kind === 'recipe'
        ? ((i.category === '成品' || i.category === '半成品') && !model.hasRecipe(i.name))
        : i.price == null;
    });
    var box = kind === 'recipe' ? $('pendingRecipe') : $('pendingPrice');
    box.innerHTML = list.map(function (i) {
      return '<button type="button" class="pill' + (kind === 'price' ? ' warn' : '') + '" data-open="' + esc(i.name) + '">' +
        esc(i.name) + (kind === 'recipe' && i.price != null ? '<small>' + Engine.fmt(i.price, 0) + '</small>' : '') + '</button>';
    }).join('');
  }

  /* ---------------- 主渲染 ---------------- */
  function syncControls() {
    var rateVal = Math.round(state.rate * 100);
    $('rate').value = rateVal;
    $('rateVal').textContent = '+' + rateVal + '%';
    $('rate').style.setProperty('--pct', rateVal + '%');
    $('costUplift').checked = !!state.costUplift;
    $('lowestTier').checked = !!state.lowestTier;
    $('sameTierCost').checked = !!state.sameTierCost;
    $('sameTierCost').disabled = !state.lowestTier;
    $('search').value = state.search;
    $('sort').value = state.sort;
    syncSeg();
    syncTabs();
    syncChips();
    syncSortHeaders();
  }

  function syncSortHeaders() {
    Array.prototype.forEach.call(document.querySelectorAll('th.sortable'), function (th) {
      var on = th.dataset.sort === state.sort;
      th.classList.toggle('sorted', on);
      var arrow = th.querySelector('.arrow');
      if (arrow) arrow.textContent = on ? (state.dir === 'asc' ? '▲' : '▼') : '·';
    });
  }

  /* ---------------- 制造源 / 星级筛选 ---------------- */
  var SRC_ORDER = ['烹饪', '手工', '磨坊', '纺织', '制革', '熔炉'];

  // 制造源 = 成品/半成品身上的 station 列（工位）；没有工位的归到「其他」
  // group 现在只表示类别（料理 / 工艺品 / 矿石制品…），不再承担筛选
  // 星级 = 商品自己的 tier；tier 0 是独立一档（☆），与制造源正交
  var OTHER_SRC = '其他';
  function stationList(res) {
    var seen = {}, out = [];
    (res && res.rows || []).forEach(function (r) {
      if (r.category !== '成品' && r.category !== '半成品') return;
      var g = r.station || '未分类';
      if (!seen[g]) { seen[g] = 1; out.push(g); }
    });
    out.sort(function (a, b) {
      var ia = SRC_ORDER.indexOf(a), ib = SRC_ORDER.indexOf(b);
      if (ia < 0) ia = 99;
      if (ib < 0) ib = 99;
      return ia - ib || a.localeCompare(b, 'zh');
    });
    return out;
  }
  function sourceOptions(res) {
    var list = stationList(res);
    var hasOther = ((res && res.rows) || []).some(function (r) {
      if (r.category === '成品' || r.category === '半成品') return false;
      return true;
    });
    return hasOther ? list.concat([OTHER_SRC]) : list;
  }
  function sourceOf(r) {
    if (r.category === '成品' || r.category === '半成品') return r.station || '未分类';
    return OTHER_SRC;
  }
  var STAR_LEVELS = [0, 1, 2, 3, 4, 5];   // 0 = 没有星级（☆），与 ★–★★★★★ 并列成档
  function selOn(sel, v) { return sel === '*' || sel.indexOf(v) >= 0; }
  // 全选时点某个 = 只看它；再点一下 = 取消，取消到空就回到全选
  function pickSel(key, v, universe) {
    var cur = state[key];
    if (cur === '*') {
      cur = [v];
    } else {
      cur = cur.slice();
      var i = cur.indexOf(v);
      if (i >= 0) cur.splice(i, 1); else cur.push(v);
      if (!cur.length) cur = universe.slice();
    }
    state[key] = cur.length === universe.length ? '*' : cur;
  }
  function srcOn(g) { return selOn(state.sources, g); }
  // 星级是商品属性，对所有制造源生效；「没有星级」是独立一档（0），不再默认放行
  function starOn(t) { return selOn(state.starSel, Number(t) || 0); }

  var STAR_HINT_BOARD = '☆ = 没有星级（手工／纺织／制革／熔炉制品、盐、部分特调菜）';
  var STAR_HINT_REC = '星级只筛烹饪区；制造区始终展示全部档位，☆ 单档制品不参与星级筛选';

  function recTierOn(t) {
    return state.recTiers.indexOf(t) >= 0;
  }

  // 推荐视图的 #filterbar：隐藏制造源，星级六项（全部 / ★–★★★★★，无 ☆）
  function renderRecFilters(recAll) {
    $('srcRow').hidden = true;
    if (!recAll || !recAll.summary.hasCookAny) {
      $('starRow').hidden = true;
      $('filterbar').hidden = true;
      return;
    }
    $('filterbar').hidden = false;
    $('starRow').hidden = false;
    var hint = $('starHint');
    if (hint) hint.textContent = STAR_HINT_REC;

    var counts = { all: 0 };
    function addCard(c) {
      counts.all++;
      c.tiers.forEach(function (t) {
        if (t.tier > 0) counts[t.tier] = (counts[t.tier] || 0) + 1;
      });
    }
    recAll.cook.shared.forEach(addCard);
    recAll.cook.groups.forEach(function (g) {
      g.shared.forEach(addCard);
      g.lanes.forEach(function (l) { l.cards.forEach(addCard); });
    });

    $('starChips').innerHTML =
      '<button type="button" class="fchip' + (state.recTiers.length ? '' : ' on') + '" data-rec-star="*"' +
      ' title="恢复成全部星级">全部<span class="cnt">' + counts.all + '</span></button>' +
      [1, 2, 3, 4, 5].map(function (n) {
        var tip = n + '★：' + (counts[n] || 0) + ' 个';
        return '<button type="button" class="fchip stars' + (recTierOn(n) ? ' on' : '') +
          (counts[n] ? '' : ' zero') + '" data-rec-star="' + n + '" title="' + tip + '">' +
          tierStars(n) + '<span class="cnt">' + (counts[n] || 0) + '</span></button>';
      }).join('');
  }

  /* ---------------- 制作推荐看板 ---------------- */
  function recVerdictBadge(c) {
    if (!c.verdict || c.verdict === 'regular') return '';
    var text = '';
    if (c.verdict === 'superior') {
      text = '双料更优';
    } else if (c.verdict === 'inferior') {
      text = '不如单料';
    } else {
      var better = [], worse = [], sole = [];
      (c.comparisons || []).forEach(function (x) {
        if (x.relation === 'better') better.push(x.refFamily);
        else if (x.relation === 'worse') worse.push(x.refFamily);
        else sole.push(x.rawFam);
      });
      var parts = [];
      if (better.length) parts.push('优于 ' + better.join('、'));
      if (sole.length) parts.push(sole.join('、') + ' 唯一成品');
      if (worse.length) parts.push('不如 ' + worse.join('、'));
      text = parts.join(' · ') || '互有高低';
    }
    return '<span class="rec-badge rec-v-' + c.verdict + '" title="同一档位与各族单料最强产物比较">' + esc(text) + '</span>';
  }

  function recTierRow(tier, maxRatio) {
    var w = maxRatio && tier.ratio != null ? Math.max(4, Math.round(tier.ratio / maxRatio * 100)) : 0;
    var vlabel = tier.verdict === 'superior' ? '更优' : (tier.verdict === 'mixed' ? '互有高低' : (tier.verdict === 'inferior' ? '不如' : ''));
    var cls = 'rec-tier' + (tier.isPeak ? ' is-peak' : '') + (tier.tier ? '' : ' is-single') +
      (tier.verdict && tier.verdict !== 'regular' ? ' rec-v-' + tier.verdict : '');
    return '<button type="button" class="' + cls + '" data-tier-name="' + esc(tier.name) + '" data-tier="' + (tier.tier || 0) + '"' +
      ' title="' + esc(tier.name + '：' + ratioText(tier.ratio) + (vlabel ? '（' + vlabel + '）' : '')) + '">' +
      '<span class="t-label">' + (tier.tier ? tierStars(tier.tier) : '单档') + '</span>' +
      '<span class="t-ratio">' + ratioText(tier.ratio) + '</span>' +
      '<span class="t-bar"><i style="width:' + w + '%"></i></span>' +
      (vlabel ? '<span class="t-verdict">' + vlabel + '</span>' : '') +
      '</button>';
  }

  function recRecipeHtml(c) {
    if (!c.recipe || !c.recipe.length) return '';
    return '<div class="rec-recipe">' + c.recipe.map(function (p) {
      var cls = 'rec-ing' + (p.risen ? ' up' : '') + (p.missing ? ' miss' : '');
      var tip = p.name + ' ×' + p.qty + (p.missing ? '（缺价格）' : (p.risen ? '（涨价材料）' : ''));
      return '<span class="' + cls + '" title="' + esc(tip) + '">' + esc(p.name) +
        (p.qty > 1 ? ' ×' + p.qty : '') + (p.risen ? '<em class="up-arrow">↑</em>' : '') +
        (p.missing ? '<em class="miss-mark">?</em>' : '') + '</span>';
    }).join('') + '</div>';
  }

  function recCardHtml(c, opts) {
    opts = opts || {};
    var it = model.byName.get(c.bestName) || {};
    var cls = 'rec-card rec-v-' + c.verdict +
      (c.half ? ' is-half' : '') +
      (c.complete ? '' : ' is-incomplete') +
      (opts.shared ? ' rec-card-shared' : '');
    var star = c.star
      ? '<span class="rec-star">★ ' + (c.starRole === 'single' ? '单料最优' : '共享最优') + '</span>'
      : '';
    var rank = (opts.rank && !(opts.rank === 1 && c.star))
      ? '<span class="rec-rank">#' + opts.rank + '</span>'
      : '';
    var sub = [c.station || '—', c.half ? '半成品' : '成品', c.isSingleTier ? '单档' : (c.bestTier ? tierStars(c.bestTier) + ' 峰值' : '')]
      .filter(Boolean).join(' · ');
    var maxR = 0;
    c.tiers.forEach(function (t) { if (t.ratio != null && t.ratio > maxR) maxR = t.ratio; });
    return '<article class="' + cls + '" data-name="' + esc(c.bestName) + '" data-fams="' + esc(c.risenFams.join(' ')) + '"' +
      ' tabindex="0" role="button" aria-label="' + esc(c.family + (c.half ? ' 半成品' : ' 制作推荐')) + '">' +
      '<header class="rec-card-head">' +
        '<div class="' + avatarClass(it) + '">' + avatarInner(it, c.bestName) + '</div>' +
        '<div class="rec-card-title">' +
          '<h3>' + esc(c.family) + star + rank + '</h3>' +
          '<div class="rec-card-sub">' + esc(sub) + '</div>' +
        '</div>' +
        '<div class="rec-card-ratio">' +
          '<b class="r-' + ratioClass(c.bestRatio) + '">' + ratioText(c.bestRatio) + '</b>' +
          '<span>毛利 ' + pct(c.bestMargin) + '</span>' +
        '</div>' +
      '</header>' +
      recVerdictBadge(c) +
      '<div class="rec-tiers' + (c.isSingleTier ? ' rec-tiers-single' : '') + '">' +
        c.tiers.map(function (t) { return recTierRow(t, maxR); }).join('') +
      '</div>' +
      recRecipeHtml(c) +
      '</article>';
  }

  function recSharedHtml(cards, title, sub, inGroup) {
    return '<div class="rec-shared' + (inGroup ? ' rec-shared-in-group' : '') + '">' +
      '<div class="rec-band-head"><h3>' + esc(title) + '</h3>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>' +
      '<div class="rec-shared-grid">' + cards.map(function (c) { return recCardHtml(c, { shared: true }); }).join('') + '</div>' +
      '</div>';
  }

  function recEmptyFamsHtml(fams) {
    if (!fams || !fams.length) return '';
    var LIMIT = 12;
    var html = '<div class="rec-empty-fams"><span class="rec-empty-label">无产物</span>' +
      fams.slice(0, LIMIT).map(function (f) { return '<span class="rec-fam-pill">' + esc(f) + '</span>'; }).join('');
    if (fams.length > LIMIT) html += '<span class="rec-fam-pill more">等 ' + fams.length + ' 个</span>';
    return html + '</div>';
  }

  function recLaneHtml(lane) {
    var cards = lane.cards.map(function (c, i) { return recCardHtml(c, { rank: i + 1 }); }).join('');
    var refs = (lane.sharedRefs || []).map(function (r) {
      var vt = r.verdict === 'superior' ? '更优' : (r.verdict === 'mixed' ? '互有高低' : (r.verdict === 'inferior' ? '不如单料' : '单料'));
      return '<button type="button" class="rec-ref" data-shared="' + esc(r.family) + '" title="定位到共享产物卡">' +
        esc(r.family) + ' <span class="rec-badge rec-v-' + r.verdict + '">' + vt + '</span></button>';
    }).join('');
    return '<section class="rec-lane" data-fam="' + esc(lane.family) + '">' +
      '<header class="rec-lane-head"><h4>' + esc(lane.family) + '</h4>' +
      '<span class="rec-lane-note">' + (lane.cards.length ? '涨价材料' : '仅参与共享') + '</span></header>' +
      (cards ? '<div class="rec-cards">' + cards + '</div>' : '') +
      (refs ? '<div class="rec-lane-refs"><span class="rec-ref-label">共享产物</span>' + refs + '</div>' : '') +
      '</section>';
  }

  function recGroupHtml(g) {
    var lanes = g.lanes.map(recLaneHtml).join('');
    var meta = g.lanes.length + ' 栏' +
      (g.shared.length ? ' · ' + g.shared.length + ' 张共享卡' : '') +
      (g.emptyFams.length ? ' · ' + g.emptyFams.length + ' 族无产物' : '');
    var head = g.kind === 'fam' ? '' :
      '<header class="rec-group-head">' +
        '<h3>' + esc(g.entry) + '</h3>' +
        '<span class="rec-group-kind">' + '大类' + '</span>' +
        '<span class="rec-group-meta">' + esc(meta) + '</span>' +
      '</header>';
    return '<section class="rec-group rec-group-' + g.kind + '" data-entry="' + esc(g.entry) + '">' +
      head +
      (g.shared.length ? recSharedHtml(g.shared, '大类内共享', '同时用到本大类多族涨价材料', true) : '') +
      (lanes ? '<div class="rec-lanes' + (g.compactGrid ? ' rec-grid-compact' : '') + '">' + lanes + '</div>' : '') +
      recEmptyFamsHtml(g.emptyFams) +
      '</section>';
  }

  function recZoneBodyHtml(zone) {
    if (!zone.hasAny) return '';
    if (zone.filteredEmpty) {
      return '<div class="rec-empty rec-empty-filter"><b>所选星级下没有烹饪产物</b>' +
        '<span>换个星级，或点「全部」取消筛选。制造区不受星级筛选影响。</span></div>';
    }
    var html = '';
    if (zone.shared.length) html += recSharedHtml(zone.shared, '跨料共享产物', '同时吃到所选的多族涨价材料，按同档位三态排序');
    if (zone.groups.length) html += '<div class="rec-groups">' + zone.groups.map(recGroupHtml).join('') + '</div>';
    return html;
  }

  function renderRecommend(rec) {
    var summary = $('recSummary');
    var empty = $('recEmpty');
    var cookSec = $('recCook'), craftSec = $('recCraft');
    var cookBody = $('recCookBody'), craftBody = $('recCraftBody');
    var anyEntry = rec.entries.length > 0;
    var anyZone = rec.cook.hasAny || rec.craft.hasAny;

    if (!anyEntry || !anyZone) {
      if (summary) { summary.hidden = true; summary.innerHTML = ''; }
      if (cookSec) cookSec.hidden = true;
      if (craftSec) craftSec.hidden = true;
      if (cookBody) cookBody.innerHTML = '';
      if (craftBody) craftBody.innerHTML = '';
      if (empty) {
        empty.hidden = false;
        empty.innerHTML = anyEntry
          ? '<b>这些材料暂时没有可推荐的产物</b><span>所选条目对应的配方链里没有可核算的成品或终端半成品。换几个材料，或先补全 <code>data/recipes.csv</code> 的配方。</span>'
          : '<b>先勾选几个涨价材料</b><span>在左侧「涨价材料」里点选材料或大类，这里会按制作工位分成烹饪区与制造区，逐族列出 1★–5★ 的利润比、同档位对比与直接配方。</span>';
      }
      return;
    }
    if (empty) { empty.hidden = true; empty.innerHTML = ''; }

    var s = rec.summary;
    var both = rec.cook.hasAny && rec.craft.hasAny;
    if (summary) {
      summary.hidden = false;
      summary.innerHTML =
        '<div class="rec-summary-main">' +
          '<span class="rec-summary-title">制作推荐</span>' +
          '<span class="rec-summary-meta">' + s.entries + ' 个涨价条目 · 烹饪 ' + s.cookFamilies +
            ' 族 / 制造 ' + s.craftFamilies + ' 族' +
            (s.sharedCount ? ' · 跨料共享 ' + s.sharedCount : '') + '</span>' +
        '</div>' +
        (both ? '<div class="rec-summary-actions">' +
          '<button type="button" class="rec-anchor" data-goto="cook">烹饪区 ↓</button>' +
          '<button type="button" class="rec-anchor" data-goto="craft">制造区 ↓</button>' +
        '</div>' : '');
    }

    function paint(sec, body, zone, noteId) {
      if (!sec) return;
      sec.hidden = !zone.hasAny;
      if (!zone.hasAny) { if (body) body.innerHTML = ''; return; }
      if (body) body.innerHTML = recZoneBodyHtml(zone);
      var note = $(noteId);
      if (note) {
        note.textContent = zone.filteredEmpty
          ? '所选星级下无结果'
          : zone.stats.families + ' 族 · ' + zone.stats.stars + ' 个 ★ 推荐';
      }
    }
    paint(cookSec, cookBody, rec.cook, 'recCookNote');
    paint(craftSec, craftBody, rec.craft, 'recCraftNote');
  }

  function bindRecommend() {
    var view = $('viewRecommend');
    if (!view) return;

    view.addEventListener('click', function (e) {
      var jump = e.target.closest('[data-goto]');
      if (jump) {
        var sec = $(jump.dataset.goto === 'cook' ? 'recCook' : 'recCraft');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      var ref = e.target.closest('.rec-ref');
      if (ref) {
        var fam = ref.dataset.shared;
        var target = null;
        Array.prototype.forEach.call(view.querySelectorAll('.rec-card-shared[data-fams]'), function (card) {
          if (!target && card.dataset.fams.split(/\s+/).indexOf(fam) >= 0) target = card;
        });
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          target.classList.remove('card-pulse');
          void target.offsetWidth;
          target.classList.add('card-pulse');
          target.focus();
        }
        return;
      }
      var tier = e.target.closest('.rec-tier');
      if (tier && tier.dataset.tierName) {
        openItem(tier.dataset.tierName, true);
        return;
      }
      var card = e.target.closest('.rec-card');
      if (card && card.dataset.name) openItem(card.dataset.name, true);
    });

    // 卡片与星级格都可用 Enter / Space 打开抽屉
    view.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var tier = e.target.closest('.rec-tier');
      var card = e.target.closest('.rec-card');
      if (!tier && !card) return;
      e.preventDefault();
      if (tier) openItem(tier.dataset.tierName, true);
      else openItem(card.dataset.name, true);
    });

    // 共享卡悬停 / 聚焦 → 联动高亮用到它的材料分栏
    function linkFams(card, on) {
      if (!card || !card.dataset.fams) return;
      var fams = card.dataset.fams.split(/\s+/);
      Array.prototype.forEach.call(view.querySelectorAll('.rec-lane'), function (lane) {
        if (fams.indexOf(lane.dataset.fam) >= 0) lane.classList.toggle('lane-linked', !!on);
      });
    }
    view.addEventListener('mouseover', function (e) {
      var card = e.target.closest('.rec-card-shared[data-fams]');
      if (card) linkFams(card, true);
    });
    view.addEventListener('mouseout', function (e) {
      var card = e.target.closest('.rec-card-shared[data-fams]');
      if (card && !card.contains(e.relatedTarget)) linkFams(card, false);
    });
    view.addEventListener('focusin', function (e) {
      var card = e.target.closest('.rec-card-shared[data-fams]');
      if (card) linkFams(card, true);
    });
    view.addEventListener('focusout', function (e) {
      var card = e.target.closest('.rec-card-shared[data-fams]');
      if (card) linkFams(card, false);
    });
  }

  /* ---------------- 饱食度推荐 ---------------- */
  // rows 已由引擎按 perCost 降序排好；这里按当前排序口径（perCost / perSell）重排，
  // 缺失「—」永远置底，同值按名称。排序状态只在 state.satietySort（内存）。
  function satietySorted(rows) {
    var key = state.satietySort === 'perSell' ? 'perSell' : 'perCost';
    return rows.slice().sort(function (a, b) {
      var va = a[key], vb = b[key];
      if (va == null && vb == null) return a.name.localeCompare(b.name, 'zh');
      if (va == null) return 1;
      if (vb == null) return -1;
      if (va !== vb) return vb - va;
      return a.name.localeCompare(b.name, 'zh');
    });
  }

  function renderSatiety(rank) {
    var fb = $('filterbar');
    if (fb) fb.hidden = true;   // 饱食度推荐不用利润榜的制造源 / 星级筛选；切回利润榜由 renderFilters 恢复
    var summary = $('satSummary');
    var wrap = $('satTableWrap');
    var tbody = $('satTbody');
    var empty = $('satEmpty');
    var rows = rank.rows || [];
    var missing = rank.missing || 0;
    var key = state.satietySort === 'perSell' ? 'perSell' : 'perCost';
    var bonusOn = state.highEnergyDiet !== false;   // 高能量饮食法默认开启（仅内存）

    if (summary) {
      summary.hidden = false;
      summary.innerHTML =
        '<div class="rec-summary-main">' +
          '<span class="rec-summary-title">饱食度推荐</span>' +
          '<span class="rec-summary-meta">已录入 ' + rows.length + ' 条 / 缺 ' + missing + ' 条</span>' +
        '</div>' +
        '<div class="rec-summary-actions sat-actions">' +
          '<span class="sat-sort-hint">当前按 饱食度÷' + (key === 'perSell' ? '售价' : '成本') + ' 降序 · ' +
            (bonusOn ? '饱食度 = CSV 原始值 ×1.1 向上取整' : '按 CSV 原始值') + ' · 点表头切换</span>' +
          '<button type="button" class="sat-bonus' + (bonusOn ? ' on' : '') + '" data-sat-bonus="1" aria-pressed="' + (bonusOn ? 'true' : 'false') + '" title="奇波餐桌 · 高能量饮食法：放入奇波餐桌的食物提供的饱食度 +10%，向上取整。关闭后按 CSV 原始值计算；默认开启。">' +
            '<span class="sat-bonus-label">高能量饮食法 +10%</span>' +
            '<span class="sat-bonus-state">' + (bonusOn ? '已开启' : '已关闭') + '</span>' +
          '</button>' +
        '</div>';
    }

    // 没有任何有值行：只显示空态引导，不渲染空表格
    if (!rows.length) {
      if (wrap) wrap.hidden = true;
      if (tbody) tbody.innerHTML = '';
      if (empty) {
        empty.hidden = false;
        empty.innerHTML =
          '<b>还没有饱食度数据</b>' +
          '<span>已录入 0 条 / 缺 ' + missing + ' 条（统计范围：料理 / 食材 / 药材）。请在 data/items.csv 的 satiety 列填值后重跑 python build.py，再刷新本页。</span>';
      }
      return;
    }
    if (empty) { empty.hidden = true; empty.innerHTML = ''; }
    if (wrap) wrap.hidden = false;

    if (tbody) tbody.innerHTML = satietySorted(rows).map(function (r) {
      var item = model.byName.get(r.name) || {};
      var satTitle = bonusOn
        ? 'CSV 原始值 ' + Engine.fmt(r.baseSatiety, 0) + ' ×1.1，向上取整为 ' + Engine.fmt(r.satiety, 0)
        : 'CSV 原始值 ' + Engine.fmt(r.baseSatiety, 0) + '（高能量饮食法已关闭）';
      return '<tr data-name="' + esc(r.name) + '"' + (activeName === r.name ? ' class="active"' : '') + '>' +
        '<td><div class="cell-item">' +
          '<div class="' + avatarClass(item) + '">' + avatarInner(item, r.name) + '</div>' +
          '<div class="nm"><b>' + esc(r.name) + '</b><small>' + esc(r.group || item.group || '') +
            (item.station ? ' · ' + esc(item.station) : '') + '</small></div>' +
        '</div></td>' +
        '<td><span class="tier-stars">' + tierStars(r.tier) + '</span></td>' +
        '<td class="r num sat-val" title="' + satTitle + '">' + Engine.fmt(r.satiety, 0) + '</td>' +
        '<td class="r money cost' + (r.cost == null ? ' sat-na' : '') + '">' + (r.cost == null ? '—' : money(r.cost)) + '</td>' +
        '<td class="r num sat-eff' + (r.perCost == null ? ' sat-na' : '') + '">' + (r.perCost == null ? '—' : Engine.fmt(r.perCost, 3)) + '</td>' +
        '<td class="r money sell' + (r.sell == null ? ' sat-na' : '') + '">' + (r.sell == null ? '—' : money(r.sell)) + '</td>' +
        '<td class="r num sat-eff' + (r.perSell == null ? ' sat-na' : '') + '">' + (r.perSell == null ? '—' : Engine.fmt(r.perSell, 3)) + '</td>' +
        '</tr>';
    }).join('');

    Array.prototype.forEach.call(document.querySelectorAll('#viewSatiety th[data-sat-sort]'), function (th) {
      var on = th.dataset.satSort === key;
      th.classList.toggle('sorted', on);
      var arrow = th.querySelector('.arrow');
      if (arrow) arrow.textContent = on ? '▼' : '·';
    });
  }

  function bindSatiety() {
    var view = $('viewSatiety');
    if (!view) return;
    view.addEventListener('click', function (e) {
      var bonusBtn = e.target.closest('[data-sat-bonus]');
      if (bonusBtn) {
        state.highEnergyDiet = state.highEnergyDiet === false;   // 默认开启：点一下关闭，再点恢复
        saveState();
        render();
        var nextBtn = view.querySelector('[data-sat-bonus]');
        if (nextBtn) nextBtn.focus();   // 汇总行重绘后把焦点还给新按钮，键盘可连续切换
        return;
      }
      var th = e.target.closest('th[data-sat-sort]');
      if (th) {
        var key = th.dataset.satSort;
        if (key !== 'perCost' && key !== 'perSell') return;
        if (state.satietySort !== key) {
          state.satietySort = key;
          saveState();
          render();
        }
        return;
      }
      var tr = e.target.closest('tbody tr[data-name]');
      if (tr && $('satTbody') && $('satTbody').contains(tr)) openItem(tr.dataset.name, true);
    });
  }

  function renderFilters(res, recAll) {
    if (state.page === 'recommend') {
      renderRecFilters(recAll);
      return;
    }
    $('filterbar').hidden = false;
    $('srcRow').hidden = false;
    var hint = $('starHint');
    if (hint) hint.textContent = STAR_HINT_BOARD;
    var base = preFilter(res);
    var opts = sourceOptions(res);
    // 制造源芯片的数字：只排除「制造源」这一维，星级筛选照常算进去
    var visible = base.filter(function (r) { return starOn(r.tier); });
    var cnt = {};
    visible.forEach(function (r) {
      var s = sourceOf(r);
      cnt[s] = (cnt[s] || 0) + 1;
    });

    $('srcChips').innerHTML =
      '<button type="button" class="fchip' + (state.sources === '*' ? ' on' : '') + '" data-src="*"' +
      ' title="恢复成全部制造源">全部<span class="cnt">' + visible.length + '</span></button>' +
      opts.map(function (g) {
        return '<button type="button" class="fchip' + (srcOn(g) ? ' on' : '') + (cnt[g] ? '' : ' zero') +
          '" data-src="' + esc(g) + '" title="' + esc(g + '：' + (cnt[g] || 0) + ' 个') + '">' +
          esc(g) + '<span class="cnt">' + (cnt[g] || 0) + '</span></button>';
      }).join('');

    // 星级芯片：常显。数字只排除「星级」这一维，即在已选制造源范围内统计，
    // 这样六档相加 = 芯片「全部」= 当前条件下的表格行数。
    var inSource = base.filter(function (r) { return srcOn(sourceOf(r)); });
    var sc = {};
    inSource.forEach(function (r) {
      var n = Number(r.tier) || 0;
      sc[n] = (sc[n] || 0) + 1;
    });

    $('starRow').hidden = false;
    $('starChips').innerHTML =
      '<button type="button" class="fchip' + (state.starSel === '*' ? ' on' : '') + '" data-star="*"' +
      ' title="恢复成全部星级">全部<span class="cnt">' + inSource.length + '</span></button>' +
      STAR_LEVELS.map(function (n) {
        var tip = (n === 0 ? '无星级：' : n + '★：') + (sc[n] || 0) + ' 个';
        return '<button type="button" class="fchip stars' + (selOn(state.starSel, n) ? ' on' : '') +
          (sc[n] ? '' : ' zero') + '" data-star="' + n + '" title="' + tip + '">' +
          tierStars(n) + '<span class="cnt">' + (sc[n] || 0) + '</span></button>';
      }).join('');
  }

  function bindFilters() {
    $('filterbar').addEventListener('click', function (e) {
      var btn = e.target.closest('.fchip');
      if (!btn) return;
      if (btn.dataset.recStar !== undefined) {
        // 推荐视图的星级复选：空数组 = 全部；取消到空自动回到全部
        if (btn.dataset.recStar === '*') {
          state.recTiers = [];
        } else {
          var v = Number(btn.dataset.recStar);
          var cur = state.recTiers.slice();
          var i = cur.indexOf(v);
          if (i >= 0) cur.splice(i, 1); else cur.push(v);
          cur.sort(function (a, b) { return a - b; });
          state.recTiers = cur;
        }
      } else if (btn.dataset.src !== undefined) {
        if (btn.dataset.src === '*') state.sources = '*';
        else pickSel('sources', btn.dataset.src, sourceOptions(last));
      } else if (btn.dataset.star !== undefined) {
        // 0 是合法档位（没有星级），解析时不能用 falsy 兜底
        if (btn.dataset.star === '*') state.starSel = '*';
        else pickSel('starSel', Number(btn.dataset.star), STAR_LEVELS);
      } else {
        return;
      }
      saveState();
      render();
    });
  }

  function render() {
    syncControls();
    last = model.compute(state);
    renderKpis(last);
    if (state.page === 'recommend') {
      var computeOpts = {
        rate: state.rate,
        sellMode: state.sellMode,
        costUplift: state.costUplift,
        lowestTier: state.lowestTier,
        sameTierCost: state.sameTierCost
      };
      var recAll = Engine.recommend(model, { entries: state.risenGroups, tiers: [], compute: computeOpts });
      var rec = state.recTiers.length
        ? Engine.recommend(model, { entries: state.risenGroups, tiers: state.recTiers, compute: computeOpts })
        : recAll;
      renderFilters(last, recAll);
      renderRecommend(rec);
    } else if (state.page === 'satiety') {
      var satOpts = {
        rate: state.rate,
        sellMode: state.sellMode,
        costUplift: state.costUplift,
        lowestTier: state.lowestTier,
        sameTierCost: state.sameTierCost,
        risenGroups: state.risenGroups
      };
      renderSatiety(Engine.satietyRank(model, { compute: satOpts, highEnergy: state.highEnergyDiet !== false }));
    } else {
      renderFilters(last);
      renderTable(last);
    }
  }

  function renderKpis(res) {
    var s = res.summary;
    $('kpiBest').textContent = s.best ? ratioText(s.best.ratio) : '—';
    $('kpiBestName').textContent = s.best ? s.best.name : '暂无可算商品';
    $('kpiAvg').textContent = s.avgRatio == null ? '—' : Engine.fmt(s.avgRatio, 2) + '×';
    $('kpiRisen').textContent = res.rows.filter(function (r) { return !!r.risen; }).length;
    $('kpiCover').textContent = s.rated + ' / ' + res.rows.length;
  }

  function preFilter(res) {
    var q = (state.search || '').trim().toLowerCase();
    return res.rows.filter(function (r) {
      if (state.cat === '成品' || state.cat === '半成品') {
        if (r.category !== state.cat) return false;
      } else if (state.cat === 'risen') {
        if (!r.risen) return false;
      }
      if (!q) return true;
      var parts = [];
      // 原料侧并入名字/族名/别名，外加原料自己的 group（搜「肉蛋奶」「石材」能出下游商品）；
      // 商品自己再并入 station（搜「烹饪」「磨坊」）和 kind（搜「料理半成品」）。
      function pushItem(n, withMeta) {
        var it = model.byName.get(n);
        if (!it) { parts.push(n); return; }
        parts.push(it.name, it.family, (it.alias || []).join(' '), it.group);
        if (withMeta) parts.push(it.station || '', it.kind);
      }
      pushItem(r.name, true);
      parts.push(r.note);
      (r.direct || []).forEach(function (d) { pushItem(d.name, false); if (d.requested && d.requested !== d.name) pushItem(d.requested, false); });
      var hay = parts.join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }

  function filtered(res) {
    var rows = preFilter(res).filter(function (r) {
      if (!srcOn(sourceOf(r))) return false;
      if (!starOn(r.tier)) return false;
      return true;
    });

    var dir = state.dir === 'asc' ? 1 : -1;
    var key = state.sort;
    rows.sort(function (a, b) {
      if (key === 'name') return a.name.localeCompare(b.name, 'zh') * (state.dir === 'asc' ? 1 : -1);
      var va = a[key], vb = b[key];
      if (va == null && vb == null) return a.name.localeCompare(b.name, 'zh');
      if (va == null) return 1;
      if (vb == null) return -1;
      return (va - vb) * dir;
    });
    return rows;
  }

  function ratioClass(v) {
    if (v == null) return 'na';
    if (v >= 3) return 'hot';
    if (v >= 2) return 'good';
    if (v >= 1.3) return 'mid';
    return 'bad';
  }
  function ratioLabel(v) {
    if (v == null) return '数据不全';
    if (v >= 3) return '高利';
    if (v >= 2) return '稳赚';
    if (v >= 1.3) return '一般';
    return '亏本';
  }

  /* ---------------- 贴图头像 ---------------- */
  function avatarClass(item) {
    var cls = item.category === '原材料' ? 'mat' : (item.category === '半成品' ? 'mid' : '');
    return 'avatar ' + cls + (item.icon ? ' pic ' : '');
  }
  function avatarInner(item, name) {
    var short = esc(((item.family || name || '')).slice(0, 2));
    if (!item.icon) return short;
    // 贴图挂了就退回两字简称（.fb 一直在图下面垫着）
    return '<span class="fb">' + short + '</span>' +
      '<img class="avatar-img" src="' + esc(item.icon) + '" alt="" loading="lazy" decoding="async">';
  }

  function renderTable(res) {
    var rows = filtered(res);
    var maxRatio = rows.reduce(function (m, r) { return r.ratio != null ? Math.max(m, r.ratio) : m; }, 1);
    var tbody = $('tbody');

    if (!rows.length) {
      tbody.innerHTML = '';
      $('empty').hidden = false;
      return;
    }
    $('empty').hidden = true;

    tbody.innerHTML = rows.map(function (r) {
      var cls = ratioClass(r.ratio);
      var width = r.ratio == null ? 100 : Math.max(6, Math.min(100, (r.ratio / maxRatio) * 100));
      var item = model.byName.get(r.name) || {};
      var risenTags = (r.direct || []).map(function (d) {
        var up = d.risen && d.risen.length;
        return '<button type="button" class="ing-pill' + (up ? ' up' : '') + '" data-open="' + esc(d.name) + '"' +
          ' title="' + esc(d.name + ' ×' + Engine.fmt(d.qty, 0) + (d.unit == null ? '（缺价）' : '，单价 ' + money(d.unit, 2))) + '">' +
          (up ? '↑' : '') + esc(d.name) + '<i>×' + Engine.fmt(d.qty, 0) + '</i></button>';
      }).join('') || '<span class="tag muted">—</span>';
      var costWarn = r.costComplete ? '' : ' title="部分材料缺价格，成本未算全"';
      return '<tr data-name="' + esc(r.name) + '"' + (activeName === r.name ? ' class="active"' : '') + '>' +
        '<td><div class="cell-item">' +
        '<div class="' + avatarClass(item) + '">' + avatarInner(item, r.name) + '</div>' +
        '<div class="nm"><b>' + esc(r.name) + '</b>' +
        '<small>' + (tierStars(r.tier) || '') + ' ' + esc(r.station || r.group || '') +
        (r.kind ? ' · ' + esc(r.kind) : '') +
        (r.confidence === '低' ? ' · <span style="color:var(--danger)">待确认</span>' : '') + '</small></div>' +
        '</div></td>' +
        '<td class="hide-sm"><span class="tag ' + (r.category === '半成品' ? 'teal' : '') + '">' + esc(r.category) + '</span></td>' +
        '<td class="r money sell">' + money(r.sell) +
        (r.boosted && r.sellMult > 1 ? '<span class="up-mark" title="已含集市加成">↑</span>' : '<span class="up-mark off" title="未加成">–</span>') + '</td>' +
        '<td class="r money cost"' + costWarn + '>' + (r.costComplete && r.cost > 0 ? money(r.cost) : '—') +
        (r.costComplete && r.cost > 0 ? '' : ' <span class="tag warn">缺</span>') + '</td>' +
        '<td><div class="ratio-cell"><span class="ratio-bar"><i class="bar-' + cls + '" style="width:' + width + '%"></i></span>' +
        '<span class="ratio-num r-' + cls + '">' + ratioText(r.ratio) + '</span></div></td>' +
        '<td class="r money hide-sm">' + (r.profit == null ? '—' : money(r.profit)) + '</td>' +
        '<td><div class="ing-list">' + risenTags + '</div></td>' +
        '</tr>';
    }).join('');

    Array.prototype.forEach.call(tbody.querySelectorAll('tr'), function (tr) {
      tr.addEventListener('click', function (ev) {
        var pill = ev.target.closest('[data-open]');
        if (pill && tr.contains(pill)) { openItem(pill.dataset.open, false); return; }
        openItem(tr.dataset.name, true);
      });
    });
  }

  /* ---------------- 抽屉 ---------------- */
  function bindDrawer() {
    $('dClose').addEventListener('click', closeDrawer);
    $('backdrop').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeDrawer(); closeGuide(); }
    });
    $('dBody').addEventListener('click', function (e) {
      var link = e.target.closest('[data-open]');
      if (link) { openItem(link.dataset.open, false); }
    });
    var pendingBox = document.querySelector('.pending');
    if (pendingBox) {
      pendingBox.addEventListener('click', function (e) {
        var more = e.target.closest('[data-more]');
        if (more) { expandPending(more.dataset.more); return; }
        var btn = e.target.closest('[data-open]');
        if (btn) openItem(btn.dataset.open, true);
      });
    }
  }
  function closeDrawer() {
    $('drawer').classList.remove('open');
    $('drawer').setAttribute('aria-hidden', 'true');
    $('backdrop').classList.remove('open');
    activeName = null;
    navStack = [];
    Array.prototype.forEach.call(document.querySelectorAll('tbody tr'), function (tr) { tr.classList.remove('active'); });
  }

  function openItem(name, push) {
    var item = model.byName.get(name);
    if (!item) return;
    if (push) navStack = [];
    activeName = name;
    var res = last || model.compute(state);
    var row = res.rows.find(function (r) { return r.name === name; }) || null;

    Array.prototype.forEach.call(document.querySelectorAll('tbody tr'), function (tr) {
      tr.classList.toggle('active', tr.dataset.name === name);
    });

    var avatar = $('dAvatar');
    avatar.className = avatarClass(item);
    avatar.innerHTML = avatarInner(item, name);
    $('dName').textContent = name;
    $('dMeta').innerHTML = [
      '<span class="tag">' + esc(item.category) + '</span>',
      item.group ? '<span class="tag ' + (state.risenGroups.indexOf(item.group) >= 0 ? 'risen' : 'muted') + '">' + esc(item.group) + '</span>' : '',
      item.station ? '<span class="tag muted">' + esc(item.station) + '</span>' : '',
      item.kind ? '<span class="tag teal">' + esc(item.kind) + '</span>' : '',
      '<span class="tag muted">' + (item.tier > 0 ? tierStars(item.tier) : '☆ 无星级') + '</span>',
      item.confidence === '低' ? '<span class="tag warn">待确认</span>' : '',
      item.source ? '<span class="tag muted">' + esc(item.source) + '</span>' : ''
    ].join('');

    $('dBody').innerHTML = row ? productBody(row, item) : materialBody(item);
    $('drawer').classList.add('open');
    $('drawer').setAttribute('aria-hidden', 'false');
    $('backdrop').classList.add('open');
    $('dBody').scrollTop = 0;
  }

  function productBody(r, item) {
    var cls = ratioClass(r.ratio);
    var html = '';

    html += '<div class="stat-grid">' +
      '<div class="stat hero"><span>利润比（售价 ÷ 成本）</span><b class="r-' + cls + '">' + ratioText(r.ratio) +
      ' <small>' + ratioLabel(r.ratio) + '</small></b></div>' +
      '<div class="stat"><span>售价</span><b>' + money(r.sell) + '</b>' +
      (r.boosted && r.sellMult > 1 ? '<span style="font-size:11px;color:var(--accent)">原价 ' + money(r.sellBase) + ' ×' + Engine.fmt(r.sellMult, 2) + '</span>' : '<span style="font-size:11px">未加成</span>') + '</div>' +
      '<div class="stat"><span>成本</span><b>' + (r.costComplete ? money(r.cost) : '—') + '</b>' +
      '<span style="font-size:11px">' + (r.costComplete ? '材料按当前口径计价' : '缺材料价') + '</span></div>' +
      '<div class="stat"><span>毛利</span><b>' + (r.profit == null ? '—' : money(r.profit)) + '</b>' +
      '<span style="font-size:11px">毛利率 ' + pct(r.margin) + '</span></div>' +
      '</div>';

    // 配方明细
    if (r.direct && r.direct.length) {
      var total = r.cost || 1;
      html += '<div class="block-title">配方明细</div><table class="recipe-table"><thead><tr>' +
        '<th>材料</th><th class="r">用量</th><th class="r">单价</th><th class="r">小计</th><th class="r">占比</th><th></th>' +
        '</tr></thead><tbody>';
      r.direct.forEach(function (d) {
        var share = d.subtotal == null ? 0 : d.subtotal / total;
        html += '<tr' + (d.unit == null ? ' class="miss"' : '') + '>' +
          '<td><button class="ing-link" data-open="' + esc(d.name) + '">' + esc(d.name) + '</button>' +
          (d.requested !== d.name ? ' <span class="tag muted">' + esc(d.requested) + '</span>' : '') + '</td>' +
          '<td class="r num">×' + Engine.fmt(d.qty, 0) + '</td>' +
          '<td class="r num">' + (d.unit == null ? '缺价' : money(d.unit, 2)) + '</td>' +
          '<td class="r num">' + (d.subtotal == null ? '—' : money(d.subtotal)) + '</td>' +
          '<td class="r"><div class="share"><i style="width:' + Math.round(share * 100) + '%"></i></div></td>' +
          '<td>' + (d.risen && d.risen.length ? '<span class="tag risen">↑' + esc(d.risen[0]) + '</span>' : '') +
          (d.hasRecipe ? '<span class="tag teal">半成品</span>' : '') + '</td>' +
          '</tr>';
      });
      html += '</tbody></table>';
    }

    // 星级推算：同族 1★ 实测原价 × 该族星级倍率
    // （不能拿商品自身价当 1★：4★/5★ 商品自身价已经是高星价，乘倍率会把售价推到天上去）
    var fam = item.family || r.name;
    var tier1 = null;
    var famItems = model.byFamily.get(fam) || [];
    for (var fi = 0; fi < famItems.length; fi++) {
      if (famItems[fi].tier === 1 && famItems[fi].price != null) {
        tier1 = last && last.basePrice ? last.basePrice(famItems[fi].name) : famItems[fi].price;
        break;
      }
    }
    var baseSell = null, baseSrc = '';
    if (tier1 != null) {
      baseSell = tier1;
      baseSrc = '1★ 实测 × 倍率';
    } else if (item.tier > 0 && r.sellBase != null) {
      // 本族没有 1★ 档（单档物品）：用自身原价 ÷ 自身档位倍率反推
      baseSell = Math.round(r.sellBase / (model.rateFor(fam, item.tier) || 1));
      baseSrc = '自身价反推 1★';
    } else if (r.sellBase != null) {
      baseSell = r.sellBase;
      baseSrc = '从底价推算';
    }
    if (baseSell != null) {
      var plan = model.starPlan(r.name);
      var tiers = [1, 2, 3, 4, 5].map(function (t) {
        return { t: t, rate: model.rateFor(fam, t), price: Math.round(baseSell * model.rateFor(fam, t)) };
      });
      html += (item.tier > 0 ? '' :
          '<div class="note-box" style="font-size:12px"><b>无星级</b>：这件商品没有星级，下表按它记录的底价当作 1★ 起点推算。</div>') +
        '<div class="block-title">星级推算 <span class="tag muted">' + baseSrc + '</span></div>' +
        '<table class="recipe-table"><thead><tr><th>星级</th><th class="r">倍率</th><th class="r">推算售价</th></tr></thead><tbody>' +
        tiers.map(function (x) {
          var own = item.tier > 0 && x.t === item.tier;
          return '<tr><td>' + (tierStars(x.t) || '—') + (own ? ' <span class="tag">当前</span>' : '') + '</td>' +
            '<td class="r num">×' + Engine.fmt(x.rate, 2) + '</td>' +
            '<td class="r num">' + money(x.price) + '</td></tr>';
        }).join('') + '</tbody></table>';
      if (plan) {
        html += '<div class="note-box" style="font-size:12px">' +
          '<b>升星规则</b>：基础星级 = ⌊Σ(份数×原料星级) ÷ ' + plan.totalQty + '⌋（本配方共 ' + plan.totalQty + ' 份原料），' +
          '小数部分就是升一星的概率。所以稳出 N★ 需要<b>全部原料都是 N★</b>；只升一半时平均 = 1+(N−1)/2，' +
          '比如冲 2★ 只有 50% 概率。</div>';
      }
    }

    // 递归原材料
    var flat = model.flatten(r.name, state);
    if (flat.length) {
      html += '<div class="block-title">摊到原材料</div><table class="recipe-table"><tbody>';
      flat.forEach(function (f) {
        html += '<tr><td><button class="ing-link" data-open="' + esc(f.name) + '">' + esc(f.name) + '</button>' +
          (f.risen ? ' <span class="tag risen">↑涨</span>' : '') + '</td>' +
          '<td class="r num">×' + Engine.fmt(f.qty, Engine.round(f.qty, 0) === f.qty ? 0 : 2) + '</td>' +
          '<td class="r num">' + (f.subtotal == null ? '缺价' : money(f.subtotal)) + '</td></tr>';
      });
      html += '</tbody></table>';
    }

    if (!r.costComplete) {
      html += '<div class="note-box warn"><b>成本算不全：</b>' +
        esc((r.missing || []).join('、')) + ' 还没有价格，完成度不足，暂不参与利润比排名。补 data/items.csv 的价格即可。</div>';
    }
    if (item.note) html += '<div class="note-box">' + esc(item.note) + '</div>';
    if (item.alias && item.alias.length) {
      html += '<div class="note-box"><b>别名：</b>' + esc(item.alias.join('、')) + '</div>';
    }
    return html;
  }

  function materialBody(item) {
    var price = item.price;
    var base = last ? last.basePrice(item.name) : price;
    var risen = (last && last.risenInfo(item.name)) || null;
    var usedIn = Engine.consumersOf(model, item.name, false);
    var html = '';
    if (item.kind) {
      var kindTip = item.kind === '料理半成品'
        ? '磨坊产出的中间料（红茄酱 / 派派粉这类），既能在商店买到，也能用配方做，按普通材料计费。'
        : '次级标签。';
      html += '<div class="note-box" style="font-size:12px"><b>' + esc(item.kind) + '</b>：' + kindTip + '</div>';
    }

    html += '<div class="stat-grid">' +
      '<div class="stat"><span>市场标价</span><b>' + money(price) + '</b><span style="font-size:11px">' +
      (item.basis === '涨后' ? '含 ' + Math.round(state.rate * 100) + '% 徽标' : (item.basis === '未知' ? '未读到' : '原价')) + '</span></div>' +
      '<div class="stat"><span>折算原价</span><b>' + money(base, 1) + '</b><span style="font-size:11px">按当前倍率反算</span></div>' +
      '</div>';

    if (risen) {
      html += '<div class="note-box">当前处于 <b>' + esc(risen.join('、')) + '</b> 涨价链上：材料自身与下游商品都会 ×' +
        Engine.fmt(1 + state.rate, 2) + '。</div>';
    }
    if (usedIn.length) {
      html += '<div class="block-title">被谁用到（' + usedIn.length + '）</div><table class="recipe-table"><tbody>';
      usedIn.forEach(function (u) {
        var it = model.byName.get(u.product) || {};
        var q = (model.recipeOf.get(u.product) || []).filter(function (x) { return x.ingredient === item.name; })[0];
        html += '<tr><td><button class="ing-link" data-open="' + esc(u.product) + '">' + esc(u.product) + '</button>' +
          (u.direct ? '' : ' <span class="tag muted">间接</span>') + '</td>' +
          '<td class="r num">' + (q ? '×' + Engine.fmt(q.qty, 0) : '') + '</td>' +
          '<td class="r"><span class="tag">' + esc(it.category || '') + '</span></td></tr>';
      });
      html += '</tbody></table>';
    } else {
      html += '<div class="note-box">暂无产物用到它（或者还没录配方）。</div>';
    }
    if (item.note) html += '<div class="note-box">' + esc(item.note) + '</div>';
    return html;
  }

  /* ---------------- 说明弹窗 / toast ---------------- */
  function bindGuide() {
    $('btnGuide').addEventListener('click', function () { $('guideModal').classList.add('open'); });
    $('guideClose').addEventListener('click', closeGuide);
    $('guideModal').addEventListener('click', function (e) {
      if (e.target === $('guideModal')) closeGuide();
    });
  }
  function closeGuide() { $('guideModal').classList.remove('open'); }

  /* ---------------- GitHub 入口气泡 ---------------- */
  function bindHeaderBubble() {
    var wrap = document.querySelector('.gh-wrap');
    if (!wrap) return;
    var summary = wrap.querySelector('summary');
    if (!summary) return;
    if (wrap.dataset.bound === '1') return;
    wrap.dataset.bound = '1';
    document.addEventListener('click', function (e) {
      if (wrap.open && !wrap.contains(e.target)) wrap.open = false;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wrap.open) {
        wrap.open = false;
        summary.focus();
      }
    });
    wrap.addEventListener('click', function (e) {
      if (e.target.closest('a')) wrap.open = false;
    });
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }

  // 用 http 打开时优先读 shop.db 的实时数据（serve.py 提供）；双击打开则用内嵌快照
  function boot() {
    // file:// 双击打开：不发起任何网络请求，只用内嵌快照（行情同样跳过，见 resolveRise）
    if (!OVER_HTTP) { start(DATA); return; }
    fetch('api/data', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { start(d && d.items && d.items.length ? d : DATA); })
      .catch(function () { start(DATA); });
  }

  // 贴图挂了就把 <img> 藏掉，露出底下垫着的两字简称
  document.addEventListener('error', function (e) {
    var el = e.target;
    if (el && el.tagName === 'IMG' && el.classList && el.classList.contains('avatar-img')) {
      el.style.display = 'none';
    }
  }, true);

  boot();
})();
