import { Aud, barsOf, Ctx, alpha, rr } from './util'; import type { WaveKind } from './types';
const tmp: Record<number, Float32Array> = {}; const get = (b: Float32Array, n: number) => barsOf(b, n, (tmp[n] ||= new Float32Array(n)) as any);
export interface WO { a: string; b?: string; n?: number; amp?: number; anchor?: 'bottom' | 'middle' | 'top'; th?: number }
/** Gelombang di dalam kotak. */
export function wave(c: Ctx, k: WaveKind, x: number, y: number, w: number, h: number, A: Aud, o: WO) {
  if (k === 'mati' || k === 'melingkar') return; const amp = o.amp ?? 1; const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, o.a); g.addColorStop(1, o.b || o.a); c.save(); c.fillStyle = g; c.strokeStyle = g; c.lineCap = 'round'; c.lineJoin = 'round';
  const mid = y + h / 2, bot = o.anchor === 'middle' ? mid : y + h; const n = o.n || Math.round(w / 17);
  if (k === 'batang' || k === 'cermin') { const v = get(A.bands, n), st = w / n, bw = st * 0.58; c.beginPath(); for (let i = 0; i < n; i++) { const q = Math.max(bw, v[i] * h * amp); const m = k === 'cermin' || o.anchor === 'middle'; c.roundRect(x + i * st + (st - bw) / 2, m ? mid - q / 2 : o.anchor === 'top' ? y : bot - q, bw, q, bw / 2); } c.fill(); }
  else if (k === 'balok') { const nb = Math.min(n, Math.round(w / 26)); const v = get(A.bands, nb), st = w / nb, bw = st * 0.76, sh = Math.max(5, h / 14), gp = sh * 0.36; c.beginPath(); for (let i = 0; i < nb; i++) { const q = Math.max(1, Math.round((v[i] * h * amp) / (sh + gp))); for (let j = 0; j < q; j++) c.rect(x + i * st, y + h - (j + 1) * (sh + gp), bw, sh); } c.fill(); }
  else if (k === 'titik') { const v = get(A.bands, n), st = w / n; c.beginPath(); for (let i = 0; i < n; i++) { const r = st * (0.16 + v[i] * 0.24), d = (v[i] * h * amp) / 2; for (const s of d > r * 2 ? [-1, 1] : [0]) { const cx = x + i * st + st / 2, cy = mid + s * d; c.moveTo(cx + r, cy); c.arc(cx, cy, r, 0, 7); } } c.fill(); }
  else { const m = 48, v = get(A.bands, m); const pt = (i: number, s: number, q = 1) => mid - s * v[i] * h * 0.5 * amp * q * (0.35 + 0.65 * Math.sin((Math.PI * i) / (m - 1)));
    const curve = (s: number, q = 1) => { for (let i = 0; i < m; i++) { const px = x + (w * i) / (m - 1), py = pt(i, k === 'garis' ? (i % 2 ? 1 : -1) * s : s, q); if (!i) c.lineTo(px, py); else { const ox = x + (w * (i - 1)) / (m - 1), oy = pt(i - 1, k === 'garis' ? ((i - 1) % 2 ? 1 : -1) * s : s, q); c.quadraticCurveTo(ox, oy, (ox + px) / 2, (oy + py) / 2); if (i === m - 1) c.lineTo(px, py); } } };
    if (k === 'garis') { c.lineWidth = o.th || 4; c.beginPath(); c.moveTo(x, mid); curve(1); c.stroke(); c.globalAlpha *= 0.35; c.beginPath(); c.moveTo(x, mid); curve(-1, 0.7); c.stroke(); }
    else if (k === 'isi') { c.beginPath(); c.moveTo(x, mid); curve(1); c.lineTo(x + w, mid); c.closePath(); c.fill(); c.globalAlpha *= 0.4; c.beginPath(); c.moveTo(x, mid); curve(-1, 0.7); c.lineTo(x + w, mid); c.closePath(); c.fill(); }
    else for (let j = 0; j < 4; j++) { c.globalAlpha = 0.95 - j * 0.23; c.lineWidth = 3; c.beginPath(); c.moveTo(x, mid); curve(j % 2 ? -1 : 1, 1 - j * 0.2); c.stroke(); } }
  c.restore();
}
export function ring(c: Ctx, cx: number, cy: number, r: number, len: number, A: Aud, a: string, b: string, n = 120) {
  const h = n / 2, v = get(A.bands, h); c.save(); c.lineCap = 'round'; c.lineWidth = Math.max(3, ((2 * Math.PI * r) / n) * 0.52); const g = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, a); g.addColorStop(1, b); c.strokeStyle = g; c.beginPath();
  for (let i = 0; i < n; i++) { const q = 5 + v[i < h ? i : n - 1 - i] * len, t = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2; c.moveTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r); c.lineTo(cx + Math.cos(t) * (r + q), cy + Math.sin(t) * (r + q)); } c.stroke(); c.restore();
}
/** Batang mengelilingi kotak foto. */
export function ringBox(c: Ctx, x: number, y: number, s: number, len: number, A: Aud, a: string, b: string) { const n = 26, v = get(A.bands, n), st = s / n; c.save(); const g = c.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); for (let i = 0; i < n; i++) { const q = 4 + v[i] * len, p = i * st + st * 0.25, w = st * 0.5; c.rect(x + p, y - q - 6, w, q); c.rect(x + s - p - w, y + s + 6, w, q); c.rect(x - q - 6, y + s - p - w, q, w); c.rect(x + s + 6, y + p, q, w); } c.fill(); c.restore(); }
export { rr, alpha };
