// Clicks through the whole demo in a fresh headless Edge profile (no cookies, no sign-in).
// Usage: node check-flow.mjs <url-or-file> [screenshot-dir]
// Works on the local index.html and on the published page, where the demo may sit in a cross-origin iframe.
import {spawn} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const BROWSER = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean).find(existsSync);
if (!BROWSER) throw new Error('No Edge or Chrome found. Set BROWSER to its executable path.');
let target = process.argv[2];
const shotDir = process.argv[3];
if (!target) throw new Error('usage: node check-flow.mjs <url-or-file> [screenshot-dir]');
const profile = mkdtempSync(path.join(tmpdir(), 'forge-demo-browser-'));
if (!/^https?:/.test(target) && readFileSync(target, 'utf8').trimStart().toLowerCase().startsWith('<!doctype')) {
  target = pathToFileURL(path.resolve(target)).href;
} else if (!/^https?:/.test(target)) {
  // Mimic the publish skeleton so the local file renders in standards mode.
  const wrapped = path.join(profile, 'page.html');
  writeFileSync(wrapped, '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + readFileSync(target, 'utf8') + '</body></html>');
  target = pathToFileURL(wrapped).href;
}

const proc = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', 'about:blank'], {stdio: ['ignore', 'ignore', 'pipe']});
const wsUrl = await new Promise((resolve, reject) => {
  let buf = '';
  proc.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) resolve(m[1]); });
  setTimeout(() => reject(new Error('browser did not start')), 20000);
});
const ws = new WebSocket(wsUrl);
await new Promise(r => ws.addEventListener('open', r, {once: true}));
let seq = 0;
const pending = new Map(), listeners = [];
ws.addEventListener('message', e => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) { const {resolve, reject} = pending.get(msg.id); pending.delete(msg.id); msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result); }
  else listeners.forEach(fn => fn(msg));
});
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = ++seq; pending.set(id, {resolve, reject});
  ws.send(JSON.stringify({id, method, params, ...(sessionId ? {sessionId} : {})}));
});
const sleep = ms => new Promise(r => setTimeout(r, ms));

const errors = [], requests = new Map(), sessions = new Set();
listeners.push(msg => {
  if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map(a => a.value ?? a.description).join(' '));
  // CSP violations and failed loads are reported here, not through the console API.
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') errors.push(msg.params.entry.text + (msg.params.entry.url ? ' (' + msg.params.entry.url + ')' : ''));
  if (msg.method === 'Network.requestWillBeSent') { const list = requests.get(msg.sessionId) || []; list.push(msg.params.request.url); requests.set(msg.sessionId, list); }
  if (msg.method === 'Target.attachedToTarget') setup(msg.params.sessionId).catch(() => {});
});
async function setup(sessionId) {
  sessions.add(sessionId);
  await send('Target.setAutoAttach', {autoAttach: true, waitForDebuggerOnStart: false, flatten: true}, sessionId).catch(() => {});
  for (const domain of ['Runtime', 'Network', 'Page', 'Log']) await send(domain + '.enable', {}, sessionId).catch(() => {});
}

const {targetId} = await send('Target.createTarget', {url: 'about:blank'});
const {sessionId: page} = await send('Target.attachToTarget', {targetId, flatten: true});
await setup(page);
await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 900, deviceScaleFactor: 1, mobile: false}, page);
await send('Page.navigate', {url: target}, page);

