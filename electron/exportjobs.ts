// Ekspor berjalan di jendela tersembunyi supaya layar utama tetap lancar.
import { BrowserWindow, ipcMain, powerSaveBlocker, app } from 'electron'; import path from 'node:path'; import fs from 'node:fs';
import { analyze, bin, probe } from './media';
let win: BrowserWindow | null = null, ready: Promise<void> | null = null, busy: Promise<unknown> = Promise.resolve();
const wait = new Map<string, { ok: (v: any) => void; no: (e: Error) => void; onP: (p: any) => void }>();
function open() {
  if (win && !win.isDestroyed()) return ready!;
  win = new BrowserWindow({ show: false, width: 400, height: 300, webPreferences: { nodeIntegration: true, contextIsolation: false, backgroundThrottling: false, spellcheck: false } });
  win.on('closed', () => { win = null; for (const w of wait.values()) w.no(new Error('Mesin ekspor tertutup.')); wait.clear(); });
  win.webContents.on('render-process-gone', (_e, d) => { for (const w of wait.values()) w.no(new Error('Mesin ekspor berhenti (' + d.reason + '). Coba resolusi lebih rendah.')); wait.clear(); win?.destroy(); });
  if (process.env.UJI_LOG) win.webContents.on('console-message', (e: any) => console.log('[ekspor]', e.message));
  ready = new Promise((r) => ipcMain.once('mesin:siap', () => r())); win.loadURL('app://app/render.html'); return ready;
}
ipcMain.on('mesin:kabar', (_e, m) => { const w = wait.get(m.id); if (!w) return; if (m.type === 'p') w.onP(m.p); else { wait.delete(m.id); if (m.type === 'ok') w.ok(m.r); else w.no(new Error(m.error)); } });
export const closeEngine = () => { win?.destroy(); };
export const active = () => wait.size > 0;
export function cancel() { win?.webContents.send('mesin:batal'); }
/** job.kind: 'video' | 'gambar' | 'bingkai' */
export function start(job: any, onP: (p: any) => void): Promise<any> {
  const go = async () => {
    const p = job.project; if (p.song?.path && !fs.existsSync(p.song.path)) throw new Error('Berkas lagu tidak ditemukan: ' + p.song.path);
    const feats = p.song ? await analyze(p.song.path) : null; await open(); const blk = powerSaveBlocker.start('prevent-app-suspension');
    try { return await new Promise((ok, no) => { wait.set(job.id, { ok, no, onP }); win!.webContents.send('mesin:kerja', { ...job, feats, ffmpeg: bin('ffmpeg'), tmp: app.getPath('temp') }); }); } finally { powerSaveBlocker.stop(blk); }
  };
  const r = busy.then(go, go); busy = r.catch(() => {}); return r;
}
export { probe, path };
