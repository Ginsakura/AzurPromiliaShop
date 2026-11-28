/* 小探针：headless Chrome 里跑一段 JS 并打印结果
 *   node tools/probe.js "document.title" --w 430 --h 940 --url http://...
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ROOT = path.resolve(__dirname, '..');
const PORT = 9334;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? process.argv[i + 1] : def;
}

async function waitFor(fn, timeout = 15000) {
  const t0 = Date.now();
  for (;;) {
    try { if (await fn()) return true; } catch (e) { /* retry */ }
    if (Date.now() - t0 > timeout) return false;
    await sleep(150);
  }
}

(async () => {
  const expr = process.argv[2] || 'document.title';
  const width = Number(arg('w', 430));
  const height = Number(arg('h', 940));
  const url = arg('url', 'file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/'));

  const profile = path.join(os.tmpdir(), 'probe-' + Date.now());
  const chrome = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars',
    '--remote-debugging-port=' + PORT, '--user-data-dir=' + profile,
    '--no-first-run', 'about:blank'
  ], { stdio: 'ignore' });

  let ws;
  try {
    await waitFor(() => fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.ok).catch(() => false));
    const t = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' }).then((r) => r.json());
    ws = new WebSocket(t.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0;
    const pend = new Map();
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    };
    const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    await send('Page.navigate', { url });
    await sleep(1300);
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) console.log('EXC', JSON.stringify(r.result.exceptionDetails));
    console.log(JSON.stringify(r.result?.result?.value, null, 2));

    const shot = arg('shot', null);
    if (shot) {
      const img = await send('Page.captureScreenshot', { format: 'png' });
      const file = path.resolve(ROOT, shot);
      fs.writeFileSync(file, Buffer.from(img.result.data, 'base64'));
      console.log('shot ->', shot);
    }
  } finally {
    try { ws && ws.close(); } catch (e) { /* ignore */ }
    chrome.kill();
  }
})();
