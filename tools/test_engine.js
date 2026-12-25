/* 引擎自测：node tools/test_engine.js
 * 期望值按当前 data/ 里的种子数据（软木板原价 5、苗鸡木雕原价 88）算死，
 * 数据大改时同步更新这里，避免「改了引擎没人发现」。 */
'use strict';
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const Engine = require(path.join(ROOT, 'assets', 'engine.js'));
const DATA = require(path.join(ROOT, 'data', 'shop-data.js'));

let pass = 0, fail = 0;
function near(actual, expect, eps, label) {
  const ok = actual != null && Math.abs(actual - expect) <= (eps || 0.01);
  if (ok) { pass++; } else { fail++; console.log(`  FAIL ${label}: got ${actual}, want ${expect}`); }
}
function ok(cond, label) {
  if (cond) pass++; else { fail++; console.log(`  FAIL ${label}`); }
}

const model = Engine.createModel(DATA);
const item = (n) => model.byName.get(n);
console.log('== 数据自检 ==');
ok(!!item('软木板') && item('软木板').price === 5, '软木板原价 5');
ok(!!item('苗鸡木雕') && item('苗鸡木雕').price === 88, '苗鸡木雕原价 88');

console.log('== 原价口径 ==');
const c1 = model.compute({ rate: 0.35, sellMode: 'all', risenGroups: [], costUplift: true, lowestTier: true });
near(c1.basePrice('普通脆心红萝'), 6, 0.001, '普通脆心红萝原价 6');
near(c1.basePrice('普通玉米煎饼'), 83, 0.001, '成品原价 83');

console.log('== 苗鸡木雕：软木板×5（软木板=软木×3）==');
let r = c1.rows.find((x) => x.name === '苗鸡木雕');
ok(!!r, '苗鸡木雕出现在榜单');
near(r.cost, 15, 0.001, '木未涨时成本=5×(软木1×3)');
near(r.sell, Math.ceil(88 * 1.35), 0.001, '全部加成售价=ceil(88×1.35)=119');
near(r.ratio, 119 / 15, 0.001, '利润比=7.93');

console.log('== 木涨价 ==');
const c2 = model.compute({ rate: 0.35, sellMode: 'all', risenGroups: ['木材'], costUplift: true, lowestTier: true });
r = c2.rows.find((x) => x.name === '苗鸡木雕');
near(r.cost, 5 * 3 * Math.ceil(1 * 1.35), 0.001, '木涨价后成本=5×3×ceil(1×1.35)=30');
near(r.sell, 119, 0.001, '售价仍是 119');
ok(Array.isArray(r.risen) && r.risen.includes('木材'), '苗鸡木雕在木材涨价链上');

console.log('== 涨价终点（木炭）==');
// 游戏内实测：木材涨价时木炭自己会涨，但用它合成的矿物锭不涨
const charcoal = c2.rows.find((x) => x.name === '木炭');
ok(Array.isArray(charcoal.risen) && charcoal.risen.includes('木材'), '木炭自身仍随木材涨');
near(charcoal.sell, 2, 0.001, '木炭售价=ceil(1×1.35)=2');
near(charcoal.cost, 2, 0.001, '木炭成本=软木涨后价 2');
const fengTong = c2.rows.find((x) => x.name === '风铜锭');
ok(fengTong.risen === null, '木材涨价时风铜锭不标涨（木炭不往下游传导）');
near(fengTong.cost, 8, 0.001, '风铜锭成本=风铜矿 2×3 + 木炭 2 = 8');
const box = c2.rows.find((x) => x.name === '雕花首饰盒');
ok(Array.isArray(box.risen) && box.risen.includes('木材'), '经软木板命中的手工品照常标涨');
const horse = c2.rows.find((x) => x.name === '旋转小马音乐盒');
ok(Array.isArray(horse.risen) && horse.risen.includes('木材'), '旋转小马音乐盒经硬木板仍标涨');
const winder = c2.rows.find((x) => x.name === '浮音风铃');
ok(winder.risen === null, '浮音风铃只经风铜锭->木炭，不再标涨');

