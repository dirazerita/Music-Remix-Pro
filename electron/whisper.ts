import { app, net } from 'electron'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import crypto from 'node:crypto';
import { run, wav16, keyOf, cacheDir, killJob } from './media';
const BASE = (!app.isPackaged && process.env.UJI_MODEL_URL) || 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/';
export const MODELS = [
  { id: 'base-q5_1', nama: 'Whisper Base · tercepat', ket: 'Sekitar 60 MB. Untuk komputer sangat lemah, ketepatan paling rendah.', mb: 60, dtw: 'base' },
  { id: 'small-q5_1', nama: 'Whisper Small · cepat dan ringan', ket: 'Sekitar 190 MB. Disarankan untuk laptop RAM 8 GB.', mb: 190, dtw: 'small' },
  { id: 'medium-q5_0', nama: 'Whisper Medium · seimbang', ket: 'Sekitar 540 MB. Perlu RAM 8 GB ke atas.', mb: 540, dtw: 'medium' },
  { id: 'large-v3-turbo-q5_0', nama: 'Whisper Turbo ringkas · akurat', ket: 'Sekitar 570 MB. Untuk prosesor 6 inti ke atas.', mb: 574, dtw: 'large.v3.turbo' },
  { id: 'large-v3-turbo', nama: 'Whisper Turbo penuh · paling akurat', ket: 'Sekitar 1,6 GB. Untuk komputer kuat, RAM 16 GB.', mb: 1624, dtw: 'large.v3.turbo' },
  ...(!app.isPackaged && process.env.UJI_MODEL ? [{ id: process.env.UJI_MODEL, nama: 'Model uji ' + process.env.UJI_MODEL, ket: 'Hanya untuk pengujian', mb: 1, dtw: process.env.UJI_MODEL }] : []),
];
const dir = () => { const d = (!app.isPackaged && process.env.UJI_MODEL_DIR) || path.join(app.getPath('userData'), 'model'); fs.mkdirSync(d, { recursive: true }); return d; };
export const file = (id: string) => path.join(dir(), `ggml-${id}.bin`);
export const recommend = () => (os.totalmem() > 13e9 && os.cpus().length >= 12 ? 'large-v3-turbo-q5_0' : 'small-q5_1');
export const list = () => MODELS.map((m) => ({ ...m, ada: fs.existsSync(file(m.id)), saran: m.id === recommend() }));
export const remove = (id: string) => fs.rmSync(file(id), { force: true });
const magicOk = (p: string) => { const f = fs.openSync(p, 'r'); const b = Buffer.alloc(4); fs.readSync(f, b, 0, 4, 0); fs.closeSync(f); return b.readUInt32LE(0) === 0x67676d6c; };
export function importFile(id: string, src: string) { if (!magicOk(src)) throw new Error('Berkas ini bukan model Whisper format ggml (.bin).'); fs.copyFileSync(src, file(id)); }