const ev = async (sessionId, expression) => {
  const r = await send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true}, sessionId);
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
// Find the browsing context that holds the demo (top page locally, an iframe when published).
let app = null;
for (let i = 0; i < 150 && !app; i++) {
  for (const s of sessions) {
    try { if (await ev(s, `typeof DATA === 'object' && DATA !== null && !!document.getElementById('app')`)) { app = s; break; } } catch {}
  }
  if (!app) await sleep(200);
}
const topUrl = await ev(page, 'location.href');
const topText = (await ev(page, 'document.body ? document.body.innerText.slice(0, 400) : ""')) || '';
if (!app) {
  console.log('Demo not found. Top page: ' + topUrl + '\n' + topText);
  process.exitCode = 1;
} else {
  console.log('Demo found' + (app === page ? ' in the top page' : ' in a frame') + '. Top page: ' + topUrl);
  const waitFor = async (expression, label, timeout = 6000) => {
    for (const end = Date.now() + timeout; Date.now() < end; await sleep(100)) if (await ev(app, expression)) return;
    throw new Error('timed out waiting for ' + label);
  };
  const click = action => ev(app, `(() => { const b = document.querySelector('[data-action="${action}"]:not([disabled])'); if (!b) throw new Error('no button ${action}'); b.click(); return true; })()`);
  const text = sel => ev(app, `document.querySelector(${JSON.stringify(sel)})?.innerText || ''`);
  const shot = async name => {
    if (!shotDir) return;
    const {data} = await send('Page.captureScreenshot', {format: 'png'}, page);
    writeFileSync(path.join(shotDir, name + '.png'), Buffer.from(data, 'base64'));
  };

  const problems = await ev(app, 'DATA.problems.map(p => ({id: p.id, title: p.title, total: p.attempt.length, failing: p.attempt.filter(r => !r.passed).length}))');
  await ev(app, `location.hash = ''`);
  await waitFor(`document.querySelectorAll('.card').length === ${problems.length}`, 'home cards');
  console.log('home: ' + problems.length + ' problem cards, first button: ' + await text('.intro .btn.primary'));
  await shot('desktop-light-home');
  let checks = 0;
  for (const p of problems) {
    await ev(app, `location.hash = '#home'`);
    await waitFor(`!!document.querySelector('a.card[href="#${p.id}"]')`, 'home before ' + p.id);
    await ev(app, `document.querySelector('a.card[href="#${p.id}"]').click()`);
    await waitFor(`document.getElementById('problem-h')?.textContent === ${JSON.stringify(p.title)}`, p.id + ' open');
    await click('submit-attempt');
    await waitFor(`!!document.querySelector('#run-1 .summary')`, p.id + ' attempt results');
    const summary1 = await text('#run-1 .summary strong');
    const failedShown = await ev(app, `document.querySelectorAll('#run-1 .result.failed').length`);
    const badge1 = await text('#run-1 .sim-badge');
    if (failedShown !== p.failing || summary1 !== `${p.total - p.failing} of ${p.total} tests passed` || !/simulated results/i.test(badge1)) throw new Error(p.id + ': attempt results wrong: ' + summary1 + ' / ' + badge1);
    if (p.id === problems[0].id) await shot('desktop-light-failed');
    await click('hint');
    await waitFor(`!!document.querySelector('#hint .ai-body p')`, p.id + ' hint');
    if (!/simulated ai hint/i.test(await text('#hint .sim-badge'))) throw new Error(p.id + ': hint badge missing');
    await click('load-fixed');
    await waitFor(`document.querySelectorAll('#editor .ln.add').length > 0`, p.id + ' fixed sample');
    await click('submit-fixed');
    await waitFor(`!!document.querySelector('#run-2 .summary.pass')`, p.id + ' fixed results');
    const summary2 = await text('#run-2 .summary strong');
    const review = await text('#review');
    if (summary2 !== `${p.total} of ${p.total} tests passed` || !review.includes(`All ${p.total} tests pass.`) || !/simulated ai review/i.test(review) || !(await text('#explanation')).includes('Why the attempt failed')) throw new Error(p.id + ': pass state wrong');
    const steps = await ev(app, `document.querySelectorAll('.steps li.done').length`);
    if (steps !== 5) throw new Error(p.id + ': step tracker shows ' + steps + ' of 5 done');
    console.log(`${p.id}: submit -> ${summary1} (${failedShown} failing) -> hint -> fixed sample -> ${summary2} -> review + explanation`);
    checks++;
  }
  await ev(app, `location.hash = '#home'`);
  await waitFor(`document.querySelectorAll('.card .chip.done').length === ${problems.length}`, 'passed chips on home');
  console.log('home shows Passed on all ' + problems.length + ' problems');

  if (shotDir) {
    await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 2, mobile: true}, page);
    await send('Emulation.setEmulatedMedia', {features: [{name: 'prefers-color-scheme', value: 'dark'}]}, page);
    await ev(app, `location.hash = '#second-largest'`);
    await waitFor(`!!document.getElementById('problem-h')`, 'phone view');
    await ev(app, `document.querySelector('[data-action="restart"]')?.click()`);
    await click('submit-attempt');
    await waitFor(`!!document.querySelector('#run-1 .summary')`, 'phone results');
    await sleep(500);
    await shot('phone-dark-failed');
    const overflow = await ev(app, `document.documentElement.scrollWidth > document.documentElement.clientWidth`);
    console.log('phone width horizontal overflow: ' + overflow);
  }
  const appRequests = (requests.get(app) || []).filter(u => !u.startsWith('data:'));
  console.log('requests made by the demo frame: ' + (appRequests.length ? appRequests.join(', ') : 'none'));
  console.log(`flow checks passed: ${checks}/${problems.length}`);
}
console.log('console errors: ' + (errors.length ? errors.join(' | ') : 'none'));
if (errors.length) process.exitCode = 1;
ws.close(); proc.kill();
await sleep(500);
try { rmSync(profile, {recursive: true, force: true}); } catch {}
