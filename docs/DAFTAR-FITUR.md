# Daftar fitur dan keadaannya

Dicocokkan dengan 14 bagian dokumen panduan. **Diuji** berarti sudah dijalankan di aplikasi sungguhan dan hasilnya diperiksa. Pengujian layar dan ekspor utama dilakukan di Linux tanpa kartu grafis; pengujian di Windows dijalankan otomatis oleh GitHub Actions (lihat bagian terakhir).

## 1–2. Pemasangan dan pembukaan pertama
| Fitur | Keadaan |
| --- | --- |
| Setup dan Portable untuk Windows 10 dan 11 64-bit | Dibuat oleh GitHub Actions |
| Brand di pita bawah semua layar kerja, layar pembuka, dan jendela Tentang | Diuji dari 980×600 sampai 1920×1000 |
| Naik versi dari 1.0.0 (nama lama): setelan, proyek, dan masa coba ikut | Diuji |
| Syarat pemakaian, pilihan "hanya saya", pilihan folder | Ada di Setup |
| Nama kanal, baris kecil, logo PNG, logo huruf otomatis | Diuji |

## 3. Masa coba dan lisensi VibeTool.id
| Fitur | Keadaan |
| --- | --- |
| Masa coba 7 hari penuh tanpa tanda air | Diuji |
| Kunci sah, palsu, produk lain (slug vibetool-remix-pro), kedaluwarsa, dicabut, dan perangkat penuh | Diuji dengan server tiruan |
| Diperiksa sekali tiap dibuka, tanpa internet sampai 7 hari | Diuji dengan server tiruan |
| Server lambat, galat 429 dan 5xx, atau jawaban aneh tidak dianggap penolakan | Diuji dengan server tiruan |
| Kunci yang ditolak tetap disimpan dan aktif lagi setelah diperpanjang atau direset | Diuji dengan server tiruan |
| Sesudah habis: proyek tetap bisa dibuka, ekspor meminta lisensi | Diuji |
| Pasang ulang dan jam mundur tidak menambah hari | Diuji di Linux; penyimpanan di registry diperiksa oleh uji Windows |
| Kunci sungguhan ke server VibeTool.id | Berhasil di satu PC Windows |

## 4–5. Layar utama dan desain
| Fitur | Keadaan |
| --- | --- |
| Tujuh tab, pratinjau, rasio 16:9, 1:1, 9:16, urungkan dan ulangi | Diuji |
| Jendela sempit: tombol tinggal ikon, sampai 980×600 | Diuji |
| Nama berkas "Penyanyi - Judul" dipisah otomatis | Diuji |
| Cocokkan lirik otomatis dengan atau tanpa vokal terpisah | Diuji dengan ucapan bahasa Indonesia buatan komputer; belum dengan nyanyian asli |
| Impor SRT dan LRC | Diuji |
| Unduh, lanjutkan, dan periksa pengenal lirik | Diuji |
| Strip lirik: geser, tepi, kata, Shift, tepi oranye, dengar pelan, panah, Delete | Diuji |
| Foto sampul gambar atau video, logo, empat sudut logo | Diuji |
| 10 latar, 5 suasana, efek foto, sentuhan akhir, pembuka dan penutup | Diuji |
| 46 keluarga font bawaan, pasang font sendiri, peringatan huruf yang tidak ada | Diuji |
| Desain teks mendalam: seret, ukuran, putar, warna, garis tepi | Diuji |
| 24 tema Remix, 9 gelombang, 10 bingkai, 4 warna bebas | Diuji |
| 60 templat Pop ballad, Rock, R&B di tiga rasio | Diuji, semua 180 gambar dilihat |
| Tiap templat mengingat ubahannya, geser foto, kembalikan ke awal | Diuji |

## 6. Ekspor
| Fitur | Keadaan |
| --- | --- |
| HD, Full HD, 30 dan 60 fps, tiga kualitas, AAC, FLAC, WAV | Diuji |
| 2K dan 4K | Diuji pada potongan pendek |
| Ekspor semua: video, Short, karaoke, thumbnail, teks posting | Diuji |
| Pengode kartu grafis Intel, NVIDIA, AMD | Ditulis, **belum diuji**: tidak ada kartu grafis di tempat uji. Kalau gagal, aplikasi pindah sendiri ke pengode perangkat lunak |

## 7–8. Short dan karaoke
| Fitur | Keadaan |
| --- | --- |
| 15, 30, 45, 60 detik, cari refrain, geser bagian, dengar bagian | Diuji |
| Kalimat pembuka 2 detik, empat gaya lirik Short | Diuji |
| Delapan gerak huruf dengan contoh hidup, hitung mundur | Diuji |
| Ketuk irama, tahan untuk kata panjang, ulangi baris, salin irama | Diuji |
| Musik pengiring, duet tiga warna, rapikan letak | Diuji |

## 9. Perakit MV
| Fitur | Keadaan |
| --- | --- |
| Delapan kanal, magnet V1, menempel, tanda, bagian berulang | Diuji |
| Pindah, tarik tepi, belah, buang kiri dan kanan, hapus | Diuji |
| Geser beruntun, potong, dan geser isi (tombol R, C, Y) | Diuji |
| Sepuluh peralihan, teks, gambar di atas video, putar dan perbesar | Diuji |
| Garis volume bertitik, bisu, solo, kunci, dB per kanal | Diuji |
| Susun otomatis mengikuti ketukan | Diuji |

## 10–14. Antrean, posting, proyek
| Fitur | Keadaan |
| --- | --- |
| Antrean dengan pasangan nama berkas, lanjut walau satu lagu gagal | Diuji |
| Paket posting dua bahasa, gambar terbaik, thumbnail 1280×720 | Diuji |
| Simpan, buka, tautkan ulang berkas yang pindah, pulihkan setelah mati mendadak | Diuji |
| Preset desain | Diuji |
| Pilihan Halus, Seimbang, Tajam, nama dan peringatan kartu grafis | Diuji; peringatan muncul benar di Windows tanpa kartu grafis |
| Pintasan papan ketik dan layar penuh | Diuji |
| Menu Panduan: 22 bab dengan 55 gambar, pencarian, gambar bisa diperbesar, tombol yang langsung membuka bagian yang dibahas, jendela terpisah | Diuji di jendela besar dan 980×600 |

## Belum pernah dicoba
- Laptop sungguhan dengan Intel UHD 620 dan RAM 8 GB: kecepatan pratinjau dan ekspor belum terukur.
- Pengenalan lirik pada nyanyian asli dengan musik penuh.
