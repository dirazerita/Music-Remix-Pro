import { app } from 'electron'; import path from 'node:path'; import fs from 'node:fs'; import crypto from 'node:crypto';
import { spawn, ChildProcess } from 'node:child_process'; import { Worker } from 'node:worker_threads';
const EXE = process.platform === 'win32' ? '.exe' : '';
export const binDir = () => (app.isPackaged ? path.join(process.resourcesPath, 'bin') : path.join(app.getAppPath(), 'resources', 'bin', process.platform === 'win32' ? 'win' : 'linux'));
export const bin = (n: string) => path.join(binDir(), n + EXE);
export const binEnv = () => (process.platform === 'win32' ? process.env : { ...process.env, LD_LIBRARY_PATH: binDir() });
if (process.platform !== 'win32') process.env.LD_LIBRARY_PATH = binDir();
export const cacheDir = () => { const d = path.join(app.getPath('userData'), 'singgahan'); fs.mkdirSync(d, { recursive: true }); return d; };
export const keyOf = (p: string, extra = '') => { const s = fs.statSync(p); return crypto.createHash('sha1').update([p, s.size, s.mtimeMs, extra].join('|')).digest('hex').slice(0, 20); };
export const jobs = new Map<string, ChildProcess>();

export function run(exe: string, args: string[], o: { id?: string; cwd?: string; onLine?: (l: string) => void } = {}): Promise<{ out: string; err: string }> {
  return new Promise((ok, no) => {
    const p = spawn(bin(exe), args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, env: binEnv(), cwd: o.cwd }); if (o.id) jobs.set(o.id, p);
    let out = '', err = '', lb = '';
    const line = (d: Buffer) => { if (!o.onLine) return; lb += d; const a = lb.split(/[\r\n]+/); lb = a.pop()!; a.forEach(o.onLine); };
    p.stdout.on('data', (d) => { if (out.length < 4e6) out += d; line(d); }); p.stderr.on('data', (d) => { err = (err + d).slice(-20000); line(d); });
    p.on('error', (e) => { if (o.id) jobs.delete(o.id); no(e); });
    p.on('close', (c, sig) => { if (o.id) jobs.delete(o.id); if (c === 0) ok({ out, err }); else no(new Error(sig ? 'DIBATALKAN' : err.trim().split('\n').slice(-3).join(' ') || `${exe} berhenti (kode ${c})`)); });
  });
}
export const killJob = (id: string) => { const p = jobs.get(id); if (p) p.kill('SIGKILL'); };

export async function probe(p: string) {
  const { out } = await run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', p]);
  const j = JSON.parse(out); const v = (j.streams || []).find((s: any) => s.codec_type === 'video' && !s.disposition?.attached_pic), a = (j.streams || []).find((s: any) => s.codec_type === 'audio');
  let w = v?.width || 0, h = v?.height || 0; const rot = Math.abs(Number(v?.side_data_list?.find((x: any) => x.rotation != null)?.rotation || 0)); if (rot === 90 || rot === 270) [w, h] = [h, w];
  return { dur: Number(j.format?.duration || v?.duration || a?.duration || 0), w, h, hasVideo: !!v, hasAudio: !!a, vcodec: v?.codec_name, acodec: a?.codec_name, tags: j.format?.tags || {} };
}
const memo = new Map<string, Promise<any>>();
export function analyze(p: string): Promise<any> {
  const k = keyOf(p, 'an4'); if (memo.has(k)) return memo.get(k)!;
  const pr = new Promise((ok, no) => { const w = new Worker(path.join(__dirname, 'analysis-worker.cjs'), { workerData: { ffmpeg: bin('ffmpeg'), path: p } }); w.on('message', (m) => { w.terminate(); m.error ? no(new Error(m.error)) : ok(m); }); w.on('error', no); });
  memo.set(k, pr); pr.catch(() => memo.delete(k)); if (memo.size > 6) memo.delete(memo.keys().next().value!); return pr;
}
const OK_AUDIO = new Set(['mp3', 'aac', 'flac', 'opus', 'vorbis', 'pcm_s16le', 'pcm_s24le', 'pcm_f32le', 'pcm_u8']);
/** Mengembalikan path yang bisa diputar Chromium; format lain diubah dulu ke FLAC di folder singgahan. */
export async function playable(p: string) {
  const i = await probe(p); if (i.acodec && OK_AUDIO.has(i.acodec) && !/\.(aif|aiff|wma|mka|ape|wv|caf)$/i.test(p)) return p;
  const o = path.join(cacheDir(), keyOf(p, 'pl') + '.flac'); if (!fs.existsSync(o)) { await run('ffmpeg', ['-v', 'error', '-y', '-i', p, '-vn', '-ar', '48000', '-ac', '2', o + '.tmp.flac']); fs.renameSync(o + '.tmp.flac', o); } return o;
}
/** Versi ringan 540p untuk pratinjau; ekspor selalu memakai berkas asli. */
export async function proxy(p: string, onP: (f: number) => void) {
  const o = path.join(cacheDir(), keyOf(p, 'px') + '.mp4'); if (fs.existsSync(o)) return o; const i = await probe(p); const t = o.replace(/mp4$/, 'tmp.mp4');
  await run('ffmpeg', ['-v', 'error', '-y', '-progress', 'pipe:1', '-i', p, '-map', '0:v:0', '-map', '0:a:0?', '-vf', "scale='trunc(min(960,iw*540/ih)/2)*2':-2,fps=30,format=yuv420p", '-c:v', 'libopenh264', '-b:v', '1800k', '-g', '15', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', t],
    { id: 'proxy:' + p, onLine: (l) => { const m = /^out_time_us=(\d+)/.exec(l); if (m && i.dur) onP(Math.min(1, +m[1] / 1e6 / i.dur)); } });
  fs.renameSync(t, o); return o;
}
export async function thumbs(p: string, n: number) {
  const i = await probe(p); const o = path.join(cacheDir(), keyOf(p, 'th' + n) + '.jpg'); if (!fs.existsSync(o)) { const d = Math.max(0.1, i.dur); await run('ffmpeg', ['-v', 'error', '-y', '-i', p, '-vf', `fps=${n / d},scale=128:72:force_original_aspect_ratio=increase,crop=128:72,tile=${n}x1`, '-frames:v', '1', '-q:v', '5', o]); } return o;
}
export async function wav16(p: string) { const o = path.join(cacheDir(), keyOf(p, 'w16') + '.wav'); if (!fs.existsSync(o)) { await run('ffmpeg', ['-v', 'error', '-y', '-i', p, '-map', '0:a:0', '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', o + '.tmp.wav']); fs.renameSync(o + '.tmp.wav', o); } return o; }
/** Merapikan folder singgahan: sisakan maksimal ~3 GB berkas terbaru. */
export function trimCache(max = 3e9) { try { const d = cacheDir(); const a = fs.readdirSync(d).map((f) => { const p = path.join(d, f); const s = fs.statSync(p); return { p, s: s.size, t: s.atimeMs }; }).sort((x, y) => y.t - x.t); let t = 0; for (const f of a) { t += f.s; if (t > max || f.p.includes('.tmp.')) fs.rmSync(f.p, { force: true }); } } catch { /* abaikan */ } }
