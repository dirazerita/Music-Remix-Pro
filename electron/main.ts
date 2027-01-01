import { app, BrowserWindow, ipcMain, dialog, shell, clipboard, protocol, Menu, net } from 'electron';
import path from 'node:path'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url'; import { Readable } from 'node:stream';
import cfg from '../app.config.json'; import * as M from './media'; import * as L from './license'; import * as W from './whisper'; import * as X from './exportjobs'; import { pindah } from './pindah'; import { jawab, tunggal } from './tunggal';
const DEV = !app.isPackaged;
if (DEV && process.env.UJI_USER) app.setPath('userData', process.env.UJI_USER); else app.setPath('userData', path.join(app.getPath('appData'), cfg.namaBerkas));
const pindahan = pindah(DEV && process.env.UJI_LAMA ? [process.env.UJI_LAMA] : cfg.lama.folder.map((n) => path.join(app.getPath('appData'), n)), app.getPath('userData'));
app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (process.platform === 'win32') app.setAppUserModelId(cfg.appId);
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }, { scheme: 'media', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true, bypassCSP: true } }]);
const sendiri = tunggal();
const EKS = [cfg.ekstensiProyek, ...cfg.lama.ekstensi]; const proyekKah = (a: string) => EKS.some((x) => a.toLowerCase().endsWith('.' + x));
let win: BrowserWindow | null = null; let dirtyClose = false; let ackT: NodeJS.Timeout | undefined; let openArg = process.argv.slice(1).find(proyekKah) || '';
const U = (...p: string[]) => path.join(app.getPath('userData'), ...p);
const rj = <T,>(p: string, d: T): T => { try { return JSON.parse(pindahan(fs.readFileSync(p, 'utf8'))); } catch { return d; } };
const wj = (p: string, v: unknown) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p + '.tmp', JSON.stringify(v)); fs.renameSync(p + '.tmp', p); };
const send = (ch: string, ...a: any[]) => { if (win && !win.isDestroyed()) win.webContents.send(ch, ...a); };
const safe = (s: string) => s.replace(/[<>:"/\\|?*\x00-\x1f]/g, '').replace(/[. ]+$/, '').trim().slice(0, 120) || 'Video';

const MIME: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', avif: 'image/avif', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', mp3: 'audio/mpeg', wav: 'audio/wav', flac: 'audio/flac', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', opus: 'audio/ogg', mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska', json: 'application/json' };
const mime = (p: string) => MIME[path.extname(p).slice(1).toLowerCase()] || 'application/octet-stream';
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' media: data: blob:; media-src 'self' media: blob:; font-src 'self' media: data:; connect-src 'self' media: blob: data:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'";
function serveApp(req: Request) { const u = new URL(req.url); const root = path.join(app.getAppPath(), 'dist'); const p = path.normalize(path.join(root, decodeURIComponent(u.pathname))); if (!p.startsWith(root)) return new Response('', { status: 403 }); try { const b = fs.readFileSync(p); return new Response(new Uint8Array(b), { headers: { 'content-type': mime(p), 'content-security-policy': CSP } }); } catch { return new Response('', { status: 404 }); } }
function serveMedia(req: Request) {
  const p = Buffer.from(new URL(req.url).pathname.slice(1).split('.')[0], 'hex').toString('utf8'); let st: fs.Stats; try { st = fs.statSync(p); } catch { return new Response('', { status: 404 }); }
  const h: Record<string, string> = { 'content-type': mime(p), 'accept-ranges': 'bytes', 'access-control-allow-origin': '*', 'cache-control': 'no-cache' }; const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  let a = 0, b = st.size - 1; if (m) { if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(b, +m[2]); } else a = Math.max(0, st.size - +m[2]); if (a > b) return new Response('', { status: 416, headers: { 'content-range': `bytes */${st.size}` } }); h['content-range'] = `bytes ${a}-${b}/${st.size}`; }
  h['content-length'] = String(b - a + 1); if (st.size === 0) return new Response('', { headers: h });
  return new Response(Readable.toWeb(fs.createReadStream(p, { start: a, end: b })) as any, { status: m ? 206 : 200, headers: h });
}

