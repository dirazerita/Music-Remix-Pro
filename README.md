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
| `electron/` | Proses utama: berkas, analisis lagu, ffmpeg, pengenal lirik, masa coba dan kode aktivasi |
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

## Kode aktivasi

Aplikasi hanya menyimpan kunci publik. `idLisensi` ikut menentukan kode mesin dan tidak boleh diganti, karena semua kode yang sudah dibagikan akan berhenti berlaku. Bagian `lama` membuat data, proyek, dan kode dari versi 1.0.0 (nama lama: Iramaya) tetap terbaca. Kunci rahasia dan halaman pembuat kode disimpan di luar repo ini dan tidak boleh diunggah ke sini.

## Lisensi

Daftar komponen pihak ketiga ada di [`public/LISENSI-PIHAK-KETIGA.txt`](public/LISENSI-PIHAK-KETIGA.txt), catatan untuk penjualan ada di [`docs/CATATAN-LISENSI.md`](docs/CATATAN-LISENSI.md).
