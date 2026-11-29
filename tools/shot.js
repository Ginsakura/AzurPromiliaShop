/* 浏览器自检：用 CDP 驱动 headless Chrome，跑交互并截图
 *   node tools/shot.js            # 打开 index.html，走一遍：首页 → 详情抽屉 → 切口径 → 切材料
 * 产物在 _shot/ 下，控制台报错会打印并以退出码 1 结束。
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '_shot');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 15000, step = 200) {
  const t0 = Date.now();
  for (;;) {
    try { if (await fn()) return true; } catch (e) { /* retry */ }
    if (Date.now() - t0 > timeout) return false;
    await sleep(step);
  }
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
        return;
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        this.errors.push('EXCEPTION: ' + (d.exception && d.exception.description || d.text));
      }
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        this.errors.push('CONSOLE: ' + msg.params.args.map((a) => a.value || a.description || '').join(' '));
      }
      if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
        this.errors.push('LOG: ' + msg.params.entry.text + ' @' + (msg.params.entry.url || ''));
      }
    };
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evalJS(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('eval failed: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result && r.result.value;
  }
  async shot(name) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    const file = path.join(OUT, name + '.png');
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
    console.log('  shot ->', path.relative(ROOT, file));
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const url = process.argv[2] || ('file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/'));
  const profile = path.join(os.tmpdir(), 'cdp-' + Date.now());

  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
    '--remote-debugging-port=' + PORT, '--user-data-dir=' + profile,
    '--no-first-run', '--no-default-browser-check', 'about:blank'
  ], { stdio: 'ignore' });

  let ws;
  try {
    const ok = await waitFor(() => fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.ok).catch(() => false));
    if (!ok) throw new Error('Chrome 调试端口没起来');

    const target = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' }).then((r) => r.json());
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

    const cdp = new CDP(ws);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1050, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url });
    await sleep(1200);

    console.log('· 首页');
    await cdp.evalJS('document.readyState');
    const rows = await cdp.evalJS('document.querySelectorAll("#tbody tr").length');
    console.log('  表格行数 =', rows);
    const kpi = await cdp.evalJS('document.getElementById("kpiBest").textContent');
    console.log('  榜首 =', kpi);
    await cdp.shot('01-home');

    console.log('· 打开详情抽屉');
    await cdp.evalJS('document.querySelector("#tbody tr").click(); true');
    await sleep(420);
    const open = await cdp.evalJS('document.getElementById("drawer").classList.contains("open")');
    console.log('  drawer open =', open);
    await cdp.shot('02-detail');

    console.log('· 重开缺数据的商品（数据不全状态）');
    await cdp.evalJS('document.getElementById("dClose").click(); true');
    await cdp.evalJS('var t=Array.from(document.querySelectorAll("#tbody tr")).filter(function(x){return x.dataset.name!=="苗鸡木雕"})[0]; if(t) t.click(); true');
    await sleep(420);
    const dname = await cdp.evalJS('document.getElementById("dName").textContent');
    console.log('  抽屉标题 =', dname);
    await cdp.shot('02b-incomplete');
    await cdp.evalJS('document.getElementById("dClose").click(); true');

    console.log('· 关闭抽屉 + 切换「仅涨价链」口径');
    await cdp.evalJS('document.getElementById("dClose").click(); true');
    await cdp.evalJS('document.querySelector(\'#sellModeSeg button[data-mode="chain"]\').click(); true');
    await sleep(300);
    const mode = await cdp.evalJS('document.querySelector("#sellModeSeg .on").dataset.mode');
    console.log('  sellMode =', mode);
    await cdp.shot('03-chain');

    console.log('· 点掉「木」涨价芯片 + 恢复全部口径');
    await cdp.evalJS('var c=document.querySelector(\'.chip[data-name="新月薯"]\')||document.querySelector(".chip[data-name]"); c && c.click(); true');
    await cdp.evalJS('document.querySelector(\'#sellModeSeg button[data-mode="all"]\').click(); true');
    await sleep(300);
    const active = await cdp.evalJS('Array.from(document.querySelectorAll(".chip.on")).map(function(c){return c.dataset.name}).join(",")');
    console.log('  仍选中 =', active);
    await cdp.shot('04-after');

    console.log('· 打开材质反查');
    const hasPill = await cdp.evalJS('!!document.querySelector("#pendingRecipe .pill")');
    if (hasPill) await cdp.evalJS('document.querySelector("#pendingRecipe .pill").click(); true');
    else await cdp.evalJS('document.querySelector("#tbody tr").click(); true');
    await sleep(400);
    const title = await cdp.evalJS('document.getElementById("dName").textContent');
    console.log('  抽屉标题 =', title);
    await cdp.shot('05-material');

    console.log('· 说明弹窗');
    await cdp.evalJS('document.getElementById("dClose").click(); document.getElementById("btnGuide").click(); true');
    await sleep(300);
    await cdp.shot('06-guide');

    if (cdp.errors.length) {
      console.log('\n[页面报错]');
      cdp.errors.forEach((e) => console.log('  ' + e));
      process.exitCode = 1;
    } else {
      console.log('\n[OK] 无控制台报错');
    }
  } finally {
    try { if (ws) ws.close(); } catch (e) { /* ignore */ }
    chrome.kill();
  }
}

main().catch((e) => { console.error('[FAIL]', e.message); process.exit(1); });
