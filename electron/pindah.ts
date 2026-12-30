import fs from 'node:fs'; import path from 'node:path';
/** Data dari versi dengan nama lama dipindah ke folder baru sekali saja. Hasilnya: pengganti alamat lama di berkas setelan dan proyek. */
export function pindah(lama: string[], baru: string): (t: string) => string {
  const isi = ['setelan.json', 'setelan-ui.json'];
  for (const l of lama) { if (path.resolve(l) === path.resolve(baru) || !isi.some((f) => fs.existsSync(path.join(l, f))) || isi.some((f) => fs.existsSync(path.join(baru, f)))) continue;
    fs.mkdirSync(baru, { recursive: true });
    for (const f of ['model', 'font', 'preset.json', 'otomatis.json', ...isi]) { const a = path.join(l, f), b = path.join(baru, f); if (!fs.existsSync(a) || fs.existsSync(b)) continue; try { fs.renameSync(a, b); } catch { try { fs.cpSync(a, b, { recursive: true }); } catch { /* yang lain tetap dipindah */ } } }
  }
  const ganti = lama.map((l) => [JSON.stringify(l + path.sep).slice(1, -1), JSON.stringify(baru + path.sep).slice(1, -1)]);
  return (t) => ganti.reduce((s, [a, b]) => (s.includes(a) ? s.split(a).join(b) : s), t);
}
