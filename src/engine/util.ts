import type { Features } from './types';
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Src = HTMLImageElement | ImageBitmap | HTMLVideoElement | HTMLCanvasElement | OffscreenCanvas | VideoFrame;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const outBack = (x: number) => { x = clamp(x); const c = 1.6; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const outCubic = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
/** Angka acak tetap: hasil pratinjau dan ekspor selalu sama. */
export const rnd = (i: number, s = 0) => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(s + 77, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; h = Math.imul(h, 0x165667b1); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export const noise = (x: number, s = 0) => { const i = Math.floor(x), f = x - i; return lerp(rnd(i, s), rnd(i + 1, s), f * f * (3 - 2 * f)); };
export const mediaUrl = (p: string) => { const b = new TextEncoder().encode(p); let h = ''; for (const c of b) h += c.toString(16).padStart(2, '0'); return `media://lokal/${h}`; };
export const fmt = (t: number, d = 0) => { t = Math.max(0, t); const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${d ? s.toFixed(d).padStart(3 + d, '0') : String(Math.floor(s)).padStart(2, '0')}`; };

export function rgb(c: string): [number, number, number] { const h = c.replace('#', ''); const f = h.length === 3 ? h.replace(/./g, '$&$&') : h; const n = parseInt(f.slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export const hex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
export const alpha = (c: string, a: number) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${clamp(a)})`; };
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return hex(lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)); };
export const lum = (c: string) => { const [r, g, b] = rgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };

export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
export function poly(c: Ctx, pts: number[]) { c.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[0], pts[1]); c.closePath(); }
export function star(c: Ctx, x: number, y: number, r: number, n = 5, k = 0.45, rot = -Math.PI / 2) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, q = i % 2 ? r * k : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
export const srcSize = (s: Src): [number, number] => { const a = s as any; return [a.videoWidth || a.displayWidth || a.naturalWidth || a.width || 1, a.videoHeight || a.displayHeight || a.naturalHeight || a.height || 1]; };
/** Menggambar memenuhi kotak (seperti object-fit: cover) dengan geseran dan perbesaran. */
export function cover(c: Ctx, s: Src, x: number, y: number, w: number, h: number, px = 0, py = 0, z = 1) {
  const [sw, sh] = srcSize(s); const k = Math.max(w / sw, h / sh) * Math.max(1, z); const cw = w / k, ch = h / k; const mx = (sw - cw) / 2, my = (sh - ch) / 2;
  c.drawImage(s as CanvasImageSource, clamp(mx - px * mx, 0, sw - cw), clamp(my - py * my, 0, sh - ch), cw, ch, x, y, w, h);
}
export function contain(c: Ctx, s: Src, x: number, y: number, w: number, h: number) { const [sw, sh] = srcSize(s); const k = Math.min(w / sw, h / sh); c.drawImage(s as CanvasImageSource, x + (w - sw * k) / 2, y + (h - sh * k) / 2, sw * k, sh * k); }

export interface Aud { bands: Float32Array; bass: number; rms: number; flux: number; since: number; beat: number; phase: number; period: number }
const Z: Aud = { bands: new Float32Array(64), bass: 0, rms: 0, flux: 0, since: 9, beat: -1, phase: 0, period: 0.5 };
export class Reader {
  private o: Aud = { ...Z, bands: new Float32Array(64) }; constructor(public f: Features | null) {}
  at(t: number): Aud {
    const f = this.f, o = this.o; if (!f || !f.n) { for (let i = 0; i < 64; i++) o.bands[i] = 0.12 + 0.1 * Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.31)); o.bass = 0; o.rms = 0.3; o.since = 9; return o; }
    const x = clamp(t * f.fps, 0, f.n - 1), i = Math.floor(x), k = Math.min(f.n - 1, i + 1), u = x - i; const a = i * f.nb, b = k * f.nb;
    for (let j = 0; j < f.nb; j++) o.bands[j] = (f.bands[a + j] * (1 - u) + f.bands[b + j] * u) / 255;
    o.bass = lerp(f.bass[i], f.bass[k], u) / 255; o.rms = lerp(f.rms[i], f.rms[k], u) / 255; o.flux = f.flux[i] / 255;
    let lo = 0, hi = f.beats.length; while (lo < hi) { const m = (lo + hi) >> 1; if (f.beats[m] <= t) lo = m + 1; else hi = m; } o.beat = lo - 1; o.period = f.bpm ? 60 / f.bpm : 0.5; o.since = lo ? t - f.beats[lo - 1] : 9; o.phase = clamp(o.since / o.period); return o;
  }
}
/** Meringkas 64 pita spektrum menjadi n batang. */
export const barsOf = (b: Float32Array, n: number, out = new Float32Array(n)) => { for (let i = 0; i < n; i++) { const x = (i / Math.max(1, n - 1)) * 59 + 1, k = Math.floor(x), u = x - k; out[i] = b[k] * (1 - u) + b[Math.min(63, k + 1)] * u; } return out; };
