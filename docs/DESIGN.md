# Tampilan DIKABARI POS

## Arah visual

Untuk kasir yang berulang kali mencari item, memeriksa jumlah, dan menerima uang,
prioritasnya adalah posisi kontrol yang stabil dan nilai rupiah yang mudah dibaca.
Pencarian sistem desain ui-ux-pro-max untuk ritel menyarankan minimalisme Swiss,
grid, hijau dan pasangan Rubik / Nunito Sans. Gunakan Rubik untuk judul dan
Nunito Sans untuk isi bila tersedia di perangkat. Fallback system-ui menghindari
unduhan font saat buka toko. Angka tabular menjaga posisi digit tetap sejajar.

Ikon garis SVG inline memakai bidang 24 × 24 dan mengikuti warna teks.
Ikon navigasi selalu disertai label. Warna lembut membantu pencarian visual,
sedangkan garis, posisi, teks, dan tanda centang menyampaikan pilihan aktif.

## Pilihan perangkat

- Panel kiri menjadi bawaan. Pada lebar sampai 1049 px menu pindah ke bawah
  agar ruang kerja dan keranjang tetap muat.
- Tab tengah menempatkan menu berukuran seragam di atas. Pada layar sempit
  menu dan kategori bisa digeser horizontal tanpa melebarkan halaman.
- Akun menyimpan tata letak di localStorage.posLayout (side atau tabs).
  Tombol kanan atas menyimpan mode di localStorage.theme (light atau dark).
  Tanpa pilihan eksplisit, termasuk nilai lama system, mode mengikuti perangkat.
  Kedua pilihan berlaku untuk semua akun pada peramban dan origin yang sama.

## Token dan interaksi

Sumber token ada di apps/web/src/style.css. Atribut data-layout menentukan
radius dan jarak. Atribut data-theme mengatur color-scheme untuk light-dark().
Kedua tata letak memakai permukaan terang netral dan aksen #00694d atau
kanvas #030303, panel #0d0f0e, garis #244435 dan aksen #68e6ab dalam gelap.
Gunakan --stroke untuk kartu, --active untuk penanda menu, --control untuk
isian, dan --shadow untuk elevasi. Struk cetak tetap hitam di atas putih.

Kontrol utama minimal 48 px. Fokus memakai garis 3 px. Transisi 140 ms hanya
aktif bila pengguna mengizinkan gerak. Tombol bayar tetap mengikuti validasi
yang sudah ada. Kasir tanpa akses Katalog diarahkan ke pemilik ketika kosong.

## Pemeriksaan Operate

Periksa alur dengan tangan dan keyboard, termasuk tampilan tanpa produk,
pemulihan preferensi setelah muat ulang, gulir kategori, serta posisi pintasan
Pesanan di atas navigasi bawah. Bandingkan Kasir, Akun dan Platform pada
390 × 844 dan 1440 × 1000 untuk keempat kombinasi. Ulangi pemeriksaan
label kontrol, kontras, fokus dan luapan horizontal setelah perubahan token.
