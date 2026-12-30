import { Ctx, clamp } from './util';
export interface TS { font: string; weight?: number; size: number; color?: string; align?: 'left' | 'center' | 'right'; spacing?: number; maxW?: number; maxLines?: number; lh?: number; upper?: boolean; glow?: number; glowColor?: string; outline?: number; outlineColor?: string; shadow?: number; alpha?: number; italic?: boolean; min?: number; hollow?: boolean; valign?: 'top' | 'middle' | 'bottom' }
export interface Laid { lines: string[]; size: number; w: number; h: number; lw: number[]; asc: number }
export const fstr = (s: TS, size = s.size) => `${s.italic ? 'italic ' : ''}${s.weight || 400} ${size}px "${s.font}", "Plus Jakarta Sans", sans-serif`;
const mc = new OffscreenCanvas(8, 8).getContext('2d')!;
const cache = new Map<string, Laid>(); export const clearText = () => { cache.clear(); };
export function wrap(str: string, maxW: number, m: (s: string) => number): string[] {
  const out: string[] = []; for (const para of str.split('\n')) { const w = para.split(/\s+/).filter(Boolean); if (!w.length) { continue; } let cur = w[0]; for (let i = 1; i < w.length; i++) { const n = cur + ' ' + w[i]; if (m(n) <= maxW) cur = n; else { out.push(cur); cur = w[i]; } } out.push(cur); }
  // seimbangkan dua baris supaya baris terakhir tidak tinggal satu kata pendek
  if (out.length === 2 && !str.includes('\n')) { const w = str.split(/\s+/).filter(Boolean); let bi = -1, bd = 1e9; for (let i = 1; i < w.length; i++) { const a = m(w.slice(0, i).join(' ')), b = m(w.slice(i).join(' ')); if (a <= maxW && b <= maxW && Math.abs(a - b) < bd) { bd = Math.abs(a - b); bi = i; } } if (bi > 0) return [w.slice(0, bi).join(' '), w.slice(bi).join(' ')]; }
  return out;
}
/** Mengukur dan melipat teks; ukuran mengecil sendiri sampai muat. */
export function lay(str: string, s: TS): Laid {
  const t = s.upper ? str.toUpperCase() : str; const k = [t, s.font, s.weight, s.size, s.spacing, s.maxW, s.maxLines, s.lh, s.italic, s.min].join('|'); const c = cache.get(k); if (c) return c;
  let size = s.size, lines: string[] = [], lw: number[] = []; const min = s.min || Math.max(10, s.size * 0.3); const ml = s.maxLines || 1;
  for (;;) { mc.font = fstr(s, size); mc.letterSpacing = ((s.spacing || 0) * size) / 100 + 'px'; const m = (x: string) => mc.measureText(x).width; lines = s.maxW && ml > 1 ? wrap(t, s.maxW, m) : t.split('\n').filter(Boolean); lw = lines.map(m); if (!s.maxW || size <= min || (lines.length <= ml && Math.max(0, ...lw) <= s.maxW)) break; size = Math.max(min, size * 0.94); }
  const lh = (s.lh || 1.12) * size; const r = { lines, size, lw, w: Math.max(0, ...lw), h: lines.length ? lh * lines.length : 0, asc: size * 0.8 }; if (cache.size > 800) cache.clear(); cache.set(k, r); return r;
}
/** Menulis teks pada titik jangkar (x, y = tepi atas, tengah, atau bawah blok). Mengembalikan kotaknya. */
export function text(c: Ctx, str: string, x: number, y: number, s: TS) {
  const L = lay(str, s); if (!L.lines.length) return { x, y, w: 0, h: 0, size: L.size }; const lh = (s.lh || 1.12) * L.size; const top = s.valign === 'middle' ? y - L.h / 2 : s.valign === 'bottom' ? y - L.h : y;
  c.save(); c.font = fstr(s, L.size); const sp = ((s.spacing || 0) * L.size) / 100; c.letterSpacing = sp + 'px'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.globalAlpha *= clamp(s.alpha ?? 1);
  const al = s.align || 'left'; c.fillStyle = s.color || '#fff'; c.lineJoin = 'round';
  const one = (mode: 0 | 1 | 2) => L.lines.forEach((l, i) => { const lx = al === 'left' ? x : al === 'center' ? x - (L.lw[i] - sp) / 2 : x - L.lw[i] + sp; const by = top + lh * i + lh / 2 + L.size * 0.355; if (mode === 1) c.strokeText(l, lx, by); else c.fillText(l, lx, by); });
  if (s.glow) { c.shadowColor = s.glowColor || s.color || '#fff'; c.shadowBlur = s.glow * L.size * 0.5; one(0); if (s.glow > 0.5) one(0); c.shadowBlur = 0; c.shadowColor = 'transparent'; }
  if (s.shadow) { c.shadowColor = `rgba(0,0,0,${clamp(s.shadow)})`; c.shadowBlur = L.size * 0.18; c.shadowOffsetY = L.size * 0.05; }
  if (s.outline) { c.strokeStyle = s.outlineColor || '#000'; c.lineWidth = (s.outline * L.size) / 50; one(1); }
  if (s.hollow) { c.strokeStyle = s.color || '#fff'; c.lineWidth = Math.max(1.5, L.size / 45); one(1); } else one(0);
  c.restore(); const bx = al === 'left' ? x : al === 'center' ? x - L.w / 2 : x - L.w; return { x: bx, y: top, w: L.w, h: L.h, size: L.size };
}
