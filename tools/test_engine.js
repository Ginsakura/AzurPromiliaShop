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
const c2 = model.compute({ rate: 0.35, sellMode: 'all', risenGroups: ['木'], costUplift: true, lowestTier: true });
r = c2.rows.find((x) => x.name === '苗鸡木雕');
near(r.cost, 5 * 3 * Math.ceil(1 * 1.35), 0.001, '木涨价后成本=5×3×ceil(1×1.35)=30');
near(r.sell, 119, 0.001, '售价仍是 119');
ok(Array.isArray(r.risen) && r.risen.includes('木'), '苗鸡木雕在木涨价链上');

console.log('== 只在链上加成 ==');
const c3 = model.compute({ rate: 0.35, sellMode: 'chain', risenGroups: ['木'] });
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

console.log('== flatten ==');
const flat = Engine.flatten(model, '苗鸡木雕', { rate: 0.35, risenGroups: ['木'], costUplift: true });
ok(flat.length === 1 && flat[0].name === '软木', '摊到原材料=软木');
near(flat[0].qty, 15, 0.001, '每件需软木 15');

console.log('== 反查 ==');
ok(Engine.consumersOf(model, '软木板', false).some((x) => x.product === '苗鸡木雕'), '软木板 -> 苗鸡木雕');

console.log(`\n通过 ${pass} / 失败 ${fail}`);
process.exit(fail ? 1 : 0);
