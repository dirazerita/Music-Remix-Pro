import { app, net } from 'electron'; import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process';
import cfg from '../app.config.json';
const DEV = !app.isPackaged; const DAY = 86400e3;
const reg = (a: string[]) => { try { return execFileSync('reg', a, { windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };

let raw = '';
function machineRaw() {
  if (raw) return raw; if (DEV && process.env.UJI_MESIN) return (raw = process.env.UJI_MESIN);
  if (process.platform === 'win32') { const m = /MachineGuid\s+REG_SZ\s+(\S+)/.exec(reg(['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid', '/reg:64'])); if (m) return (raw = m[1]); }
  try { return (raw = fs.readFileSync('/etc/machine-id', 'utf8').trim()); } catch { /* lanjut */ }
  return (raw = os.hostname() + '|' + (os.cpus()[0]?.model || ''));
}
/** Sidik komputer menurut aturan VibeTool.id: SHA-256 dari ID mesin. Caranya tidak boleh diganti, karena tiap komputer akan terhitung sebagai perangkat baru. */
export const sidik = () => crypto.createHash('sha256').update(machineRaw()).digest('hex');

export interface Tolak { e: string; m: string }
/** code: kode dari versi 1.3.0 ke bawah, hanya dipakai untuk memberi tahu pemiliknya. cek: pemeriksaan berhasil terakhir, 0 kalau kuncinya ditolak. exp: 0 berarti selamanya. */
interface State { first: number; last: number; gen: number; code: string; tahu?: boolean; kunci?: string; cek?: number; exp?: number; produk?: string; maks?: number; tolak?: Tolak }
const mac = (s: string) => crypto.createHmac('sha256', 'st|' + machineRaw()).update(s).digest('hex').slice(0, 32);
const pack = (s: State) => { const j = Buffer.from(JSON.stringify(s)).toString('base64'); return j + '.' + mac(j); };
const unpack = (t: string): State | null => { try { const [j, m] = t.trim().split('.'); if (mac(j) !== m) return null; return JSON.parse(Buffer.from(j, 'base64').toString()); } catch { return null; } };
const tag = crypto.createHash('sha1').update(cfg.idLisensi).digest('hex').slice(0, 12); const RK = 'HKCU\\Software\\Classes\\.' + tag;
function files() { if (DEV && process.env.UJI_DATA) return [path.join(process.env.UJI_DATA, 'a.dat'), path.join(process.env.UJI_DATA, 'b.dat')]; return [path.join(app.getPath('appData'), '.' + tag, 'k.dat'), process.platform === 'win32' ? path.join(process.env.PROGRAMDATA || 'C:\\ProgramData', tag, 'k.dat') : path.join(os.homedir(), '.config', '.' + tag + 'b')]; }
export const now = () => Date.now() + (DEV ? Number(process.env.UJI_GESER || 0) * DAY : 0);
let st: State | null = null, saved = 0, savedLast = 0;
function load(): State {
  if (st) return st; const all: State[] = [];
  for (const f of files()) { try { const s = unpack(fs.readFileSync(f, 'utf8')); if (s) all.push(s); } catch { /* belum ada */ } }
  if (process.platform === 'win32') { const m = /REG_SZ\s+(\S+)/.exec(reg(['query', RK, '/v', 'k'])); const s = m && unpack(m[1]); if (s) all.push(s); }
  const t = now(); if (!all.length) st = { first: t, last: t, gen: 0, code: '' };
  else { const g = Math.max(...all.map((s) => s.gen)); const top = all.filter((s) => s.gen === g); st = { first: Math.min(...all.map((s) => s.first)), last: Math.max(...top.map((s) => s.last)), gen: g, code: '' }; const l = top.find((s) => s.kunci) || top.find((s) => s.code) || top[0]; st = { ...l, ...st }; st.code = l.code || ''; }
  save(); return st;
}
/** Folder ProgramData bisa dibaca semua pengguna komputer, jadi kunci lisensinya tidak ikut ditulis di sana. */
function save() { if (!st) return; saved = Date.now(); savedLast = st.last; const t = pack(st), umum = process.platform === 'win32' ? pack({ first: st.first, last: st.last, gen: st.gen, code: '' }) : t; files().forEach((f, i) => { try { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, i ? umum : t); } catch { /* tempat lain masih ada */ } }); if (process.platform === 'win32') reg(['add', RK, '/v', 'k', '/t', 'REG_SZ', '/d', t, '/f']); }
/** Waktu yang dipakai: tidak pernah mundur dari waktu terakhir yang tercatat. */
function eff() { const s = load(); const t = now(); if (t > s.last) { s.last = t; if (t - savedLast > 6e5 || Date.now() - saved > 120e3) save(); } return Math.max(t, s.last); }

export interface Status { mode: 'coba' | 'berkala' | 'selamanya' | 'habis'; ok: boolean; exp: number; left: number; was?: 'coba' | 'lisensi'; clock: boolean; kunci?: string; produk?: string; maks?: number; luring?: number; tolak?: Tolak; lama?: boolean }
const V = { api: DEV && process.env.UJI_API ? process.env.UJI_API : cfg.vibetool.api, produk: DEV && process.env.UJI_PRODUK ? process.env.UJI_PRODUK : cfg.vibetool.produk }, LURING = cfg.vibetool.hariLuring * DAY;
const samar = (k: string) => (k.length > 9 ? k.slice(0, 4) + k.slice(4, -4).replace(/[^-]/g, '•') + k.slice(-4) : '••••');
export function status(): Status {
  const s = load(), t = eff(), clock = s.last - now() > 36e5; const base = { clock, kunci: s.kunci ? samar(s.kunci) : undefined, produk: s.produk, maks: s.maks, lama: !!s.code && !s.kunci }; let tolak = s.tolak;
  if (s.kunci && s.cek) {
    if (s.exp && s.exp <= t) tolak = { e: 'license_expired', m: 'Masa berlaku lisensi ini sudah habis.' };
    else if (s.cek + LURING <= t) tolak = { e: 'luring', m: `Lisensi ini sudah lebih dari ${cfg.vibetool.hariLuring} hari belum diperiksa. Sambungkan internet, lalu klik Periksa lagi.` };
    else return { ...base, mode: s.exp ? 'berkala' : 'selamanya', ok: true, exp: s.exp || 0, left: s.exp ? s.exp - t : 0, luring: s.cek + LURING };
  }
  const exp = s.first + cfg.hariCoba * DAY; return exp > t ? { ...base, tolak, mode: 'coba', ok: true, exp, left: exp - t } : { ...base, tolak, mode: 'habis', was: s.kunci ? 'lisensi' : 'coba', ok: false, exp, left: 0 };
}

const TOLAK = new Set(['license_not_found', 'license_expired', 'device_limit_exceeded']);
interface Jawaban { sah?: any; tolak?: Tolak; jam?: number }
/** Bertanya ke VibeTool.id. Hanya penolakan yang dikenal yang dianggap penolakan; selain itu dianggap gangguan sementara dan jawabannya null. */
async function tanya(kunci: string): Promise<Jawaban | null> {
  try {
    const r = await net.fetch(V.api + '/license/validate', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ key: kunci, ...(V.produk ? { product_slug: V.produk } : {}), device_fingerprint: sidik(), device_label: os.hostname().slice(0, 64) || undefined }), cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(10000) });
    if (r.status === 422) return { tolak: { e: 'salah', m: 'Kunci lisensi belum lengkap. Salin lagi dari Lisensi Saya di VibeTool.id.' } };
    const j: any = await r.json(); if (r.status === 200 && j?.valid === true && j.license) return { sah: j, jam: Date.parse(r.headers.get('date') || '') || 0 };
    if ((r.status === 403 || r.status === 404) && j?.valid === false && TOLAK.has(j.error)) return { tolak: { e: j.error, m: String(j.message || 'Kunci lisensi ditolak.').slice(0, 300) } }; return null;
  } catch { return null; }
}
/** Setiap perubahan lisensi menaikkan gen, supaya catatan lama di tempat lain tidak terpakai lagi. */
function catat(x: Partial<State>, jam = 0) { const s = load(), n = now(); if (jam && Math.abs(jam - n) < 36e5 && s.last > n) s.last = n; Object.assign(s, x); s.gen = Math.max(s.gen + 1, n); save(); }
function terima(kunci: string, { sah: j, jam }: Jawaban) { const l = j.license, e = l.is_lifetime || !l.expires_at ? 0 : Date.parse(l.expires_at) || 0; catat({ kunci, tolak: undefined, exp: e, produk: String(l.product?.title || '').slice(0, 80), maks: Number(j.max_devices) || 0 }, jam); catat({ cek: eff() }); }
const rapi = (t: string) => { const k = t.replace(/\s+/g, ''); return /^\w{4}(-\w{4}){3}$/.test(k) ? k.toUpperCase() : k; };
export type Hasil = Status & { gagal?: Tolak };
/** Kunci yang sudah tersimpan tidak diganti sebelum kunci barunya diterima. */
export async function aktifkan(teks: string): Promise<Hasil> {
  const k = rapi(String(teks || '')); if (!k || k.length > 200) return { ...status(), gagal: { e: 'salah', m: 'Kunci lisensi belum lengkap. Salin lagi dari Lisensi Saya di VibeTool.id.' } };
  const r = await tanya(k); if (!r) return { ...status(), gagal: { e: 'luring', m: 'VibeTool.id tidak bisa dihubungi. Periksa internetmu, lalu coba lagi.' } }; if (r.tolak) return { ...status(), gagal: r.tolak }; terima(k, r); return status();
}
let jalan: Promise<Status> | null = null, gagal = false;
/** Memeriksa ulang kunci yang tersimpan. Kunci yang ditolak tetap disimpan karena bisa berlaku lagi setelah diperpanjang atau perangkatnya direset. */
export function periksa(): Promise<Hasil> {
  const k = load().kunci; if (!k) return Promise.resolve(status());
  return (jalan ||= tanya(k).then((r) => { gagal = !r; if (load().kunci === k && r) { if (r.tolak) { if (r.tolak.e !== 'salah') catat({ cek: 0, tolak: r.tolak }); } else terima(k, r); } return status(); }).finally(() => { jalan = null; })).then((s) => (gagal ? { ...s, gagal: { e: 'luring', m: 'VibeTool.id tidak bisa dihubungi. Periksa internetmu, lalu coba lagi.' } } : s));
}
export const perluPeriksa = () => { const s = load(); return !!s.kunci && (gagal || (!!s.cek && eff() - s.cek > DAY)); };
/** Dipakai sebelum ekspor: kalau terkunci padahal kuncinya ada, kuncinya diperiksa dulu. */
export async function pastikan(): Promise<Status> { const s = status(); return s.ok || !s.kunci ? s : periksa(); }
/** Keadaan saat aplikasi dibuka. tunjuk: jendela lisensi perlu dimunculkan. */
export function pembuka(): Status & { tunjuk: boolean } { const l = status(), s = load(), baru = !!l.lama && !s.tahu; if (baru) { s.tahu = true; save(); } return { ...l, tunjuk: !!l.tolak || baru }; }
export async function admin(): Promise<string> { let n = ''; try { const r = await net.fetch(V.api + '/setting/whatsapp-admin', { headers: { accept: 'application/json' }, credentials: 'omit', signal: AbortSignal.timeout(10000) }); n = String((await r.json())?.number || ''); } catch { /* dijawab di bawah */ } if (!/^\d{8,15}$/.test(n)) throw new Error('Nomor admin belum bisa diambil. Coba lagi nanti.'); return `https://wa.me/${n}?text=${encodeURIComponent(`Halo Admin, saya butuh bantuan lisensi ${cfg.nama}.`)}`; }
export const flush = () => { if (st) { eff(); save(); } };
