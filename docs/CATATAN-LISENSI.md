# Catatan lisensi untuk aplikasi yang dijual

| Komponen | Lisensi | Boleh dijual? | Yang harus dijaga |
| --- | --- | --- | --- |
| Electron, React, immer | MIT | Ya | Teks lisensi ikut dibagikan (sudah) |
| Chromium | BSD dan lainnya | Ya | `LICENSES.chromium.html` tetap ada di folder aplikasi (sudah) |
| FFmpeg 8.1, versi LGPL | LGPL 3 | Ya | Tetap berupa DLL terpisah yang bisa diganti, teks lisensi dan tautan kode sumbernya ikut (sudah). Jangan ganti dengan versi GPL, karena versi itu berisi x264 dan bisa mewajibkan kode aplikasi dibuka |
| whisper.cpp dan model Whisper | MIT | Ya | Teks lisensi ikut (sudah). Model diunduh pembeli sendiri dari Hugging Face |
| 46 keluarga font | SIL OFL atau Apache 2.0 | Ya, juga di dalam video | Font tidak boleh dijual terpisah |
| Pustaka Visual C++ | Syarat Microsoft Visual Studio | Ya | Hanya empat DLL yang memang boleh dibagikan ulang |

Dua hal yang tidak diselesaikan oleh lisensi di atas:

- **Paten H.264 dan AAC.** Format video dan suara ini dikelola oleh kelompok paten. Program lisensinya punya aturan sendiri untuk aplikasi berbayar, umumnya baru berbiaya pada jumlah besar. Kalau penjualannya sudah besar, tanyakan ke ahli hukum.
- **Isi yang dimasukkan pengguna.** Lagu, lirik, foto, dan klip tetap menjadi tanggung jawab pengguna. Ini sudah tertulis di syarat pemakaian installer (`build/syarat.txt`), yang sebaiknya kamu baca dan sesuaikan.
