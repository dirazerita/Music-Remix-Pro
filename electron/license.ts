import { app, net } from 'electron'; import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process';
import cfg from '../app.config.json'; import { rapi, turunkan } from './kode';
const DEV = !app.isPackaged; const DAY = 86400e3;
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export function unb58(s: string) { let n = 0n; for (const c of s) { const i = B58.indexOf(c); if (i < 0) throw new Error('huruf'); n = n * 58n + BigInt(i); } let h = n.toString(16); if (h.length % 2) h = '0' + h; const b = Buffer.from(h, 'hex'); let z = 0; while (s[z] === '1') z++; return Buffer.concat([Buffer.alloc(z), b]); }
const b58 = (b: Buffer) => { let n = BigInt('0x' + b.toString('hex')), s = ''; while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; } for (const x of b) { if (x) break; s = '1' + s; } return s; };
const reg = (a: string[]) => { try { return execFileSync('reg', a, { windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };

let raw = '';
function machineRaw() {
  if (raw) return raw; if (DEV && process.env.UJI_MESIN) return (raw = process.env.UJI_MESIN);
  if (process.platform === 'win32') { const m = /MachineGuid\s+REG_SZ\s+(\S+)/.exec(reg(['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid', '/reg:64'])); if (m) return (raw = m[1]); }
  try { return (raw = fs.readFileSync('/etc/machine-id', 'utf8').trim()); } catch { /* lanjut */ }
  return (raw = os.hostname() + '|' + (os.cpus()[0]?.model || ''));
}
export const machineBytes = () => crypto.createHash('sha256').update('mesin|' + cfg.idLisensi + '|' + machineRaw()).digest().subarray(0, 10);
export function machineCode() { let v = BigInt('0x' + machineBytes().toString('hex')), s = ''; for (let i = 0; i < 16; i++) { s = B32[Number(v & 31n)] + s; v >>= 5n; } return s.match(/.{4}/g)!.join('-'); }

interface State { first: number; last: number; gen: number; code: string }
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
  else { const g = Math.max(...all.map((s) => s.gen)); const top = all.filter((s) => s.gen === g); st = { first: Math.min(...all.map((s) => s.first)), last: Math.max(...top.map((s) => s.last)), gen: g, code: top.find((s) => s.code)?.code || '' }; }
  save(); return st;
}
function save() { if (!st) return; saved = Date.now(); savedLast = st.last; const t = pack(st); for (const f of files()) { try { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, t); } catch { /* tempat lain masih ada */ } } if (process.platform === 'win32') reg(['add', RK, '/v', 'k', '/t', 'REG_SZ', '/d', t, '/f']); }
/** Waktu yang dipakai: tidak pernah mundur dari waktu terakhir yang tercatat. */
function eff() { const s = load(); const t = now(); if (t > s.last) { s.last = t; if (t - savedLast > 6e5 || Date.now() - saved > 120e3) save(); } return Math.max(t, s.last); }

interface Code { type: 'bulanan' | 'selamanya'; machine: Buffer; issued: number; exp: number; serial: number; asal: 'penjual' | 'penghitung' | 'lama' }
export function decode(code: string): Code {
  const t = code.replace(/\s+/g, ''); const aw = [cfg.awalanKode, ...cfg.lama.awalan].find((a) => t.toUpperCase().startsWith(a + '-')); if (!aw) throw new Error(`Kode harus diawali ${cfg.awalanKode}-. Salin seluruh kode dari penjual.`);
  let b: Buffer; try { b = unb58(t.slice(aw.length + 1)); } catch { throw new Error('Kode salah atau ada huruf yang kurang. Salin seluruh kode, dari awal sampai akhir.'); }
  if (b.length !== 88 || b[0] !== 1) throw new Error('Kode salah atau ada huruf yang kurang. Salin seluruh kode, dari awal sampai akhir.');
  const sah = (k: string) => crypto.verify(null, b.subarray(0, 24), crypto.createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(k, 'base64')]), format: 'der', type: 'spki' }), b.subarray(24));
  const asal = sah(cfg.kunciPublik) ? 'penjual' : b[1] === 2 && sah(cfg.penghitung.kunci) ? 'penghitung' : b[1] === 2 && cfg.kodeKhusus.some((k) => sah(k.kunci)) ? 'lama' : ''; if (!asal) throw new Error('Kode salah atau ada huruf yang kurang. Salin seluruh kode, dari awal sampai akhir.');
  return { type: b[1] === 2 ? 'selamanya' : 'bulanan', machine: b.subarray(2, 12), issued: b.readUInt32BE(12) * 60e3, exp: b.readUInt32BE(16) * 60e3, serial: b.readUInt32BE(20), asal };
}
export interface Status { mode: 'coba' | 'bulanan' | 'selamanya' | 'habis'; ok: boolean; exp: number; left: number; machine: string; was?: 'coba' | 'bulanan'; clock: boolean }
export function status(): Status {
  const s = load(), t = eff(), clock = s.last - now() > 36e5; const base = { machine: machineCode(), clock };
  if (s.code) { try { const c = decode(s.code); if (c.machine.equals(machineBytes())) { if (c.type === 'selamanya') return { ...base, mode: 'selamanya', ok: true, exp: 0, left: 0 }; if (c.exp > t) return { ...base, mode: 'bulanan', ok: true, exp: c.exp, left: c.exp - t }; return { ...base, mode: 'habis', was: 'bulanan', ok: false, exp: c.exp, left: 0 }; } } catch { /* kode rusak: jatuh ke masa coba */ } }
  const exp = s.first + cfg.hariCoba * DAY; return exp > t ? { ...base, mode: 'coba', ok: true, exp, left: exp - t } : { ...base, mode: 'habis', was: 'coba', ok: false, exp, left: 0 };
}
export function activate(code: string): Status {
  const c = decode(code); if (c.asal === 'lama') throw new Error('Kode salah atau ada huruf yang kurang. Salin seluruh kode, dari awal sampai akhir.'); if (!c.machine.equals(machineBytes())) throw new Error('Kode ini dibuat untuk komputer lain. Kirim kode mesin komputer ini ke penjual untuk mendapat kode yang cocok.');
  const s = load(); const cur = status(); const fresh = c.issued > s.gen; const t = fresh ? Math.max(now(), c.issued) : eff();
  if (c.type === 'bulanan') { if (c.exp <= t) throw new Error('Kode ini sudah habis masa berlakunya. Tempel kode terbaru dari penjual.'); if (cur.mode === 'selamanya') throw new Error('Komputer ini sudah aktif selamanya, jadi kode bulanan tidak diperlukan.'); if (cur.mode === 'bulanan' && c.exp < cur.exp) throw new Error('Kode ini lebih lama daripada kode yang sedang aktif. Tempel kode terbaru dari penjual.'); }
  // Kode baru dari penjual memulihkan catatan waktu bila jam komputer pernah salah maju.
  if (fresh) { s.last = t; s.gen = c.issued; } s.code = code.replace(/\s+/g, ''); save(); return status();
}
const SALAH = 'Kode salah.', ULANG = 'Mencoba lagi di komputer ini tidak mengurangi jatahnya.';
/** Bertanya ke penghitung apakah komputer ini masih mendapat tempat. Jawabannya hanya dipercaya kalau bertanda tangan kunci penghitung dan dibuat untuk komputer ini. */
async function minta(bukti: Buffer): Promise<string> {
  const { alamat, kunci } = cfg.penghitung; if (!/^https:\/\/|^http:\/\/127\.0\.0\.1:/.test(alamat)) throw new Error('Kode ini belum bisa dipakai di versi ini.');
  let j: any; try { const r = await net.fetch(alamat, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ bukti: bukti.toString('base64') }), cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(20000) }); j = await r.json(); } catch { throw new Error('Kode perlu diperiksa lewat internet, tetapi servernya tidak bisa dihubungi. Periksa internetmu, lalu coba lagi. ' + ULANG); }
  const key = crypto.createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(kunci, 'base64')]), format: 'der', type: 'spki' }), isi = Buffer.from(String(j?.kode || ''), 'base64'), ttd = Buffer.from(String(j?.ttd || ''), 'base64'), m = machineBytes();
  if (j?.hasil === 'habis' && ttd.length === 64 && crypto.verify(null, Buffer.concat([Buffer.from('habis|'), m]), key, ttd)) return '';
  if (j?.hasil === 'ok' && isi.length === 88 && isi[0] === 1 && isi[1] === 2 && isi.subarray(2, 12).equals(m) && crypto.verify(null, isi.subarray(0, 24), key, isi.subarray(24))) return `${cfg.awalanKode}-${b58(isi)}`;
  throw new Error('Server sedang bermasalah. Coba lagi beberapa saat lagi. ' + ULANG);
}
export type Hasil = Status & { habis?: boolean };
/** Kode pendek berlaku untuk sejumlah komputer. Kodenya diperiksa di sini dulu, jadi kode yang salah tidak pernah sampai ke penghitung. */
export async function khusus(teks: string): Promise<Hasil> {
  const k = cfg.kodeKhusus[0]; if (!k || !rapi(teks) || teks.length > 64) throw new Error(SALAH);
  const { kunci, publik } = await turunkan(teks, k.garam); if (publik !== k.kunci) throw new Error(SALAH); if (status().mode === 'selamanya') return status();
  const b = Buffer.alloc(24); b[0] = 1; b[1] = 2; machineBytes().copy(b, 2); const kode = await minta(Buffer.concat([b, crypto.sign(null, b, kunci)])); if (!kode) return { ...status(), habis: true };
  const s = load(); s.code = kode; save(); return status();
}
/** Komputer yang dibuka dengan kode pendek di versi 1.3.0 belum punya tempat. Saat ada internet, tempatnya dimintakan; selama belum ada jawaban, aplikasinya tetap aktif. */
export async function pindahkan(): Promise<Hasil | null> {
  const s = load(), lama = s.code; let b: Buffer; try { if (!lama || decode(lama).asal !== 'lama') return null; b = unb58(lama.slice(lama.indexOf('-') + 1)); } catch { return null; }
  const kode = await minta(b).catch(() => null); if (kode === null || s.code !== lama) return null; s.code = kode; save(); return kode ? status() : { ...status(), habis: true };
}
/** Kotak di jendela aktivasi menerima kode dari penjual dan juga kode pendek. */
export async function aktifkan(teks: string): Promise<Hasil> { try { return activate(teks); } catch (e) { if (rapi(teks).length > 20) throw e; return khusus(teks).catch((x) => { throw x.message === SALAH ? e : x; }); } }
export const flush = () => { if (st) { eff(); save(); } };