function create() {
  const s = rj<any>(U('setelan.json'), {}); const b = s.win || {};
  win = new BrowserWindow({ width: b.w || 1360, height: b.h || 760, minWidth: 980, minHeight: 600, show: false, backgroundColor: '#17151a', title: cfg.nama, icon: path.join(app.getAppPath(), 'build', 'icon.png'), autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, spellcheck: false, backgroundThrottling: false } });
  if (b.max) win.maximize(); const tampil = setTimeout(() => win?.show(), 10000); win.once('ready-to-show', () => { clearTimeout(tampil); win?.show(); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url) || url.startsWith('mailto:')) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  if (process.env.UJI_LOG) win.webContents.on('console-message', (e: any) => console.log('[ui]', e.message));
  win.on('close', (e) => {
    if (X.active() && !dirtyClose) { const r = dialog.showMessageBoxSync(win!, { type: 'warning', buttons: ['Tetap di sini', 'Batalkan ekspor dan keluar'], defaultId: 0, cancelId: 0, message: 'Ekspor masih berjalan', detail: 'Kalau aplikasi ditutup sekarang, video yang sedang dibuat akan hilang.' }); if (r === 0) { e.preventDefault(); return; } }
    if (!dirtyClose) { e.preventDefault(); dirtyClose = true; const [w, h] = win!.getSize(); const o = rj<any>(U('setelan.json'), {}); o.win = { w, h, max: win!.isMaximized() }; wj(U('setelan.json'), o); send('app:tutup'); ackT = setTimeout(() => win?.destroy(), 3000); }
  });
  win.on('closed', () => { win = null; pan?.destroy(); X.closeEngine(); app.quit(); }); win.loadURL('app://app/index.html' + (DEV && process.env.UJI_LOG ? '?uji' : ''));
}
app.on('second-instance', (_e, argv, _d, data) => { if (!win || win.isDestroyed()) return; if (win.isMinimized()) win.restore(); win.show(); win.moveTop(); win.focus(); if (jawab(data)) return; const f = argv.slice(1).find(proyekKah); if (f) send('app:buka', f); });
app.on('window-all-closed', () => app.quit()); app.on('will-quit', () => { L.flush(); for (const p of M.jobs.values()) p.kill('SIGKILL'); });

