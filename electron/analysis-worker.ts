// Analisis lagu: spektrum, bas, ketukan, bentuk gelombang. Dibaca mengalir dari ffmpeg supaya hemat RAM.
import { parentPort, workerData } from 'node:worker_threads';
import { spawn } from 'node:child_process';
const { ffmpeg, path } = workerData as { ffmpeg: string; path: string };
const SR = 44100, FPS = 60, HOP = SR / FPS, N = 2048, NB = 64, PR = 100;

// FFT radix-2 real sederhana
const cos = new Float32Array(N / 2), sin = new Float32Array(N / 2), win = new Float32Array(N), rev = new Uint16Array(N);
for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos((2 * Math.PI * i) / N); sin[i] = Math.sin((2 * Math.PI * i) / N); }
for (let i = 0; i < N; i++) { win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N); let r = 0; for (let b = 0; b < 11; b++) r |= ((i >> b) & 1) << (10 - b); rev[i] = r; }
const re = new Float32Array(N), im = new Float32Array(N), mag = new Float32Array(N / 2);
function fft(buf: Float32Array, off: number) {
  for (let i = 0; i < N; i++) { const j = rev[i]; re[i] = buf[off + j] * win[j]; im[i] = 0; }
  for (let s = 2; s <= N; s <<= 1) { const h = s >> 1, st = N / s; for (let i = 0; i < N; i += s) for (let j = 0, k = 0; j < h; j++, k += st) { const a = i + j, b = a + h; const tr = re[b] * cos[k] + im[b] * sin[k], ti = im[b] * cos[k] - re[b] * sin[k]; re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; } }
  for (let i = 0; i < N / 2; i++) mag[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]) / (N / 4);
}
const lo: number[] = [], hi: number[] = [];
for (let b = 0; b < NB; b++) { const f = (x: number) => 45 * Math.pow(14000 / 45, x / NB); lo.push(Math.max(1, Math.floor((f(b) * N) / SR))); hi.push(Math.max(lo[b] + 1, Math.ceil((f(b + 1) * N) / SR))); }
const chromaBin = new Int8Array(N / 2).fill(-1);
for (let i = 1; i < N / 2; i++) { const f = (i * SR) / N; if (f > 110 && f < 2200) chromaBin[i] = ((Math.round(12 * Math.log2(f / 440)) % 12) + 12) % 12; }

class Grow { a: Float32Array; n = 0; constructor(c = 1 << 16) { this.a = new Float32Array(c); } push(v: number) { if (this.n === this.a.length) { const b = new Float32Array(this.n * 2); b.set(this.a); this.a = b; } this.a[this.n++] = v; } }
const gB = new Grow(1 << 20), gBass = new Grow(), gRms = new Grow(), gFlux = new Grow(), gPk = new Grow(), gCh = new Grow();
const prev = new Float32Array(NB); const chAcc = new Float32Array(12); let chN = 0, frame = 0;
const pad = N / 2; let buf = new Float32Array(1 << 18), bn = pad, pos = 0, total = 0; let pkMin = 0, pkMax = 0, pkC = 0;

function frameDo(o: number) {
  fft(buf, o); let flux = 0;
  for (let b = 0; b < NB; b++) { let m = 0; for (let k = lo[b]; k < hi[b]; k++) if (mag[k] > m) m = mag[k]; const v = Math.log10(1 + 900 * m * (1 + b / 26)) / 2.6; gB.push(v); const d = v - prev[b]; if (d > 0) flux += d; prev[b] = v; }
  let bs = 0; for (let k = 2; k < 7; k++) bs += mag[k]; gBass.push(bs); gFlux.push(flux);
  let r = 0; const h0 = o + pad - (HOP >> 1); for (let i = h0; i < h0 + HOP; i++) r += buf[i] * buf[i]; gRms.push(Math.sqrt(r / HOP));
  for (let k = 5; k < 110; k++) if (chromaBin[k] >= 0) chAcc[chromaBin[k]] += mag[k];
  if (++chN === 30) { let mx = 1e-6; for (const c of chAcc) if (c > mx) mx = c; for (let i = 0; i < 12; i++) { gCh.push(chAcc[i] / mx); chAcc[i] = 0; } chN = 0; }
  frame++;
}
function feed(s16: Int16Array) {
  if (bn + s16.length > buf.length) { const keep = bn - pos; const nb = new Float32Array(Math.max(buf.length, keep + s16.length + N)); nb.set(buf.subarray(pos, bn)); buf = nb; bn = keep; pos = 0; }
  for (let i = 0; i < s16.length; i++) { const v = s16[i] / 32768; buf[bn++] = v; if (v < pkMin) pkMin = v; if (v > pkMax) pkMax = v; if (++pkC === SR / PR) { gPk.push(pkMin); gPk.push(pkMax); pkMin = pkMax = pkC = 0; } }
  total += s16.length;
  while (pos + N <= bn) { frameDo(pos); pos += HOP; }
}
function pct(g: Grow, p: number) { const st = Math.max(1, Math.floor(g.n / 20000)); const s: number[] = []; for (let i = 0; i < g.n; i += st) s.push(g.a[i]); s.sort((a, b) => a - b); return s[Math.floor((s.length - 1) * p)] || 1e-6; }
function env(g: Grow, dec: number, gamma = 1) { const top = pct(g, 0.97), base = pct(g, 0.1) * 0.6; const o = new Uint8Array(g.n); let v = 0; for (let i = 0; i < g.n; i++) { const x = Math.pow(Math.min(1, Math.max(0, (g.a[i] - base) / (top - base + 1e-9))), gamma); v = x > v ? v + (x - v) * 0.75 : v * dec; if (v < x) v = Math.max(v, x * 0.999); o[i] = Math.round(v * 255); } return o; }