const live = new Map<string, () => void>();
export const cancelDl = (id: string) => live.get(id)?.();
/** Unduh dengan kemampuan melanjutkan, lalu cocokkan SHA-256 dari server bila tersedia. */
export function download(id: string, onP: (done: number, total: number) => void): Promise<void> {
  const url = BASE + `ggml-${id}.bin`, part = file(id) + '.part'; let sha = '';
  return new Promise<void>((ok, no) => {
    const have = fs.existsSync(part) ? fs.statSync(part).size : 0; const r = net.request({ url, redirect: 'manual' }); if (have) r.setHeader('Range', `bytes=${have}-`);
    let stop = false; live.set(id, () => { stop = true; r.abort(); no(new Error('DIBATALKAN')); });
    const grab = (h: Record<string, string | string[]>) => { const e = String(h['x-linked-etag'] || '').replace(/["W/]/g, ''); if (/^[0-9a-f]{64}$/.test(e)) sha = e; };
    r.on('redirect', (_s, _m, _u, h) => { grab(h as any); r.followRedirect(); });
    r.on('response', (res) => {
      grab(res.headers as any);
      if (res.statusCode === 416 && have) { finish(); return; } if (res.statusCode >= 400) { no(new Error(`Server model menjawab ${res.statusCode}. Coba lagi nanti.`)); return; }
      const cont = res.statusCode === 206; const total = Number(res.headers['content-length'] || 0) + (cont ? have : 0); let n = cont ? have : 0; const w = fs.createWriteStream(part, { flags: cont ? 'a' : 'w' });
      w.on('error', (e: any) => { r.abort(); no(new Error(e.code === 'ENOSPC' ? 'Ruang disk tidak cukup untuk menyimpan model.' : e.message)); });
      let last = 0; res.on('data', (d) => { w.write(d); n += d.length; const t = Date.now(); if (t - last > 200) { last = t; onP(n, total); } }); res.on('end', () => w.end(() => { if (stop) return; if (total && n < total) no(new Error('Unduhan terputus. Tekan unduh lagi untuk melanjutkan.')); else finish(); })); res.on('error', () => w.end(() => no(new Error('Unduhan terputus. Tekan unduh lagi untuk melanjutkan.'))));
    });
    r.on('error', (e) => { if (!stop) no(new Error('Tidak bisa mengunduh model. Periksa sambungan internet. (' + e.message + ')')); }); r.end();
    const finish = () => { const h = crypto.createHash('sha256'); fs.createReadStream(part).on('data', (d) => h.update(d)).on('end', () => { if ((sha && h.digest('hex') !== sha) || !magicOk(part)) { fs.rmSync(part, { force: true }); no(new Error('Berkas model rusak saat diunduh. Silakan unduh ulang.')); } else { fs.renameSync(part, file(id)); ok(); } }); };
  }).finally(() => live.delete(id)) as Promise<void>;
}

export interface Tok { t: string; s: number; e: number; p: number }
/** Menjalankan whisper.cpp di komputer ini dan mengembalikan kata beserta waktunya. */
export async function transcribe(o: { path: string; model: string; lang: string; prompt?: string }, onP: (f: number) => void): Promise<{ words: Tok[]; lang: string }> {
  const m = MODELS.find((x) => x.id === o.model); if (!m || !fs.existsSync(file(o.model))) throw new Error('Model pengenal lirik belum diunduh.');
  const wav = await wav16(o.path); const of = path.join(cacheDir(), keyOf(o.path, 'ws' + o.model + o.lang + (o.prompt || '')));
  if (!fs.existsSync(of + '.json')) {
    const th = Math.max(2, Math.min(8, Math.floor(os.cpus().length / 2) || 2)); const cwd = app.getPath('userData'); const rel = (x: string) => { const r = path.relative(cwd, x); return r.startsWith('..') || path.isAbsolute(r) ? x : r; }; // path relatif: aman untuk nama pengguna Windows dengan huruf khusus
    const args = ['-m', rel(file(o.model)), '-f', rel(wav), '-l', o.lang || 'auto', '-t', String(th), '-ojf', '-of', rel(of + '.tmp'), '-pp', '-dtw', m.dtw, '-nfa', '-bs', '2', '-bo', '2', '-sns', '-mc', '64'];
    if (o.prompt) args.push('--prompt', o.prompt);
    await run('whisper-cli', args, { id: 'whisper', cwd, onLine: (l) => { const x = /progress\s*=\s*(\d+)%/.exec(l); if (x) onP(+x[1] / 100); } }); fs.renameSync(of + '.tmp.json', of + '.json');
  }
  // nama token bisa terpotong di tengah huruf UTF-8, jadi baca sebagai latin1 lalu gabungkan
  const j = JSON.parse(fs.readFileSync(of + '.json', 'latin1')); const words: Tok[] = [];
  for (const sg of j.transcription || []) for (const t of sg.tokens || []) {
    const tx: string = t.text; if (/^\[_|^<\|/.test(tx)) continue; const s = t.t_dtw > 0 ? t.t_dtw / 100 : t.offsets.from / 1000; const e = Math.max(s + 0.04, t.offsets.to / 1000);
    if (tx.startsWith(' ') || !words.length) words.push({ t: tx, s, e, p: t.p }); else { const w = words[words.length - 1]; w.t += tx; w.e = Math.max(w.e, e); w.p = Math.min(w.p, t.p); }
  }
  for (const w of words) w.t = Buffer.from(w.t, 'latin1').toString('utf8').trim();
  const ws = words.filter((w) => /[\p{L}\p{N}]/u.test(w.t)); for (let i = 0; i < ws.length - 1; i++) { if (ws[i + 1].s < ws[i].s) ws[i + 1].s = ws[i].s + 0.02; ws[i].e = Math.min(Math.max(ws[i].s + 0.06, ws[i].e), Math.max(ws[i].s + 0.06, ws[i + 1].s)); }
  return { words: ws, lang: j.result?.language || o.lang };
}
export const cancel = () => killJob('whisper');