console.log('== 涨价终点（盐）==');
// 盐是磨坊产出的料理半成品，配方「尘石 ×3」只是取材巧合；游戏公告的「石」指石材加工品。
// 盐必须像木炭一样自身随涨、但不把石材的涨价带进烹饪料理。
const cStone = model.compute({ rate: 0.35, sellMode: 'all', risenGroups: ['石材'], costUplift: true, lowestTier: true });
const salt = cStone.rows.find((x) => x.name === '盐');
ok(Array.isArray(salt.risen) && salt.risen.includes('石材'), '盐自身仍随石材涨');
near(salt.cost, 6, 0.001, '盐成本=尘石涨后价 2 ×3 = 6');
ok(cStone.rows.find((x) => x.name === '臻品红茄烘蛋').risen === null, '石材涨价不穿透盐传导到红茄烘蛋');
ok(cStone.rows.find((x) => x.name === '臻品茄红肉丸').risen === null, '石材涨价不穿透盐传导到茄红肉丸');
ok(cStone.rows.find((x) => x.name === '普通卷卷蛋饼').risen === null, '石材涨价不穿透盐传导到卷卷蛋饼');
ok(cStone.rows.find((x) => x.name === '滋滋盐焗肉').risen === null, '石材涨价不穿透盐传导到滋滋盐焗肉');

console.log('== 空铁矿改为原材料 ==');
const ore = item('空铁矿');
ok(!!ore && ore.category === '原材料', '空铁矿是原材料');
ok(!model.hasRecipe('空铁矿'), '空铁矿没有配方');
ok(!c2.rows.some((x) => x.name === '空铁矿'), '空铁矿不再出现在商品榜');
const cMin = model.compute({ rate: 0.35, sellMode: 'all', risenGroups: ['矿物'], costUplift: true, lowestTier: true });
near(cMin.rows.find((x) => x.name === '空铁锭').cost, 22, 0.001, '矿物日空铁锭成本=空铁矿 7×3 + 木炭 1 = 22');
near(c2.rows.find((x) => x.name === '空铁锭').cost, 17, 0.001, '木材日空铁锭成本=空铁矿 5×3 + 木炭 2 = 17');

console.log('== 只在链上加成 ==');
const c3 = model.compute({ rate: 0.35, sellMode: 'chain', risenGroups: ['木材'] });
near(c3.rows.find((x) => x.name === '苗鸡木雕').sell, 119, 0.001, '链上 -> 119');
const c4 = model.compute({ rate: 0.35, sellMode: 'chain', risenGroups: [] });
near(c4.rows.find((x) => x.name === '苗鸡木雕').sell, 88, 0.001, '不在链上 -> 原价 88');

console.log('== 多材料配方 ==');
const pancake = c1.rows.find((x) => x.name === '普通玉米煎饼');
near(pancake.cost, 36, 0.001, '玉米煎饼成本=6×2+6×4=36');
near(pancake.sell, Math.ceil(83 * 1.35), 0.001, '售价=ceil(83×1.35)=113');
near(pancake.ratio, 113 / 36, 0.001, '利润比=3.14');
ok(pancake.missing.length === 0, '无缺失材料');

console.log('== 最低星级 ==');
ok(model.byFamily.get('脆心红萝').length >= 3, '脆心红萝至少 3 档');
const c5 = model.compute({ rate: 0.35, lowestTier: true });
near(c5.basePrice('普通脆心红萝'), 6, 0.001, '取最低档 6');
const c6 = model.compute({ rate: 0.35, lowestTier: false });
ok(c6.basePrice('普通脆心红萝') === 6, '关闭时仍按普通档（因为配方里就写的普通档）');

