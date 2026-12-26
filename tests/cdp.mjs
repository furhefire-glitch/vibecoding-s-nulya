// Мини-драйвер браузера без установки пакетов: фоновый Edge + Chrome DevTools Protocol
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const EXE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
export const sleep = ms => new Promise(r => setTimeout(r, ms));
const cap = ms => new Promise(r => { const t = setTimeout(r, ms); t.unref?.(); });
export async function launch({ lang = 'ru' } = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'lab-edge-'));
  const p = spawn(EXE, ['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--no-default-browser-check','--disable-extensions','--disable-sync','--mute-audio','--hide-scrollbars','--allow-file-access-from-files','--lang='+lang,'--accept-lang='+lang,'about:blank'], { stdio: 'ignore' });
  let port; for (let i = 0; i < 150 && !port; i++) { await sleep(100); try { port = readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch {} }
  if (!port) { p.kill(); throw new Error('браузер не запустился'); }
  const ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(ver.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const wait = new Map(), subs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { const w = wait.get(d.id); wait.delete(d.id); clearTimeout(w.t); d.error ? w.j(new Error(d.error.message)) : w.r(d.result); } else subs.forEach(f => f(d)); };
  const send = (method, params = {}, sessionId) => new Promise((r, j) => { const i = ++id; const t = setTimeout(() => { if (wait.has(i)) { wait.delete(i); j(new Error('таймаут ' + method)); } }, 9000); wait.set(i, { r, j, t }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const close = async () => { try { await send('Browser.close'); } catch {} try { ws.close(); } catch {} await sleep(200); try { p.kill(); } catch {} p.unref(); for (let i = 0; i < 5; i++) { try { rmSync(dir, { recursive: true, force: true }); break; } catch { await sleep(300); } } };
  const newPage = async ({ width = 1280, height = 800, mobile = false, scale = 1, ctx } = {}) => {
    const browserContextId = ctx || (await send('Target.createBrowserContext')).browserContextId;
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId); const page = { errors: [], dialogs: [], logs: [], ctx: browserContextId };
    subs.push(d => { if (d.sessionId !== sessionId) return;
      if (d.method === 'Page.javascriptDialogOpening') { page.dialogs.push(d.params.type + ': ' + d.params.message); s('Page.handleJavaScriptDialog', { accept: true, promptText: page.promptText || '' }).catch(() => {}); }
      if (d.method === 'Runtime.exceptionThrown') page.errors.push((d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).slice(0, 400));
      if (d.method === 'Runtime.consoleAPICalled') page.logs.push(d.params.type + ': ' + d.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 300));
      if (d.method === 'Page.loadEventFired') page._load?.(); });
    await s('Page.enable'); await s('Runtime.enable');
    page.size = (w, h, mob = false, sc = 1) => s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: sc, mobile: mob });
    await page.size(width, height, mobile, scale);
    page.onNew = src => s('Page.addScriptToEvaluateOnNewDocument', { source: src });
    page.go = async url => { if (!/^(https?|file|about|data):/.test(url)) url = pathToFileURL(path.resolve(url)).href; const l = new Promise(r => page._load = r); await s('Page.navigate', { url }); await Promise.race([l, cap(8000)]); await sleep(150); };
    page.reload = async () => { const l = new Promise(r => page._load = r); await s('Page.reload'); await Promise.race([l, cap(8000)]); await sleep(150); };
    page.eval = async js => { const r = await s('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 500)); return r.result.value; };
    page.type = async text => { for (const ch of text) await s('Input.dispatchKeyEvent', { type: 'char', text: ch, unmodifiedText: ch }); };
    page.key = async (key, code = key, vk = 0, extra = {}) => { await s('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, ...extra }); await s('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk }); };
    page.click = async (x, y) => { for (const type of ['mouseMoved','mousePressed','mouseReleased']) await s('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 }); };
    page.shot = async (file, { full = false, clip, quality } = {}) => { const jpg = /\.jpe?g$/.test(file), webp = /\.webp$/.test(file); const o = { format: jpg ? 'jpeg' : webp ? 'webp' : 'png', captureBeyondViewport: full }; if (jpg || webp) o.quality = quality || 80; if (full) { const h = await page.eval('Math.max(document.documentElement.scrollHeight,document.body?document.body.scrollHeight:0)'); const w = await page.eval('innerWidth'); o.clip = { x: 0, y: 0, width: w, height: Math.min(h, 16000), scale: 1 }; } if (clip) o.clip = { scale: 1, ...clip }; const r = await s('Page.captureScreenshot', o); writeFileSync(file, Buffer.from(r.data, 'base64')); };
    page.cdp = s; page.close = async () => { try { await send('Target.disposeBrowserContext', { browserContextId }); } catch {} };
    return page;
  };
  return { newPage, close };
}