function beats(flux: Grow, bass: Grow): { b: Float32Array; bpm: number } {
  const n = flux.n; if (n < FPS * 4) return { b: new Float32Array(0), bpm: 0 };
  const ft = pct(flux, 0.98), bt = pct(bass, 0.97); const o = new Float32Array(n);
  for (let i = 1; i < n; i++) o[i] = Math.min(1.5, flux.a[i] / ft) + 0.9 * Math.min(1.5, Math.max(0, bass.a[i] - bass.a[i - 1]) / bt * 2);
  let m = 0; const W = 30; const d = new Float32Array(n); for (let i = 0; i < Math.min(W, n); i++) m += o[i]; for (let i = 0; i < n; i++) { d[i] = Math.max(0, o[i] - m / (2 * W)); if (i + W < n) m += o[i + W]; if (i - W >= 0) m -= o[i - W]; }
  // autokorelasi 60..190 BPM
  const L0 = Math.round((60 * FPS) / 190), L1 = Math.round((60 * FPS) / 55); const seg = Math.min(n, FPS * 150), so = Math.floor((n - seg) / 2);
  const acf = (l: number) => { let a = 0; const li = Math.floor(l), fr = l - li; for (let i = so; i < so + seg - li - 1; i++) a += d[i] * (d[i + li] * (1 - fr) + d[i + li + 1] * fr); return a; };
  let best = 0, bl = 30; for (let l = L0; l <= L1; l += 0.25) { const bpm = (60 * FPS) / l; const pr = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 118) / 0.75, 2)); const a = (acf(l) + 0.5 * acf(l * 2) + 0.25 * acf(l * 4)) * pr; if (a > best) { best = a; bl = l; } }
  let fb = 0, fl = bl; for (let l = bl - 0.4; l <= bl + 0.4; l += 0.02) { const a = acf(l) + acf(l * 4) + acf(l * 8); if (a > fb) { fb = a; fl = l; } } bl = fl;
  // pelacakan ketukan (pemrograman dinamis)
  const sc = new Float32Array(n), bp = new Int32Array(n).fill(-1); const a0 = Math.round(bl * 0.6), a1 = Math.round(bl * 1.6); const pen: number[] = []; for (let k = a0; k <= a1; k++) pen[k] = -7 * Math.pow(Math.log(k / bl), 2);
  for (let i = 0; i < n; i++) { let bs = 0, bi = -1; for (let k = a0; k <= a1; k++) { const j = i - k; if (j < 0) break; const v = sc[j] * 0.995 + pen[k]; if (v > bs) { bs = v; bi = j; } } sc[i] = d[i] + bs; bp[i] = bi; }
  let e = n - 1, mv = -1; for (let i = Math.max(0, n - a1); i < n; i++) if (sc[i] > mv) { mv = sc[i]; e = i; }
  const r: number[] = []; while (e >= 0) { r.push(e / FPS); e = bp[e]; } r.reverse(); return { b: Float32Array.from(r), bpm: (60 * FPS) / bl };
}

const p = spawn(ffmpeg, ['-v', 'error', '-i', path, '-map', '0:a:0', '-ac', '1', '-ar', String(SR), '-f', 's16le', 'pipe:1'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
let rest: Buffer | null = null, err = '';
p.stderr.on('data', (d) => (err += d));
p.on('error', (e) => { throw e; });
p.stdout.on('data', (d: Buffer) => { if (rest) d = Buffer.concat([rest, d]); const n = d.length & ~1; rest = n < d.length ? d.subarray(n) : null; const c = Buffer.from(d.subarray(0, n)); feed(new Int16Array(c.buffer, c.byteOffset, n >> 1)); });
p.on('close', (code) => {
  if (!total) { parentPort!.postMessage({ error: err.trim().split('\n').pop() || 'kode ' + code }); return; }
  const dur = total / SR; feed(new Int16Array(N)); total -= N;
  const n = Math.min(frame, Math.ceil(dur * FPS)); gB.n = n * NB; gBass.n = gRms.n = gFlux.n = n;
  const bands = new Uint8Array(n * NB); const g = Math.max(0.35, pct(gB, 0.985)); const cur = new Float32Array(NB);
  for (let i = 0; i < n; i++) for (let b = 0; b < NB; b++) { const x = Math.min(1, gB.a[i * NB + b] / g); const y = Math.pow(x, 1.55); cur[b] = y > cur[b] ? cur[b] + (y - cur[b]) * 0.7 : Math.max(y, cur[b] - 0.032 - cur[b] * 0.03); bands[i * NB + b] = Math.round(cur[b] * 255); }
  const bt = beats(gFlux, gBass); const pk = new Int8Array(gPk.n); for (let i = 0; i < gPk.n; i++) pk[i] = Math.round(Math.max(-1, Math.min(1, gPk.a[i])) * 127);
  const ch = new Uint8Array(gCh.n); for (let i = 0; i < gCh.n; i++) ch[i] = Math.round(gCh.a[i] * 255);
  parentPort!.postMessage({ fps: FPS, n, nb: NB, dur, bands, bass: env(gBass, 0.9, 1.3), rms: env(gRms, 0.95), flux: env(gFlux, 0.85), beats: bt.b, bpm: bt.bpm, peaks: pk, peakRate: PR, chroma: ch, chromaRate: 2 });
});