console.log('== 同星级取料 ==');
// 臻品金麦面粉 = 普通金麦×3；同星级取料时 N★ 商品按 N★ 原料计价（缺档回落到不高于它的最高档）
const s1 = model.compute({ rate: 0.35, risenGroups: [], costUplift: true, lowestTier: true, sameTierCost: true });
const s2 = model.compute({ rate: 0.35, risenGroups: [], costUplift: true, lowestTier: true, sameTierCost: false });
const t5 = (c) => c.rows.find((x) => x.name === '臻品金麦面粉');
near(t5(s1).cost, 18, 0.001, '臻品金麦面粉 5★ 按同星级取料成本 18（臻品金麦 6×3）');
near(t5(s2).cost, 6, 0.001, '关掉同星级取料后成本 6');
const t2 = (c, n) => c.rows.find((x) => x.name === n);
near(t2(s1, '优质金麦面粉').cost, 9, 0.001, '优质金麦面粉 2★ 成本 9');
const sg = model.compute({ rate: 0.35, risenGroups: [], costUplift: true, lowestTier: false, sameTierCost: true });
near(t2(sg, '臻品金麦面粉').cost, 6, 0.001, '关掉最低星级后同星级取料自动失效');
ok(t5(s1).costComplete && t2(s1, '卓越玉米粉').cost === 18, '卓越玉米粉 3★ 成本 18');

console.log('== flatten ==');
const flat = Engine.flatten(model, '苗鸡木雕', { rate: 0.35, risenGroups: ['木材'], costUplift: true });
ok(flat.length === 1 && flat[0].name === '软木', '摊到原材料=软木');
near(flat[0].qty, 15, 0.001, '每件需软木 15');
const flatSame = Engine.flatten(model, '臻品金麦面粉', { rate: 0.35, risenGroups: [], costUplift: true, lowestTier: true, sameTierCost: true });
ok(flatSame.length === 1 && flatSame[0].name === '臻品金麦', '同星级摊料=臻品金麦');
near(flatSame[0].subtotal, 18, 0.001, '同星级摊料小计 18');
const flatLow = Engine.flatten(model, '臻品金麦面粉', { rate: 0.35, risenGroups: [], costUplift: true, lowestTier: true, sameTierCost: false });
ok(flatLow.length === 1 && flatLow[0].name === '普通金麦', '关掉后摊料=普通金麦');

console.log('== 星级倍率自检 ==');
// 每个族的 1★ 实测原价 × 该族倍率，应能还原同族各档实测价（override 就是按这个反算出来的）
{
  const cm = model.compute({ rate: 0.35, risenGroups: [] });
  let checked = 0;
  const bad = [];
  model.byFamily.forEach((list, fam) => {
    const base = list.find((x) => x.tier === 1 && x.price != null);
    if (!base) return;
    const basePrice = cm.basePrice(base.name);
    if (basePrice == null) return;
    list.forEach((x) => {
      if (x.tier < 2 || x.price == null) return;
      const proj = Math.round(basePrice * model.rateFor(fam, x.tier));
      checked++;
      if (proj !== x.price) bad.push(x.name + ' 推算 ' + proj + ' ≠ 实测 ' + x.price);
    });
  });
  ok(checked >= 200, '至少校验 200 条跨星级标价（实为 ' + checked + '）');
  ok(bad.length === 0, '同族倍率还原实测价' + (bad.length ? '：' + bad.slice(0, 5).join('；') : ''));
  ok(model.rateFor('金麦', 5) === 3, '金麦 5★ 倍率 3.0（等差 +1 的廉价作物）');
  ok(model.rateFor('大块头炭烤肉', 5) === 1.9167, '大块头炭烤肉 5★ 倍率 1.9167（实测偏族）');
  ok(model.rateFor('滋滋盐焗肉', 5) === 2.5, '无实测族回落到通用阶梯 2.5');
}

console.log('== 反查 ==');
ok(Engine.consumersOf(model, '软木板', false).some((x) => x.product === '苗鸡木雕'), '软木板 -> 苗鸡木雕');

/* ---------------- Engine.recommend ---------------- */
function zoneCards(zone) {
  const out = [];
  zone.shared.forEach((c) => out.push(c));
  zone.groups.forEach((g) => {
    g.shared.forEach((c) => out.push(c));
    g.lanes.forEach((l) => l.cards.forEach((c) => out.push(c)));
  });
  return out;
}
function findCard(zone, family) {
  return zoneCards(zone).find((c) => c.family === family);
}
const REC = { rate: 0.35, sellMode: 'all', costUplift: true, lowestTier: true, sameTierCost: true };

