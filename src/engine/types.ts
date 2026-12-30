export type Ratio = '16:9' | '1:1' | '9:16';
export type Room = 'remix' | 'pop' | 'rock' | 'rnb';
export type Voice = 'L' | 'P' | 'D';
export interface Word { t: string; s: number; e: number }
export interface Line { id: string; s: number; e: number; words: Word[]; conf: number; voice?: Voice }
export interface MediaRef { path: string; name: string; dur: number }
export interface Pic { path: string; kind: 'image' | 'video' }

export interface Palette { a: string; b: string; bg: string; ink: string }
export type WaveKind = 'batang' | 'cermin' | 'garis' | 'titik' | 'balok' | 'isi' | 'melingkar' | 'pita' | 'mati';
export type FrameKind = 'polos' | 'kaca' | 'neon' | 'piringan' | 'polaroid' | 'ganda' | 'heksagon' | 'film' | 'sudut' | 'kaset';
export type BgKind = 'gradien' | 'asap' | 'sutra' | 'aurora' | 'lantai' | 'bintang' | 'sampul' | 'garis' | 'polos' | 'media';

export interface Remix {
  theme: string; layout: 'kiri' | 'tengah' | 'kanan'; pal: Palette;
  wave: WaveKind; wavePos: 'samping' | 'bawah'; waveSize: number; frame: FrameKind;
  bg: BgKind; bgMedia?: Pic; bgDim: number; bgBlur: number; bgMotion: number;
  pulse: number; tilt: number; halo: number;
  rain: number; snow: number; smoke: number; dust: number; petal: number;
  vignette: number; grain: number; flash: number;
}
export interface TplOv {
  tone?: number; toneCustom?: Partial<Palette>; bw?: boolean; wave?: WaveKind; waveSize?: number; logoPos?: LogoPos;
  titleFont?: string; titleSize?: number; date?: string; deco?: Record<string, string>; px?: number; py?: number; pz?: number; motion?: number;
}
export type LogoPos = 'ka' | 'ki' | 'kab' | 'kib'; // kanan-atas, kiri-atas, kanan-bawah, kiri-bawah
export type TextId = 'title' | 'artist' | 'sub' | 'lyric' | 'channel';
export interface DeepText { dx?: number; dy?: number; scale?: number; rot?: number; font?: string; color?: string; spacing?: number; upper?: boolean; outline?: number; opacity?: number; hide?: boolean; align?: 'left' | 'center' | 'right' }
export type LyricStyle = 'fokus' | 'dua' | 'gulir' | 'kata';
export type ShortLyric = 'blok' | 'karaoke' | 'pantul' | 'ketik';
export type KarStyle = 'sapu' | 'bola' | 'sorot' | 'lompat' | 'garis' | 'cahaya' | 'kotak' | 'baris';

export interface TextCfg { titleFont: string; lyricFont: string; titleSize: number; lyricSize: number; glow: number; lyricStyle: LyricStyle; deep: boolean; items: Record<string, Partial<Record<TextId, DeepText>>> }

export type ClipKind = 'video' | 'image' | 'audio' | 'text';
export type TransKind = 'potong' | 'larut' | 'gelap' | 'terang' | 'geser' | 'sapu' | 'zoom' | 'putar' | 'glitch' | 'iris';
export interface EnvPt { t: number; v: number }
export interface Clip {
  id: string; kind: ClipKind; media?: string; start: number; dur: number; in: number; speed: number;
  x: number; y: number; scale: number; rot: number; opacity: number; fit: 'cover' | 'contain';
  vol: number; env: EnvPt[]; fadeIn: number; fadeOut: number; mute?: boolean;
  bright: number; contrast: number; sat: number; flip?: boolean;
  text?: string; font?: string; color?: string; size?: number; box?: boolean;
  trans?: { kind: TransKind; dur: number };
}
export type TrackId = 'V1' | 'V2' | 'V3' | 'V4' | 'A1' | 'A2' | 'A3' | 'A4';
export interface Track { off?: boolean; solo?: boolean; lock?: boolean; gain: number; clips: Clip[] }
export interface MvMedia { id: string; path: string; name: string; kind: 'video' | 'image' | 'audio'; dur: number; w: number; h: number; hasAudio: boolean }
export interface Mv { on: boolean; media: MvMedia[]; tracks: Record<TrackId, Track>; marks: number[]; loop?: [number, number]; magnet: boolean; snap: boolean }

export interface Post { lang: 'id' | 'en'; title?: string; desc?: string; hashtags?: string; tags?: string; thumbT: number; thumbLyric: boolean }

export interface Project {
  v: 1; id: string; song?: MediaRef; vocal?: MediaRef; beat?: MediaRef;
  title: string; artist: string; sub: string;
  lines: Line[]; lyricOffset: number; showLyric: boolean; lang: string;
  cover?: Pic; channel: { name: string; tagline: string; logo?: string };
  ratio: Ratio; room: Room; remix: Remix; tpl: Record<'pop' | 'rock' | 'rnb', string>; tplOv: Record<string, TplOv>;
  text: TextCfg; logo: { show: boolean; pos: LogoPos; size: number; opacity: number };
  intro: { on: boolean; dur: number }; outro: { on: boolean; dur: number; text: string };
  short: { on: boolean; len: number; start: number; hook: string; lyric: ShortLyric; prev: Ratio };
  kar: { on: boolean; style: KarStyle; size: number; y: number; x: number; cL: string; cP: string; cD: string; base: string; useBeat: boolean; count: boolean };
  mv: Mv; post: Post;
}
export interface ExportCfg { res: 720 | 1080 | 1440 | 2160; fps: 30 | 60; quality: 'standar' | 'tinggi' | 'maksimal'; audio: 'aac' | 'flac' | 'wav'; dir: string }

export interface Features { fps: number; n: number; nb: number; dur: number; bands: Uint8Array; bass: Uint8Array; rms: Uint8Array; flux: Uint8Array; beats: Float32Array; bpm: number; peaks: Int8Array; peakRate: number; chroma: Uint8Array; chromaRate: number }

export const DIM: Record<Ratio, [number, number]> = { '16:9': [1920, 1080], '1:1': [1080, 1080], '9:16': [1080, 1920] };
let c = 0; export const uid = (p = 'x') => p + Date.now().toString(36) + (c++).toString(36);