const h = (ch: string, f: (...a: any[]) => any) => ipcMain.handle(ch, async (e, ...a) => { if (win && e.sender !== win.webContents) throw new Error('tidak diizinkan'); try { return { ok: await f(...a) }; } catch (x: any) { return { err: String(x?.message || x) }; } });
const FILT: Record<string, Electron.FileFilter[]> = {
  audio: [{ name: 'Lagu', extensions: ['mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg', 'opus', 'wma', 'aiff', 'aif'] }], image: [{ name: 'Gambar', extensions: ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'avif'] }], png: [{ name: 'Logo PNG', extensions: ['png', 'webp', 'svg'] }],
  visual: [{ name: 'Gambar atau video', extensions: ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'avif', 'mp4', 'mov', 'webm', 'mkv', 'm4v', 'avi'] }], video: [{ name: 'Video', extensions: ['mp4', 'mov', 'webm', 'mkv', 'm4v', 'avi'] }], lyric: [{ name: 'Lirik berwaktu', extensions: ['srt', 'lrc'] }], font: [{ name: 'Font', extensions: ['ttf', 'otf', 'woff', 'woff2'] }], project: [{ name: 'Proyek ' + cfg.nama, extensions: EKS }], model: [{ name: 'Model Whisper', extensions: ['bin'] }],
  mv: [{ name: 'Video, gambar, dan musik', extensions: ['mp4', 'mov', 'webm', 'mkv', 'm4v', 'avi', 'jpg', 'jpeg', 'png', 'webp', 'bmp', 'avif', 'mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg', 'opus'] }], batch: [{ name: 'Lagu, gambar, dan lirik', extensions: ['mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg', 'opus', 'jpg', 'jpeg', 'png', 'webp', 'txt', 'srt', 'lrc'] }],
};
h('app:info', async () => { let gpu: any = {}; try { gpu = await app.getGPUInfo('complete'); } catch { /* tidak ada */ } return { cfg, version: app.getVersion(), open: openArg, crashed: fs.existsSync(U('sedang-buka')), gpu: { devices: gpu.gpuDevice || [], aux: gpu.auxAttributes || {}, feat: app.getGPUFeatureStatus() }, videos: app.getPath('videos'), win: process.platform === 'win32' }; });
h('dlg:open', async (kind: string, multi: boolean) => { const r = await dialog.showOpenDialog(win!, { filters: FILT[kind], properties: ['openFile', ...(multi ? ['multiSelections' as const] : [])] }); return r.canceled ? [] : r.filePaths; });
h('dlg:dir', async () => { const r = await dialog.showOpenDialog(win!, { properties: ['openDirectory', 'createDirectory'] }); return r.canceled ? '' : r.filePaths[0]; });
h('dlg:save', async (kind: string, name: string) => { const r = await dialog.showSaveDialog(win!, { filters: kind === 'project' ? [{ name: 'Proyek ' + cfg.nama, extensions: [cfg.ekstensiProyek] }] : FILT[kind] || (kind === 'png' ? FILT.png : undefined), defaultPath: safe(name) + (kind === 'project' ? '.' + cfg.ekstensiProyek : '') }); return r.canceled ? '' : r.filePath; });
h('fs:exists', (a: string[]) => a.map((p) => fs.existsSync(p)));
h('fs:text', (p: string) => { const b = fs.readFileSync(p); if (b[0] === 0xff && b[1] === 0xfe) return b.toString('utf16le').slice(1); const t = b.toString('utf8'); return (t.includes('\ufffd') ? b.toString('latin1') : t).replace(/^\ufeff/, ''); });
h('fs:tulis', (dir: string, name: string, text: string) => { fs.mkdirSync(dir, { recursive: true }); const p = path.join(dir, safe(name)); fs.writeFileSync(p, text); return p; });
h('fs:folder', (base: string, name: string) => { const root = base || app.getPath('videos'); let p = path.join(root, safe(name)), i = 2; while (fs.existsSync(p) && fs.readdirSync(p).length) p = path.join(root, safe(name) + ` (${i++})`); fs.mkdirSync(p, { recursive: true }); return p; });
h('fs:unik', (dir: string, name: string, ext: string) => { const root = dir || app.getPath('videos'); fs.mkdirSync(root, { recursive: true }); let p = path.join(root, safe(name) + ext), i = 2; while (fs.existsSync(p)) p = path.join(root, `${safe(name)} (${i++})${ext}`); return p; });
h('media:probe', M.probe); h('media:analyze', M.analyze); h('media:playable', M.playable); h('media:thumbs', M.thumbs); h('media:proxy', (p: string) => M.proxy(p, (f) => send('proxy:p', p, f)));
h('proj:save', (p: string, data: any) => { wj(p, data); const s = rj<any>(U('setelan.json'), {}); s.recent = [p, ...(s.recent || []).filter((x: string) => x !== p)].slice(0, 12); wj(U('setelan.json'), s); fs.rmSync(U('otomatis.json'), { force: true }); return p; });
h('proj:load', (p: string) => { const d = rj<any>(p, null); if (!d || d.v !== 1) throw new Error('Berkas ini bukan proyek ' + cfg.nama + ' atau sudah rusak.'); const s = rj<any>(U('setelan.json'), {}); s.recent = [p, ...(s.recent || []).filter((x: string) => x !== p)].slice(0, 12); wj(U('setelan.json'), s); return d; });
h('proj:recent', () => (rj<any>(U('setelan.json'), {}).recent || []).map((p: string) => ({ p, ada: fs.existsSync(p), t: fs.existsSync(p) ? fs.statSync(p).mtimeMs : 0 })));
h('auto:save', (d: any) => wj(U('otomatis.json'), { t: Date.now(), d })); h('auto:load', () => rj(U('otomatis.json'), null));
h('set:get', () => rj(U('setelan-ui.json'), {})); h('set:put', (v: any) => wj(U('setelan-ui.json'), v));
h('preset:list', () => rj(U('preset.json'), [])); h('preset:put', (v: any) => wj(U('preset.json'), v));
h('font:add', (p: string) => { const d = U('font'); fs.mkdirSync(d, { recursive: true }); const o = path.join(d, path.basename(p)); fs.copyFileSync(p, o); return o; }); h('font:del', (p: string) => { if (path.dirname(p) === U('font')) fs.rmSync(p, { force: true }); });
h('ws:list', W.list); h('ws:dl', (id: string) => W.download(id, (a, b) => send('ws:p', id, a, b))); h('ws:batal', (id: string) => { W.cancelDl(id); W.cancel(); }); h('ws:hapus', W.remove); h('ws:impor', W.importFile); h('ws:jalan', (o: any) => W.transcribe(o, (f) => send('ws:jp', f)));
h('lis:status', L.status); h('lis:aktif', L.aktifkan); h('lis:periksa', L.periksa); h('lis:pastikan', L.pastikan); h('lis:admin', async () => { shell.openExternal(await L.admin()); });
h('eks:mulai', async (job: any) => { if (!L.status().ok) throw new Error('LISENSI'); return X.start(job, (p) => send('eks:p', job.id, p)); }); h('eks:bingkai', (job: any) => X.start({ ...job, kind: 'bingkai' }, () => {})); h('eks:batal', () => X.cancel());
let pan: BrowserWindow | null = null;
h('sys:panduan', (bab: string) => { const u = 'app://app/index.html?panduan=' + encodeURIComponent(String(bab || '')); if (pan) { pan.loadURL(u); pan.show(); pan.focus(); return; } pan = new BrowserWindow({ width: 980, height: 760, minWidth: 720, minHeight: 480, backgroundColor: '#17151a', title: 'Panduan ' + cfg.nama, icon: path.join(app.getAppPath(), 'build', 'icon.png'), autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, spellcheck: false } }); pan.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); pan.webContents.on('will-navigate', (e) => e.preventDefault()); pan.on('closed', () => { pan = null; }); pan.loadURL(u); });
h('sys:show', (p: string) => { if (fs.existsSync(p) && fs.statSync(p).isDirectory()) shell.openPath(p); else shell.showItemInFolder(p); }); h('sys:play', (p: string) => shell.openPath(p)); h('sys:url', (u: string) => { if (/^(https:\/\/|mailto:)/.test(u)) shell.openExternal(u); }); h('sys:copy', (t: string) => clipboard.writeText(t)); h('sys:full', () => { const f = !win!.isFullScreen(); win!.setFullScreen(f); return f; });
h('app:terima-tutup', () => clearTimeout(ackT)); h('app:batal-tutup', () => { clearTimeout(ackT); dirtyClose = false; });
h('app:siap-tutup', () => { fs.rmSync(U('sedang-buka'), { force: true }); fs.rmSync(U('otomatis.json'), { force: true }); win?.destroy(); });

app.whenReady().then(async () => {
  if (!(await sendiri)) { app.exit(0); return; }
  Menu.setApplicationMenu(null); protocol.handle('app', serveApp); protocol.handle('media', serveMedia); L.status(); create(); fs.mkdirSync(app.getPath('userData'), { recursive: true });
  setTimeout(() => { fs.writeFileSync(U('sedang-buka'), String(process.pid)); M.trimCache(); }, 2500); setInterval(() => L.status(), 60e3);
  // Kunci lisensi diperiksa sekali setiap aplikasi dibuka. Kalau internetnya mati, dicoba lagi tiap setengah jam.
  L.periksa().then(() => setTimeout(() => send('lis:ubah', L.pembuka()), 3000)).catch(() => {}); setInterval(() => { if (L.perluPeriksa()) L.periksa().then((l) => send('lis:ubah', { ...l, tunjuk: !!l.tolak })).catch(() => {}); }, 18e5);
});
void net; void pathToFileURL; void DEV;