console.log('== recommend：工位分流 ==');
ok(Engine.stationZone({ station: '烹饪' }) === 'cook', '烹饪 -> cook');
ok(Engine.stationZone({ station: '磨坊' }) === 'cook', '磨坊 -> cook');
ok(['手工', '熔炉', '制革', '纺织'].every((s) => Engine.stationZone({ station: s }) === 'craft'), '手工/熔炉/制革/纺织 -> craft');
ok(Engine.stationZone({ station: '原材料' }) === null && Engine.stationZone({}) === null, '其它工位 -> null');

const recMineral = Engine.recommend(model, { entries: ['矿物'], compute: REC });
ok(recMineral.cook.hasAny === false && recMineral.craft.hasAny === true, '矿物只落制造区，烹饪区为空');
ok(recMineral.craft.shared.length === 0, '单一大类的跨子族共享归入 group.shared');
const craftCards = zoneCards(recMineral.craft);
ok(craftCards.length > 0 && craftCards.every((c) => c.tiers.length === 1 && c.isSingleTier), '制造区产物全部单档');
ok(recMineral.craft.groups[0].shared.some((c) => c.family === '轻羽冠'), '轻羽冠归矿物大类内共享');

console.log('== recommend：盐截断石材传导 ==');
const recStone = Engine.recommend(model, { entries: ['石材'], compute: REC });
ok(recStone.cook.hasAny === false, '勾石材时烹饪区为空（盐截断石材传导）');
ok(recStone.craft.hasAny === true, '勾石材时制造区仍有产物');
const stoneCraftFams = zoneCards(recStone.craft).map((c) => c.family);
ok(stoneCraftFams.length === 5, '石材制造区 5 族（实际 ' + stoneCraftFams.length + '）');
ok(['彩窗装饰', '新芽塔香', '古力炉', '雕花首饰盒', '迷你狼神石俑'].every((n) => stoneCraftFams.indexOf(n) >= 0), '石材制造区含坚岩与尘石两侧的手工品');
ok(zoneCards(recStone.cook).length === 0, '石材推荐看板不出现任何烹饪料理');

const recRock = Engine.recommend(model, { entries: ['坚岩'], compute: REC });
ok(recRock.cook.hasAny === false, '勾坚岩时烹饪区为空');
ok(['彩窗装饰', '新芽塔香', '古力炉'].every((n) => zoneCards(recRock.craft).some((c) => c.family === n)), '坚岩制造区含彩窗装饰/新芽塔香/古力炉');

console.log('== recommend：涨价终点截断与半成品 ==');
const recWood = Engine.recommend(model, { entries: ['木材'], compute: REC });
const woodGroup = recWood.craft.groups.find((g) => g.entry === '木材');
ok(!!woodGroup, '木材在制造区成组');
const softLane = woodGroup && woodGroup.lanes.find((l) => l.family === '软木');
ok(!!softLane, '软木分栏存在');
ok(softLane.cards.some((c) => c.family === '木炭' && c.half === true && c.star === false), '木炭是终端半成品：虚线保留且不参与星标');
ok(!softLane.cards.some((c) => c.family === '软木板' || c.family === '硬木板'), '中间半成品不单独成卡');
ok(!softLane.cards.some((c) => /锭$/.test(c.family)), '矿物锭不归入软木（木炭截断下游传导）');

console.log('== recommend：大类与子族同勾 ==');
const recBoth = Engine.recommend(model, { entries: ['矿物', '风铜矿'], compute: REC });
const grpMin = recBoth.craft.groups.find((g) => g.entry === '矿物');
const famCu = recBoth.craft.groups.find((g) => g.entry === '风铜矿');
ok(recBoth.craft.groups.length === 2, '大类与子族各成一组');
ok(!!grpMin && !grpMin.lanes.some((l) => l.family === '风铜矿'), '大类分栏排除已独立勾选的子族');
ok(!!famCu && famCu.kind === 'fam' && famCu.lanes.length === 1, '子族独立成栏');

console.log('== recommend：同档位三态 ==');
const rec1203 = Engine.recommend(model, { entries: ['红茄', '丰盈玉米', '矿物'], compute: REC });
const warm = findCard(rec1203.cook, '暖洋洋炖菜');
ok(!!warm && rec1203.cook.shared.indexOf(warm) >= 0, '暖洋洋炖菜归烹饪区跨料共享');
ok(warm.verdict === 'superior', '暖洋洋炖菜判 superior');
ok(warm.tiers.length === 5 && warm.tiers.every((t) => t.verdict === 'superior'), '暖洋洋炖菜 1★~5★ 均 superior');
near(warm.bestRatio, 8.01, 0.02, '暖洋洋炖菜代表利润比 8.01×');

