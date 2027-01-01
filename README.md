# Vibetool Remix Pro

Aplikasi desktop Windows untuk membuat video musik, video lirik, Short, karaoke, dan MV dari satu lagu. Semua tampilannya berbahasa Indonesia dan semua prosesnya berjalan di komputer sendiri.

**Dibuat Oleh : Harindra Darmawan, Powered By Vibetool.id**

Nama, slogan, harga, dan kontak penjualan diganti di satu berkas: [`app.config.json`](app.config.json).

## Mendapatkan installer

Versi yang sudah lulus uji ada di halaman **Releases**. Untuk menerbitkan versi baru: tulis catatannya di `docs/rilis/`, lalu jalankan **Terbitkan rilis** di tab Actions dengan nomor jalannya **Installer Windows** yang lulus uji.

Setiap perubahan di cabang `main` dibangun otomatis oleh GitHub Actions di Windows. Buka tab **Actions**, pilih **Installer Windows**, lalu unduh `installer-windows`. Isinya:

- `Vibetool-Remix-Pro-Setup-<versi>.exe`: pemasang biasa, dengan ikon di desktop dan berkas `.vremix` yang bisa dibuka lewat klik dua kali.
- `Vibetool-Remix-Pro-Portable-<versi>.exe`: langsung jalan tanpa dipasang.

Installer belum ditandatangani secara digital, jadi Windows menampilkan layar biru "Windows protected your PC" saat pertama dibuka. Klik **More info**, lalu **Run anyway**.

## Menjalankan dari kode

Butuh Node.js 24.

```
npm ci
npm run biner:win
npm start
```

Perintah lain: `npm run periksa` (pemeriksaan tipe), `npm run uji` (uji hitungan), `npm run paket:win` (membuat installer ke folder `rilis`).

## Susunan kode

| Folder | Isi |
| --- | --- |
| `electron/` | Proses utama: berkas, analisis lagu, ffmpeg, pengenal lirik, masa coba dan lisensi |
| `src/engine/` | Penggambar video: 24 tema Remix, 60 templat, lirik, karaoke, peralihan |
| `src/render/` | Mesin ekspor di jendela tersembunyi |
| `src/ui/` | Layar aplikasi |
| `scripts/` | Pengambil ffmpeg dan whisper.cpp, pembuat installer, dan uji |
| `docs/` | Daftar fitur dan lisensi |

Pratinjau dan ekspor memakai penggambar yang sama, jadi hasil video sama dengan yang terlihat.

## Panduan di dalam aplikasi

Isi menu **Panduan** ada di `src/ui/panduan/isi.ts`, gambarnya di `public/panduan/`. Setelah tampilan aplikasi berubah, ambil ulang gambarnya dari aplikasi yang sedang jalan:

```
node scripts/gambar-panduan.mjs <folder-contoh> [awal pertama layar desain bentuk mv hasil]
```

Skrip itu mencari tiap tombol lewat tulisannya, jadi ia gagal kalau tombol yang disebut panduan sudah berganti nama. `npm run uji` juga memeriksa hal yang sama. Gambar pemasang diambil di Windows lewat **Gambar pemasang** di tab Actions.

## Kunci lisensi

Aktivasi mengikuti [API lisensi VibeTool.id](https://vibetool.id/docs/lisensi). Pengaturannya ada di bagian `vibetool` di `app.config.json`:

- `produk`: slug produk di VibeTool.id, yaitu bagian akhir alamat `https://vibetool.id/p/...`. Hanya kunci produk ini yang diterima. Nilainya sama dengan isian **Slug Produk** di halaman edit produk. Kalau slug kosong, kunci produk lain ikut diterima dan workflow **Terbitkan rilis** menolak.
- `hariLuring`: berapa hari aplikasi boleh dipakai tanpa internet sejak pemeriksaan terakhir.

Sidik komputer (SHA-256 dari MachineGuid) tidak boleh diganti caranya, karena setiap komputer akan terhitung sebagai perangkat baru. `idLisensi` menentukan letak catatan masa coba dan juga tidak boleh diganti. Jangan menulis kunci lisensi asli di repo ini, termasuk di uji.

## Lisensi

Daftar komponen pihak ketiga ada di [`public/LISENSI-PIHAK-KETIGA.txt`](public/LISENSI-PIHAK-KETIGA.txt), catatan untuk penjualan ada di [`docs/CATATAN-LISENSI.md`](docs/CATATAN-LISENSI.md).
