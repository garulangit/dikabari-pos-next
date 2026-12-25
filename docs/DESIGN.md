# Tampilan DIKABARI POS

## Arah visual

Acuan visual berasal dari Blade, CSS, dan aset di repo lama. Rincian sumber
dan target React ada di [pemetaan port](UI-PORT-MAPPING.md). Font Plus
Jakarta Sans variabel dimuat dari berkas WOFF2 lokal. Angka rupiah
menggunakan lebar tabular. Ikon Lucide dirender sebagai SVG inline.
Lisensi font dan ikon berada di apps/web/public.

## Pilihan perangkat

- Panel kiri menjadi bawaan. Pada layar di bawah 1024 piksel, bilah ikon
  selebar 56 piksel tetap di kiri. Tombol menu membuka nama usaha, peran
  dan label lengkap. Di desktop, halaman kasir memakai panel yang bisa
  dibuka dari header untuk memberi ruang bagi pesanan.
- Tab tengah menempatkan menu berukuran seragam di atas. Pada layar sempit
  menu dan kategori bisa digeser horizontal tanpa melebarkan halaman.
- Pengaturan → Tampilan menyimpan tata letak di localStorage.posLayout (side atau tabs).
  Tombol kanan atas menyimpan mode di localStorage.theme (light atau dark).
  Tanpa pilihan eksplisit, termasuk nilai lama system, mode mengikuti perangkat.
  Kedua pilihan berlaku untuk semua akun pada peramban dan origin yang sama.

## Token dan interaksi

Sumber token ada di apps/web/src/style.css. Atribut data-layout menentukan
radius dan jarak. Atribut data-theme mengatur color-scheme untuk light-dark().
Kedua tata letak memakai permukaan terang netral dan aksen #006f52 atau
kanvas #030303, panel #0d0f0e, garis #244435 dan aksen #68e6ab dalam gelap.
Gunakan --stroke untuk kartu, --active untuk penanda menu, --control untuk
isian, dan --shadow untuk elevasi. Struk cetak tetap hitam di atas putih.

Target sentuh utama 44–48 px. Fokus memakai garis 3 px. Transisi 140 ms hanya
aktif bila pengguna mengizinkan gerak. Tombol bayar tetap mengikuti validasi
yang sudah ada. Kasir tanpa akses Katalog diarahkan ke pemilik ketika kosong.

## Pemeriksaan tampilan

Periksa alur dengan tangan dan keyboard, termasuk tampilan tanpa produk,
pemulihan preferensi setelah muat ulang, gulir kategori, serta posisi pintasan
Pesanan di kanan bilah ikon. Bandingkan Dashboard, Kasir, Pengaturan dan
Platform pada 390 × 844, 980 × 900 dan 1440 × 900 untuk keempat kombinasi. Ulangi pemeriksaan
label kontrol, kontras, fokus dan luapan horizontal setelah perubahan token.