const rec1206 = Engine.recommend(model, { entries: ['金麦', '金沙南瓜', '矿物'], compute: REC });
const pumpkin = findCard(rec1206.cook, '南瓜杰克蛋糕');
ok(!!pumpkin && pumpkin.verdict === 'mixed', '南瓜杰克蛋糕判 mixed');
near(pumpkin.bestRatio, 5.64, 0.02, '南瓜杰克蛋糕代表利润比 5.64×');
const cmpPumpkin = {};
(pumpkin.comparisons || []).forEach((c) => { cmpPumpkin[c.rawFam] = c; });
ok(cmpPumpkin['金麦'] && cmpPumpkin['金麦'].relation === 'worse', '南瓜杰克蛋糕低于金麦单料（worse）');
ok(cmpPumpkin['金沙南瓜'] && cmpPumpkin['金沙南瓜'].relation === 'better', '南瓜杰克蛋糕高于金沙南瓜单料（better）');
const autumn = findCard(rec1206.cook, '秋日田园派');
const barn = findCard(rec1206.cook, '谷仓满溢');
ok(!!autumn && autumn.verdict === 'inferior', '秋日田园派判 inferior');
ok(!!barn && barn.verdict === 'inferior', '谷仓满溢判 inferior');
near(autumn.bestRatio, 4.09, 0.02, '秋日田园派代表利润比 4.09×');
near(barn.bestRatio, 3.95, 0.02, '谷仓满溢代表利润比 3.95×');

const feather = findCard(rec1206.craft, '轻羽冠');
ok(!!feather && feather.verdict === 'mixed', '轻羽冠判 mixed');
const cmpFeather = {};
(feather.comparisons || []).forEach((c) => { cmpFeather[c.rawFam] = c; });
ok(cmpFeather['闪锡矿'] && cmpFeather['闪锡矿'].relation === 'sole', '闪锡矿为唯一出路（sole）');
ok(cmpFeather['风铜矿'] && cmpFeather['风铜矿'].relation === 'worse', '轻羽冠低于风铜矿单料 5.36×（worse）');
const tinLane = rec1206.craft.groups[0].lanes.find((l) => l.family === '闪锡矿');
ok(!!tinLane && tinLane.cards.length === 0 && tinLane.sharedRefs.some((r) => r.family === '轻羽冠'), '闪锡矿保留关联指引而不落空族');
ok(rec1206.craft.groups[0].emptyFams.indexOf('闪锡矿') < 0, '闪锡矿不进入 emptyFams');

// 合成模型：多料产物所涉原料都无单料参照时回退 regular
const mock = (function () {
  const A = { name: '幻材甲', family: '幻材甲', category: '原材料', tier: 0, price: 10 };
  const B = { name: '幻材乙', family: '幻材乙', category: '原材料', tier: 0, price: 10 };
  const P = { name: '幻料理', family: '幻料理', category: '成品', station: '烹饪', tier: 1, price: 100 };
  return {
    items: [A, B, P],
    byName: new Map([[A.name, A], [B.name, B], [P.name, P]]),
    byFamily: new Map([[A.family, [A]], [B.family, [B]], [P.family, [P]]]),
    groups: new Map(),
    materialFamilies: new Map([[A.family, [A]], [B.family, [B]]]),
    recipeFor: (n) => (n === P.name ? [{ ingredient: A.name, qty: 1 }, { ingredient: B.name, qty: 1 }] : []),
    compute: () => ({
      rows: [{
        name: P.name, category: '成品', station: '烹饪', tier: 1,
        ratio: 3, margin: 0.5, sell: 100, cost: 33, costComplete: true,
        direct: [
          { name: A.name, qty: 1, unit: 10, risen: [A.name] },
          { name: B.name, qty: 1, unit: 10, risen: [B.name] }
        ]
      }]
    })
  };
})();
const recNoRef = Engine.recommend(mock, { entries: ['幻材甲', '幻材乙'] });
const noRefCard = recNoRef.cook.shared[0];
ok(!!noRefCard && noRefCard.verdict === 'regular', '无任何单料参照时多料产物回落 regular');
ok(!!noRefCard && noRefCard.comparisons.length === 0, 'regular 不产生优劣对比明细');

