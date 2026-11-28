/* 引擎自测：node tools/test_engine.js */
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

console.log('== 基础价换算 ==');
const c1 = model.compute({ rate: 0.35, riseMode: 'chain', risenGroups: [] });
near(c1.basePrice('普通脆心红萝'), 9 / 1.35, 0.001, '普通脆心红萝 涨后->原价');
near(c1.basePrice('普通玉米煎饼'), 83, 0.001, '普通玉米煎饼 原价不变');

console.log('== 苗鸡木雕：软木板×5 ==');
let r = c1.rows.find(x => x.name === '苗鸡木雕');
ok(!!r, '苗鸡木雕出现');
const woodBase = 7 / 1.35; // 软木板标价 7 是涨价后价
near(r.cost, 5 * woodBase, 0.001, '木价未涨时成本=5×原价5.19');
near(r.sell, 119 * 1.35, 0.001, '全部加成售价=160.65');
near(r.ratio, 160.65 / (5 * woodBase), 0.001, '利润比=6.20');

console.log('== 木涨价：成本按涨后价 ==');
const c2 = model.compute({ rate: 0.35, sellMode: 'all', costUplift: true, risenGroups: ['木'] });
r = c2.rows.find(x => x.name === '苗鸡木雕');
near(r.cost, 35, 0.001, '木涨价后成本仍=35（原价5.185×1.35）');
ok(Array.isArray(r.risen) && r.risen.includes('木'), '苗鸡木雕在木涨价链上');

console.log('== 只有涨价链加成（sellMode=chain） ==');
const c3 = model.compute({ rate: 0.35, sellMode: 'chain', risenGroups: ['木'] });
r = c3.rows.find(x => x.name === '苗鸡木雕');
near(r.sell, 119 * 1.35, 0.001, '在链上 -> 售价×1.35');
const c4 = model.compute({ rate: 0.35, sellMode: 'chain', risenGroups: [] });
r = c4.rows.find(x => x.name === '苗鸡木雕');
near(r.sell, 119, 0.001, '不在链上 -> 售价不加成');

console.log('== 数据不全的商品不参与排名 ==');
const pancake = c1.rows.find(x => x.name === '普通玉米煎饼');
ok(pancake.ratio == null, '玉米煎饼因缺材料价格 ratio=null');
ok(pancake.missing.length === 2, '缺 2 项材料');

console.log('== 最低星级取价 ==');
ok(model.byFamily.get('脆心红萝').length === 3, '脆心红萝有 3 个星级');
const c5 = model.compute({ rate: 0.35, lowestTier: true });
near(c5.basePrice('普通脆心红萝'), 9 / 1.35, 0.001, '最低星级价=普通档');

console.log('== flatten 递归 ==');
const flat = Engine.flatten(model, '苗鸡木雕', { rate: 0.35, risenGroups: ['木'], costUplift: true });
ok(flat.length === 1 && flat[0].name === '软木板', '苗鸡木雕原材料=软木板');
near(flat[0].qty, 5, 0.001, '每件需软木板 5');

console.log('== 反查 consumersOf ==');
const consumers = Engine.consumersOf(model, '软木板', false);
ok(consumers.some(x => x.product === '苗鸡木雕'), '反查：软木板 -> 苗鸡木雕');

console.log(`\n通过 ${pass} / 失败 ${fail}`);
process.exit(fail ? 1 : 0);
