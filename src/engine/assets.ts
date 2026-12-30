import { mediaUrl, Src } from './util'; import type { Project, Clip } from './types';
export interface VNeed { key: string; path: string; time: number; loop: boolean; rate: number; w?: number; h?: number }
/** Sumber gambar bergerak. Pratinjau memakai <video>, ekspor memakai bingkai dari ffmpeg. */
export interface VideoPool { get(key: string): Src | null }
export class Images {
  private m = new Map<string, { s: ImageBitmap | null; bad?: boolean; p: Promise<void> }>(); ver = 0; onLoad?: () => void;
  get(path?: string): ImageBitmap | null { if (!path) return null; const e = this.m.get(path); if (e) return e.s; this.load(path); return null; }
  bad(path?: string) { return !!path && !!this.m.get(path)?.bad; }
  load(path: string, max = 2600): Promise<void> {
    const e = this.m.get(path); if (e) return e.p; const o: { s: ImageBitmap | null; bad?: boolean; p: Promise<void> } = { s: null, p: Promise.resolve() }; this.m.set(path, o);
    o.p = (async () => { try { const b = await (await fetch(mediaUrl(path))).blob(); let i: ImageBitmap; if (/svg/.test(b.type) || path.toLowerCase().endsWith('.svg')) { const im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); const k = 1024 / Math.max(im.naturalWidth || 1, im.naturalHeight || 1); const cv = new OffscreenCanvas(Math.max(1, (im.naturalWidth || 1024) * k), Math.max(1, (im.naturalHeight || 1024) * k)); cv.getContext('2d')!.drawImage(im, 0, 0, cv.width, cv.height); i = cv.transferToImageBitmap(); } else i = await createImageBitmap(b); const k = max / Math.max(i.width, i.height); if (k < 1) { const j = await createImageBitmap(i, { resizeWidth: Math.round(i.width * k), resizeHeight: Math.round(i.height * k), resizeQuality: 'high' }); i.close(); i = j; } o.s = i; } catch { o.bad = true; } this.ver++; this.onLoad?.(); })(); return o.p;
  }
  forget(path: string) { this.m.get(path)?.s?.close(); this.m.delete(path); this.ver++; }
}
export const clipAt = (cs: Clip[], t: number) => cs.find((c) => t >= c.start - 1e-6 && t < c.start + c.dur - 1e-6);
export const srcTime = (c: Clip, t: number) => c.in + (t - c.start) * c.speed;
/** Semua video yang dibutuhkan pada waktu t (t = waktu lagu). */
export function needed(p: Project, t: number): VNeed[] {
  const r: VNeed[] = []; const useMv = p.mv.on;
  if (useMv) { const md = new Map(p.mv.media.map((m) => [m.id, m])); const add = (c: Clip, tt: number) => { const m = c.media && md.get(c.media); if (m && m.kind === 'video') r.push({ key: c.id, path: m.path, time: Math.max(0, srcTime(c, tt)), loop: false, rate: c.speed, w: m.w, h: m.h }); };
    for (const k of ['V1', 'V2', 'V3', 'V4'] as const) { const tr = p.mv.tracks[k]; if (tr.off) continue; const c = clipAt(tr.clips, t); if (!c) continue; add(c, t); if (c.trans && c.trans.kind !== 'potong' && t < c.start + c.trans.dur) { const pv = tr.clips.find((q) => q !== c && Math.abs(q.start + q.dur - c.start) < 0.05); if (pv) add(pv, t); } }
  }
  const covered = useMv && !p.mv.tracks.V1.off && clipAt(p.mv.tracks.V1.clips, t);
  if (!covered) { if (p.cover?.kind === 'video') r.push({ key: 'cover', path: p.cover.path, time: Math.max(0, t), loop: true, rate: 1 }); if (p.room === 'remix' && p.remix.bg === 'media' && p.remix.bgMedia?.kind === 'video') r.push({ key: 'bg', path: p.remix.bgMedia.path, time: Math.max(0, t), loop: true, rate: 1 }); }
  return r;
}
const loaded = new Set<string>();
/** Memuat font lebih dulu supaya bingkai pertama tidak memakai font pengganti. */
export async function ensureFonts(fams: { f: string; w?: number }[]) { await Promise.all(fams.map(async ({ f, w }) => { const k = f + '|' + (w || 400); if (loaded.has(k)) return; loaded.add(k); try { await document.fonts.load(`${w || 400} 40px "${f}"`, 'AaĀ é'); } catch { /* font tidak ada */ } })); }