console.log('== recommend：星级复选与口径透传 ==');
const recFull = Engine.recommend(model, { entries: ['金麦', '矿物'], compute: REC });
const rec13 = Engine.recommend(model, { entries: ['金麦', '矿物'], tiers: [1, 3], compute: REC });
const cook13 = zoneCards(rec13.cook);
ok(cook13.length > 0 && cook13.every((c) => c.tiers.every((t) => t.tier === 1 || t.tier === 3)), '烹饪区只保留所选 1★ / 3★');
ok(cook13.every((c) => c.tiers.every((t) => t.tier > 0)), '星级筛选后不含单档料理');
ok(JSON.stringify(rec13.craft) === JSON.stringify(recFull.craft), '星级筛选不影响制造区');
const recT23 = Engine.recommend(model, { entries: ['金麦', '矿物'], tiers: [2, 3], compute: REC });
ok(JSON.stringify(recT23.craft) === JSON.stringify(recFull.craft), '任意星级复选都不重排制造区');

const recEmpty = Engine.recommend(model, { entries: ['苦阳果', '汁石'], tiers: [3], compute: REC });
ok(recEmpty.cook.hasAny === true && recEmpty.cook.filteredEmpty === true, '苦阳果+汁石选 3★ 触发 filteredEmpty');
ok(recEmpty.cook.groups.length === 0 && recEmpty.cook.shared.length === 0, 'filteredEmpty 时无任何烹饪卡片');

function bestRatioWith(compute) {
  const r = Engine.recommend(model, { entries: ['金麦'], compute });
  return findCard(r.cook, '金麦腿扒千层').bestRatio;
}
const ratioBase = bestRatioWith(REC);
const ratioNoUplift = bestRatioWith({ rate: 0.35, sellMode: 'all', costUplift: false, lowestTier: true, sameTierCost: true });
const ratioNoLowest = bestRatioWith({ rate: 0.35, sellMode: 'all', costUplift: true, lowestTier: false, sameTierCost: true });
const ratioNoSame = bestRatioWith({ rate: 0.35, sellMode: 'all', costUplift: true, lowestTier: true, sameTierCost: false });
ok(Math.abs(ratioNoUplift - ratioBase) > 0.001, 'costUplift 透传会改变利润比');
ok(Math.abs(ratioNoLowest - ratioBase) > 0.001, 'lowestTier 透传会改变利润比');
ok(Math.abs(ratioNoSame - ratioBase) > 0.001, 'sameTierCost 透传会改变利润比');

const twice = [Engine.recommend(model, { entries: ['金麦', '金沙南瓜', '矿物'], tiers: [2, 4], compute: REC }), null];
twice[1] = Engine.recommend(model, { entries: ['金麦', '金沙南瓜', '矿物'], tiers: [2, 4], compute: REC });
ok(JSON.stringify(twice[0]) === JSON.stringify(twice[1]), '连续调用深度相等（纯函数幂等）');
const badKeys = new Set(['x', 'y', 'left', 'top', 'width', 'height', 'px', 'x1', 'y1']);
let pixelHit = '';
(function walk(v) {
  if (!v || typeof v !== 'object' || pixelHit) return;
  if (Array.isArray(v)) { v.forEach(walk); return; }
  Object.keys(v).forEach((k) => {
    if (badKeys.has(k)) { pixelHit = k; return; }
    walk(v[k]);
  });
})(twice[0]);
ok(!pixelHit, 'recommend 返回值不含像素坐标字段' + (pixelHit ? '（发现 ' + pixelHit + '）' : ''));

