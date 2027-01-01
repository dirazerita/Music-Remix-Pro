import { app, BrowserWindow, dialog } from 'electron'; import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import cfg from '../app.config.json';
// Aplikasi hanya berjalan satu salinan. Salinan kedua memunculkan jendela yang sudah ada lalu menutup diri. Kalau jendelanya tidak menjawab, pengguna diberi tahu, jadi aplikasi tidak pernah menutup diri tanpa kabar.
const BERKAS = () => path.join(app.getPath('userData'), 'jawaban-buka'), tidur = (n: number) => new Promise((r) => setTimeout(r, n)); let terakhir = '';
/** Dipanggil salinan pertama setelah jendelanya dimunculkan. Hasilnya true kalau permintaan yang sama sudah pernah dijawab. */
export function jawab(data: unknown): boolean { const id = String((data as any)?.id || ''); if (!id) return false; const ulang = id === terakhir; terakhir = id; try { fs.writeFileSync(BERKAS(), id); } catch { /* salinan kedua akan bertanya ke pengguna */ } return ulang; }
/** Mengakhiri semua salinan lain beserta prosesnya. Hasilnya dicatat, karena saat ini belum ada jendela untuk menampilkannya. */
function tutupPaksa() {
  if (process.platform !== 'win32') return; const sendiri = new Set([process.pid, ...app.getAppMetrics().map((m) => m.pid)]);
  const r = spawnSync(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe'), ['/f', '/t', '/im', path.basename(process.execPath), ...[...sendiri].flatMap((p) => ['/fi', 'PID ne ' + p])], { windowsHide: true, encoding: 'utf8', timeout: 15000, cwd: app.getPath('userData') });
  try { fs.writeFileSync(path.join(app.getPath('userData'), 'tutup-paksa.txt'), `${new Date().toISOString()} ${r.status} ${r.error || ''}\n${r.stdout}\n${r.stderr}`); } catch { /* catatan saja */ }
}
/** Induk tak terlihat yang selalu di atas, supaya kotak pesannya tidak tertutup jendela yang macet. Ditutup setelah jendela utama dibuat. */
function dasar() { const w = new BrowserWindow({ width: 10, height: 10, show: false, frame: false, skipTaskbar: false, alwaysOnTop: true, title: cfg.nama }); w.center(); app.once('browser-window-created', () => setTimeout(() => { if (!w.isDestroyed()) w.destroy(); }, 1000)); return w; }
/** true kalau salinan ini boleh jalan. */
export async function tunggal(): Promise<boolean> {
  fs.mkdirSync(app.getPath('userData'), { recursive: true }); const id = crypto.randomUUID(), minta = () => app.requestSingleInstanceLock({ id }), dijawab = () => { try { return fs.readFileSync(BERKAS(), 'utf8') === id; } catch { return false; } };
  let mulai = Date.now(); if (minta()) return true;
  // Salinan lama bisa saja sedang menutup diri, jadi izinnya diminta beberapa kali. Kalau jendelanya macet, satu permintaan saja memakan belasan detik, jadi yang dihitung waktunya.
  const coba = async () => { for (let i = 1; Date.now() - mulai < 6000; i++) { await tidur(200); if (dijawab()) return false; if (i % 7 === 0 && minta()) return true; } return dijawab() ? false : null; };
  let induk: BrowserWindow | undefined;
  for (;;) {
    const r = await coba(); if (r !== null) return r; await app.whenReady(); induk ||= dasar();
    const { response } = await dialog.showMessageBox(induk, { type: 'info', title: cfg.nama, buttons: ['Kembali', 'Tutup paksa lalu buka lagi'], defaultId: 0, cancelId: 0, noLink: true, message: `${cfg.nama} sudah terbuka`, detail: 'Cari jendelanya di bilah tugas Windows.\n\nKalau jendelanya tidak ada atau tidak bisa diklik, aplikasinya tersangkut. Pilih Tutup paksa lalu buka lagi. Perubahan proyek yang belum disimpan di jendela itu bisa hilang.' });
    if (response !== 1) return false; tutupPaksa(); await tidur(800); mulai = Date.now(); if (minta()) return true;
  }
}
