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

console.log(`\n通过 ${pass} / 失败 ${fail}`);
process.exit(fail ? 1 : 0);