{
console.log('== satietyRank：饱食度效率榜（纯函数）==');
const SAT = { rate: 0.35, sellMode: 'all', costUplift: true, lowestTier: true, sameTierCost: true, risenGroups: ['金麦', '矿物', '木材'] };
function satModel(mut) {
  const copy = JSON.parse(JSON.stringify(DATA));
  copy.items.forEach((it) => { it.satiety = null; });   // 与真实 CSV 录入进度解耦：基线全部视为未录入
  if (mut) copy.items.forEach(mut);
  return Engine.createModel(copy);
}
const rankEmpty = Engine.satietyRank(satModel(), { compute: SAT });
ok(rankEmpty.rows.length === 0 && rankEmpty.total === 233 && rankEmpty.missing === 233, '初始空数据：rows 为空，total=missing=233');

const SAT3 = { '普通金麦面包': 30, '优质蛋烧满味': 20, '普通蛋烧满味': 10 };
const m3 = satModel((it) => { if (SAT3[it.name] != null) it.satiety = SAT3[it.name]; });
const r3 = Engine.satietyRank(m3, { compute: SAT });
ok(r3.rows.length === 3 && r3.total === 233 && r3.missing === 230, '三道料理有值：只收录有值的 3 行，缺 230');
ok(r3.rows.map((r) => r.name).join('|') === '普通金麦面包|优质蛋烧满味|普通蛋烧满味', '默认按饱食度÷成本降序排列');
const first = r3.rows[0];
ok(Object.keys(first).sort().join(',') === 'baseSatiety,cost,group,name,perCost,perSell,satiety,sell,tier', 'rows 字段固定为 name/tier/group/baseSatiety/satiety/cost/sell/perCost/perSell');
ok(first.tier === item('普通金麦面包').tier && first.group === '料理' && first.baseSatiety === 30 && first.satiety === 30, '行携带 tier / group / baseSatiety / satiety（未开启加成时二者相等）');
const c3 = m3.compute(SAT);
const cr = c3.rows.find((x) => x.name === '普通金麦面包');
near(first.cost, cr.cost, 1e-9, '成本与利润榜同口径');
near(first.sell, cr.sell, 1e-9, '售价与利润榜同口径');
near(first.perCost, 30 / cr.cost, 1e-9, 'perCost = 饱食度÷成本');
near(first.perSell, 30 / cr.sell, 1e-9, 'perSell = 饱食度÷售价');

const mEdge = satModel((it) => {
  if (it.name === '白糖') it.satiety = 5;
  if (it.name === '汁石') { it.satiety = 4; it.price = null; }
  if (it.name === '苍火黄矿') it.satiety = 999;
});
const rEdge = Engine.satietyRank(mEdge, { compute: SAT });
ok(rEdge.rows.map((r) => r.name).join('|') === '白糖|汁石', '有值食材保留；允许清单外的矿物即便填了值也不收录');
ok(rEdge.total === 233 && rEdge.missing === 231, 'total 按允许清单 233 行统计，missing 排除已录值的行');
const ju = rEdge.rows.find((r) => r.name === '汁石');
ok(ju.cost === null && ju.sell === null && ju.perCost === null && ju.perSell === null, '缺成本/售价的食材行效率为 null（前端显示 —）');
ok(rEdge.rows[rEdge.rows.length - 1].name === '汁石', '缺成本行仍展示且在默认排序下置底');

const mSw = satModel((it) => { if (it.name === '普通蛋烧满味' || it.name === '优质蛋烧满味') it.satiety = 10; });
const pc = (name, opts) => Engine.satietyRank(mSw, { compute: opts }).rows.find((r) => r.name === name).perCost;
const basePc = pc('普通蛋烧满味', SAT);
const noUplift = pc('普通蛋烧满味', Object.assign({}, SAT, { costUplift: false }));
ok(Math.abs(noUplift - basePc) > 1e-6, 'costUplift 开关联动 perCost');
const hiBase = pc('优质蛋烧满味', SAT);
const noLowest = pc('优质蛋烧满味', Object.assign({}, SAT, { lowestTier: false }));
const noSame = pc('优质蛋烧满味', Object.assign({}, SAT, { sameTierCost: false }));
ok(Math.abs(noLowest - hiBase) > 1e-6, 'lowestTier 开关联动 perCost');
ok(Math.abs(noSame - hiBase) > 1e-6, 'sameTierCost 开关联动 perCost');
const rateR = Engine.satietyRank(mSw, { compute: Object.assign({}, SAT, { rate: 0.5 }) }).rows.find((r) => r.name === '普通蛋烧满味');
const baseR = Engine.satietyRank(mSw, { compute: SAT }).rows.find((r) => r.name === '普通蛋烧满味');
ok(rateR.sell !== baseR.sell && rateR.perSell !== baseR.perSell, '倍率变化联动售价与 perSell');

const mChain = satModel((it) => { if (it.name === '普通暖洋洋炖菜') it.satiety = 10; });
const chainAll = Engine.satietyRank(mChain, { compute: SAT }).rows[0];
const chainOnly = Engine.satietyRank(mChain, { compute: Object.assign({}, SAT, { sellMode: 'chain' }) }).rows[0];
ok(chainOnly.sell < chainAll.sell && Math.abs(chainOnly.perCost - chainAll.perCost) < 1e-12, '售价口径只影响售价与 perSell，不改成本口径');

// 高能量饮食法（奇波餐桌）：饱食度 +10% 后向上取整，0 仍为 0；CSV 原始值不变
const mRound = satModel((it) => {
  const raw = { '普通金麦面包': 30, '优质蛋烧满味': 20, '普通蛋烧满味': 10, '普通暖洋洋炖菜': 5, '白糖': 1, '蜜汁': 0 };
  if (raw[it.name] != null) it.satiety = raw[it.name];
});
const rOn = Engine.satietyRank(mRound, { compute: SAT, highEnergy: true });
const onRow = (name) => rOn.rows.find((r) => r.name === name);
ok(onRow('普通金麦面包').baseSatiety === 30 && onRow('普通金麦面包').satiety === 33, '30 ×1.1 向上取整 → 33（浮点 33.000000000000004 不会算成 34）');
ok(onRow('优质蛋烧满味').satiety === 22 && onRow('普通蛋烧满味').satiety === 11, '20 → 22、10 → 11');
ok(onRow('普通暖洋洋炖菜').satiety === 6, '5 ×1.1 = 5.5 向上取整 → 6');
ok(onRow('白糖').satiety === 2, '1 ×1.1 = 1.1 向上取整 → 2');
ok(onRow('蜜汁').satiety === 0, '0 是合法饱食度：0 ×1.1 → 0');
near(onRow('普通金麦面包').perCost, 33 / onRow('普通金麦面包').cost, 1e-9, '开启加成后 perCost 用生效饱食度 33 计算');
near(onRow('普通金麦面包').perSell, 33 / onRow('普通金麦面包').sell, 1e-9, '开启加成后 perSell 用生效饱食度 33 计算');
const rOff = Engine.satietyRank(mRound, { compute: SAT });
ok(rOff.rows.find((r) => r.name === '普通金麦面包').satiety === 30 && rOff.rows.find((r) => r.name === '普通金麦面包').perCost !== onRow('普通金麦面包').perCost, '未传 highEnergy 时按原始值 30 计算（引擎默认不开启，界面默认开启由 app 传入）');
ok(rOn.rows.length === 6 && rOn.missing === 227 && rOn.total === 233, '0 值行计入已录入，不算 missing');

const satTwice = [Engine.satietyRank(m3, { compute: SAT }), null];
satTwice[1] = Engine.satietyRank(m3, { compute: SAT });
ok(JSON.stringify(satTwice[0]) === JSON.stringify(satTwice[1]), 'satietyRank 连续调用深度相等（纯函数幂等）');
const satBadKeys = new Set(['x', 'y', 'left', 'top', 'width', 'height', 'px', 'x1', 'y1']);
let satPixelHit = '';
(function walk(v) {
  if (!v || typeof v !== 'object' || satPixelHit) return;
  if (Array.isArray(v)) { v.forEach(walk); return; }
  Object.keys(v).forEach((k) => {
    if (satBadKeys.has(k)) { satPixelHit = k; return; }
    walk(v[k]);
  });
})(satTwice[0]);
ok(!satPixelHit, 'satietyRank 返回值不含像素坐标字段' + (satPixelHit ? '（发现 ' + satPixelHit + '）' : ''));

}
console.log(`\n通过 ${pass} / 失败 ${fail}`);
process.exit(fail ? 1 : 0);
