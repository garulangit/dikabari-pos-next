# Panduan pengguna DIKABARI POS

Dari pendaftaran usaha hingga mencocokkan uang di laci.

**Pemilik usaha · Kasir · Superadmin**

POS Dikabari v.1.0.0 · 26 Desember 2026

Panduan ini memakai tangkapan layar aplikasi yang dijalankan secara lokal dengan data latihan. Kedai Contoh, nama orang, nomor telepon, transaksi dan pembayaran di sini bersifat fiktif. Tidak ada uang yang berpindah.

## Daftar isi

**Mulai di sini**

- [Masuk sesuai peran](#masuk-sesuai-peran)

**Pemilik usaha**

- [Daftar usaha dan tunggu persetujuan](#daftar-usaha-dan-tunggu-persetujuan)
- [Atur profil, struk dan QRIS](#atur-profil-struk-dan-qris)
- [Tambah produk dan foto](#tambah-produk-dan-foto)
- [Atur varian dan tambahan](#atur-varian-dan-tambahan)
- [Cari dan ubah produk](#cari-dan-ubah-produk)
- [Catat barang masuk dan koreksi stok](#catat-barang-masuk-dan-koreksi-stok)
- [Buat akun kasir](#buat-akun-kasir)
- [Ubah hak akses kasir](#ubah-hak-akses-kasir)
- [Cek langganan dan masa aktif](#cek-langganan-dan-masa-aktif)
- [Aktifkan modul Servis](#aktifkan-modul-servis)
- [Terima barang servis](#terima-barang-servis)
- [Baca Dashboard](#baca-dashboard)
- [Periksa Laporan dan unduh CSV](#periksa-laporan-dan-unduh-csv)

**Kasir**

- [Buka sif dan mulai berjualan](#buka-sif-dan-mulai-berjualan)
- [Ganti tampilan dan cari menu](#ganti-tampilan-dan-cari-menu)
- [Buka pesanan di ponsel](#buka-pesanan-di-ponsel)
- [Pilih ukuran dan topping](#pilih-ukuran-dan-topping)
- [Pilih Bungkus, diskon dan Hold](#pilih-bungkus-diskon-dan-hold)
- [Terima tunai dan serahkan struk](#terima-tunai-dan-serahkan-struk)
- [Catat pembayaran QRIS manual](#catat-pembayaran-qris-manual)
- [Tangani pembayaran yang belum pasti](#tangani-pembayaran-yang-belum-pasti)
- [Cari transaksi dan buka struk](#cari-transaksi-dan-buka-struk)
- [Lakukan refund atau void](#lakukan-refund-atau-void)
- [Cocokkan hasil koreksi](#cocokkan-hasil-koreksi)
- [Periksa dan tutup sif](#periksa-dan-tutup-sif)
- [Serahkan laci dan keluar](#serahkan-laci-dan-keluar)

**Superadmin**

- [Setujui pendaftaran usaha](#setujui-pendaftaran-usaha)
- [Catat perpanjangan langganan](#catat-perpanjangan-langganan)
- [Tangguhkan atau pulihkan akses](#tangguhkan-atau-pulihkan-akses)

**Tanya jawab dan pemecahan masalah**

- [Lupa kata sandi atau keluar sendiri](#lupa-kata-sandi-atau-keluar-sendiri)
- [Stok minus atau selisih sif](#stok-minus-atau-selisih-sif)

## Mulai di sini

### Masuk sesuai peran

Buka [pos.dikabari.my.id](https://pos.dikabari.my.id) dengan koneksi internet. Jika memakai perangkat bersama, pastikan pengguna sebelumnya sudah keluar.

![Halaman awal dengan pilihan Masuk dan Daftar usaha di kanan atas.](gambar/50-beranda.png)

1. **Pemilik baru** memilih **Daftar usaha**. Ikuti bagian berikutnya dan tunggu persetujuan.
2. **Kasir** meminta akun kepada pemilik. Setiap kasir sebaiknya memakai akun sendiri agar transaksi dan uang sif dapat ditelusuri.
3. **Pengguna yang sudah terdaftar** memilih **Masuk**. Isi **Username atau email** dan **Kata sandi**, lalu tekan **Masuk**. Superadmin memakai akun pengelola untuk membuka **Platform**.

![Formulir masuk. Gunakan identitas akun Anda sendiri.](gambar/02-masuk.png)

> **Membaca panduan ini** — Tekan nama menu yang dicetak tebal. Tanda → berarti lanjut ke pilihan berikutnya. Di ponsel, sebagian menu hanya menampilkan ikon. Gunakan kotak pencarian di atas untuk menemukan menu yang Anda perlukan.

## Pemilik usaha

### Daftar usaha dan tunggu persetujuan

Satu pendaftaran membuat permohonan untuk usaha dan akun pemiliknya. Akun kasir dibuat sesudah usaha disetujui.

1. Pilih **Daftar usaha**. Isi **Nama usaha**, **Nama pemilik** dan **WhatsApp**. Masukkan nomor dengan angka saja, sepanjang 9–15 digit.
2. Buat **Username** sepanjang 4–40 karakter. Gunakan huruf, angka atau garis bawah.
3. Buat kata sandi minimal 10 karakter dengan huruf dan angka. Isi lagi pada **Ulangi kata sandi**. Simpan sendiri informasi masuk Anda.
4. Baca ketentuan layanan dan kebijakan privasi. Tekan **Kirim pendaftaran** satu kali.
5. Tunggu persetujuan superadmin. Setelah disetujui, kembali ke **Masuk** dengan akun pemilik.

![Pendaftaran pemilik Kedai Contoh. Kolom kata sandi sengaja dibiarkan kosong.](gambar/01-daftar.png)

![Pesan setelah permohonan diterima.](gambar/51-pendaftaran.png)

> **Belum bisa masuk?** Tanyakan status permohonan kepada pengelola DIKABARI. Hindari mengirim pendaftaran kedua untuk usaha yang sama.

### Atur profil, struk dan QRIS

Buka **Pengaturan → Usaha**. Siapkan alamat dan nomor telepon yang boleh dilihat pelanggan.

1. Di **Profil usaha**, periksa **Nama usaha**, **Alamat** dan **Telepon**. Unggah **Logo** bila ada.
2. Di **Cetak struk**, isi **Pesan struk** dan pilih **Lebar kertas** 58 atau 80 sesuai ukuran dalam milimeter.
3. Isi **Diskon maksimum kasir (%)**. Contoh 10 membatasi potongan kasir sampai 10% dari subtotal. Di **Persediaan**, centang **Cegah stok negatif** untuk membatasi penjualan saat stok kurang.

![Pilihan kertas struk 58 mm, batas diskon 10% dan pencegahan stok negatif.](gambar/03-profil-struk.png)

4. Jika memakai gambar, di **QRIS statis** pilih gambar QRIS milik usaha. Gunakan PNG/JPG berukuran 192–2048 piksel, maksimal 2 MB. Periksa nama penerima. Isi **Kata sandi untuk mengubah QRIS** saat mengganti gambar.
5. Tekan **Simpan**. Buka kembali pengaturan untuk memeriksa hasilnya.

![Tempat memilih gambar QRIS. Contoh ini memakai QRIS fisik toko.](gambar/04-qris-statis.png)

> **QRIS manual** — Gambar membantu pelanggan membayar. Kasir tetap harus memeriksa dana masuk di aplikasi QRIS toko. Unggah QRIS asli dan pembayaran bank tidak diuji dalam simulasi ini.

### Tambah produk dan foto

Pilih **Produk → Tambah produk atau jasa**. Bila modul Servis aktif, nama menu menjadi **Produk & Jasa**.

1. Isi **Nama item**, misalnya Kopi Susu. Pilih **Jenis** sesuai barang yang dijual. Pilihannya **Barang**, **Suku cadang** dan **Jasa**.
2. Isi **Kategori**, misalnya Minuman. Gunakan ejaan yang sama untuk semua produk sekelompok agar muncul bersama di kasir. Tambahkan **Deskripsi** bila perlu.
3. Ketik **Harga jual** 15000 dan **Modal** 6000. Gunakan angka rupiah tanpa titik. **SKU** adalah kode barang internal, misalnya KS01. **Kode batang** boleh kosong.
4. Untuk barang yang dihitung, isi **Stok awal** 12 dan **Batas menipis** 4. Centang **Aktif**, **Tersedia** dan **Lacak stok**. Untuk jasa, matikan **Lacak stok** dan biarkan stok awal 0.
5. Di **Foto item**, pilih foto maksimal 2 MB. Lanjutkan ke pilihan ukuran dan tambahan bila diperlukan. Jika sudah lengkap, tekan **Simpan**.

![Informasi katalog Kopi Susu. Harga jual dan modal diisi per unit.](gambar/05-informasi-katalog.png)

> **Periksa modal** — Nilai ini dipakai untuk menghitung laba kotor. Jika modal diisi 0 padahal ada biaya barang, laba kotor di laporan akan terlalu tinggi.

### Atur varian dan tambahan

Pakai varian untuk pilihan seperti ukuran gelas. Pakai tambahan untuk pelengkap yang bisa dilewati pelanggan.

1. Di **Varian · pilih satu**, tekan **+ Pilihan**. Isi **Nama** Reguler dengan **Harga ekstra** 0. Tambah pilihan Besar dengan harga ekstra 3000.
2. Taruh pilihan yang paling sering dijual di urutan pertama saat mengisi. Ketika kasir mengetuk Kopi Susu, aplikasi langsung memasukkan varian pertama.

![Harga ekstra Besar sebesar Rp3.000 ditambahkan ke harga dasar.](gambar/06-varian.png)

3. Tekan **+ Grup tambahan**. Isi **Nama grup** dengan Topping. Centang **Boleh pilih beberapa** bila pelanggan boleh mengambil lebih dari satu pilihan dalam grup itu.
4. Tekan **+ Pilihan** di grup. Isi Jeli dan 2000, lalu tekan **Simpan**. Periksa hasilnya lewat **Kombinasi** di panel pesanan.

![Topping Jeli dengan tambahan Rp2.000.](gambar/07-tambahan.png)

> **Cek harga** — Reguler Rp15.000. Besar Rp15.000 + Rp3.000 = Rp18.000. Besar dengan Jeli menjadi Rp20.000 sebelum diskon.

### Cari dan ubah produk

Buka **Produk** atau **Produk & Jasa**. Contoh di bawah memakai tampilan **Baris**.

1. Ketik nama, kategori, SKU atau kode batang. Persempit hasil dengan pilihan jenis, kategori atau **Stok menipis**.
2. Tekan **Edit** di item yang benar. Ubah data, misalnya harga atau foto. Untuk menghapus foto lama, pilih **Lepas foto**. Tekan **Simpan**.
3. Bila barang hanya habis sementara, matikan **Tersedia**. Saat barang kembali dijual, aktifkan lagi.
4. Untuk menarik item dari katalog, pilih **Arsipkan**. Untuk mengembalikannya, buka filter **Arsip** dan pilih **Pulihkan**.

![Daftar produk setelah penambahan stok. Periksa nama dan kode sebelum mengedit.](gambar/16-produk.png)

> **Barang belum muncul di kasir?** Periksa status **Aktif**, **Tersedia**, filter kategori dan isi kolom pencarian. Gunakan **Stok** untuk mengubah jumlah barang yang sudah terdaftar.

### Catat barang masuk dan koreksi stok

Buka **Stok**, cari Kopi Susu, lalu tekan **Kelola stok**. Periksa saldo dan angka **Dipesan** sebelum menyimpan perubahan.

1. Saat kiriman datang, pilih **Barang masuk**. Ketik jumlah yang datang pada **Jumlah**, misalnya 5. Isi **Catatan** dengan alasan seperti “Kiriman pagi”. Tekan **Simpan perubahan**. Saldo 12 bertambah menjadi 17.

![Barang masuk memakai jumlah tambahan, yaitu 5 unit.](gambar/08-stok-masuk.png)

2. Jika hasil hitung fisik hanya 16, buka lagi **Kelola stok**. Pilih **Koreksi ke saldo baru**, masukkan 16, lalu tulis alasannya di **Catatan**. Tekan **Simpan perubahan**.
3. Buka lagi produk dan lihat **Riwayat stok**. Perubahan terakhir tercatat −1 dan saldo menjadi 16.

![Riwayat memperlihatkan saldo awal 12, kiriman 5 dan koreksi satu unit.](gambar/09-stok-riwayat.png)

> **Saldo berubah. Muat ulang.** Buka lagi data terbaru dan hitung ulang selisihnya. Jika muncul **Saldo sama atau stok dipesan.**, periksa apakah saldo tujuan sama atau lebih kecil dari jumlah yang sudah dipesan.

### Buat akun kasir

Buka **Pengaturan → Kasir → Tambah kasir**. Pakai nama yang memudahkan pemilik mengenali petugas di laporan.

1. Isi **Nama lengkap** dan **Username atau email**.
2. Buat kata sandi minimal 10 karakter dengan huruf dan angka. Ketik kembali di **Ulangi kata sandi**.
3. Periksa **Hak akses (selain Kasir, Riwayat, Sif, Akun)**. Hanya **Diskon kasir** yang tercentang saat formulir baru dibuka. Pada contoh ini pemilik juga mencentang **Refund / void**.
4. Isi **Kata sandi pemilik** sendiri, lalu tekan **Simpan**. Pastikan nama kasir muncul di **Daftar kasir**.
5. Minta kasir masuk dengan akunnya sendiri. Cek menu yang tersedia sebelum mulai berjualan.

![Contoh akun Bima Demo dengan izin diskon dan koreksi transaksi.](gambar/10-hak-akses.png)

![Bima Demo sudah tercantum di Daftar kasir.](gambar/11-daftar-kasir.png)

> **Jaga akses pemilik** — Jangan berikan kata sandi pemilik kepada kasir. Berikan izin sesuai tugas setiap orang.

### Ubah hak akses kasir

Dalam **Pengaturan → Kasir**, temukan nama petugas di **Daftar kasir**. Tekan **Ubah kasir** dan tinjau setiap centang.

- **Dashboard** membuka ringkasan penjualan usaha.
- **Katalog** memberi akses untuk mengelola produk dan jasa.
- **Stok** memberi akses untuk mencatat perubahan persediaan.
- **Laporan** membuka rincian penjualan dan unduhan CSV.
- **Servis** menampilkan menu servis jika modul usaha aktif.
- **Diskon kasir** menampilkan kolom diskon. Batas persen mengikuti pengaturan usaha.
- **Refund / void** mengizinkan koreksi penuh transaksi. Berikan hanya kepada petugas yang berwenang mengembalikan uang.

![Formulir Ubah kasir. Kosongkan kata sandi baru untuk mempertahankan yang lama.](gambar/47-ubah-kasir.png)

Isi **Kata sandi pemilik** dan tekan **Simpan**. Minta kasir masuk kembali agar hak terbaru berlaku. Menu dasar di layar bernama **Kasir**, **Transaksi**, **Sif kasir** dan **Pengaturan**.

> **Petugas berhenti bekerja?** Pilih **Nonaktifkan** pada baris yang benar. Gunakan **Aktifkan** hanya saat aksesnya memang boleh dibuka lagi.

### Cek langganan dan masa aktif

Paket pada contoh ini **Rp35.000/bulan** dengan **uji coba 14 hari**. Uji coba dihitung sejak superadmin menyetujui pendaftaran.

1. Buka **Pengaturan → Langganan**. Lihat status **Aktif** atau **Kedaluwarsa**.
2. Catat **ID usaha** dan **Akhir masa akses**. Jam pada halaman ini memakai Waktu Indonesia Barat (WIB).
3. Pilih **Perpanjang langganan** untuk melihat informasi harga. Hubungi pengelola DIKABARI dan sebutkan ID usaha agar pembayaran dicocokkan ke usaha yang tepat.
4. Setelah pembayaran diverifikasi dan dicatat pengelola, buka kembali **Langganan**. Pastikan tanggal akhir telah berubah.

**Contoh satu bulan** — Jika masa akses masih berlaku sampai 9 Januari 2027, perpanjangan satu bulan memindahkan tanggal akhir ke 9 Februari 2027. Periksa juga jam yang tertera.

![Kedai Contoh memiliki ID usaha #1 dan masa uji coba sampai 9 Januari 2027.](gambar/12-langganan.png)

> **Sudah membayar tetapi tanggal belum berubah?** Periksa ID usaha dan minta pengelola mencocokkan tanggal, nominal dan lama perpanjangan. Tombol **Perpanjang langganan** membuka informasi harga. Hindari membayar dua kali.

### Aktifkan modul Servis

Pemilik bengkel atau tempat reparasi bisa mengaktifkan **Servis**. Untuk usaha yang hanya menjual barang, lanjutkan ke bagian Dashboard.

1. Buka **Pengaturan → Servis** dan centang **Aktifkan servis**.
2. Isi **Alamat /cek/ · terkunci setelah tiket pertama**, misalnya kedaicontoh. Periksa ejaannya sebelum menerbitkan tiket.
3. Tentukan **Awalan tiket**, misalnya SRV. Isi **WhatsApp toko** bila diperlukan dan atur **Garansi (hari)** sesuai kebijakan usaha.
4. Periksa **Empat tahap, pisahkan dengan koma**. Contoh tahapnya Diterima, Dalam antrean, Dikerjakan, Siap diambil.
5. Bila diperlukan, isi **Jenis perangkat, pisahkan dengan koma** dan **Kolom tambahan, pisahkan dengan koma**. Tekan **Simpan** dan tunggu halaman dimuat kembali.

![Pengaturan servis Kedai Contoh dengan awalan SRV dan garansi 7 hari.](gambar/13-aktifkan-servis.png)

> **Menu belum terlihat oleh kasir?** Pastikan pemilik sudah menyimpan pengaturan ini. Buka **Pengaturan → Kasir → Ubah kasir**, centang **Servis**, simpan, lalu minta kasir masuk lagi.

### Terima barang servis

1. Pilih **Servis → Terima servis**. Pada **Pilih pelanggan**, cari pelanggan yang sudah terdaftar atau gunakan **Baru** dan isi **Nama pelanggan** serta **WhatsApp** yang valid.
2. Isi **Perangkat** dan **Keluhan**. Periksa kondisi, kelengkapan dan nomor seri bersama pelanggan. Bila perlu, tambahkan **Foto penerimaan privat**.
3. Cek **Rencana servis**. Bedakan **Catatan internal** dan **Catatan pelanggan**. Pastikan garansi sesuai, lalu tekan **Terbitkan tiket**.

![Contoh penerimaan ponsel dengan keluhan tidak mengisi daya.](gambar/14-penerimaan.png)

4. Kembali ke **Daftar servis**. Cocokkan nomor tiket, perangkat dan nama pelanggan. Tiket baru di contoh berstatus **Diterima**.

![Ringkasan servis setelah satu tiket diterbitkan.](gambar/15-servis.png)

> **Privasi pelanggan** — Berikan informasi tiket hanya kepada pelanggan yang bersangkutan. Simulasi ini mencakup penerimaan barang sampai tiket muncul di daftar.

### Baca Dashboard

Buka **Dashboard**. Gunakan **Ringkasan penjualan** untuk melihat keadaan usaha sebelum mengambil keputusan hari ini.

1. Pilih **Hari ini**, **Minggu ini** atau **Bulan ini**. Pastikan tanggal yang tampil sesuai. Periode memakai WIB.
2. Pada contoh, dua transaksi selesai menghasilkan **Omzet** Rp29.000. **Rata-rata transaksi** Rp14.500 diperoleh dari Rp29.000 dibagi 2.
3. Lihat **Tren omzet** dan **Produk terlaris**. Di **Transaksi terbaru**, baca juga statusnya. Penjualan yang dikembalikan atau dibatalkan masih terlihat.
4. Periksa **Stok menipis**. Teh Lemon tinggal 3 dengan batas 4. Tekan **Periksa stok** untuk meninjau persediaan.

![Ringkasan hari ini sesudah dua dari empat transaksi dikoreksi.](gambar/40-dashboard.png)

> **Ingin memeriksa angka?** Pilih **Lihat laporan**. Gunakan periode yang sama saat membandingkan kedua layar.

### Periksa Laporan dan unduh CSV

Buka **Laporan → Laporan penjualan** untuk menelusuri biaya barang, penjualan per petugas dan arus pembayaran.

1. Gunakan pilihan periode atau isi **Dari tanggal (tgl/bln/thn)** dan **Sampai tanggal (tgl/bln/thn)**.
2. Baca **Perhitungan laba kotor**. Omzet Rp29.000 dikurangi **Harga pokok penjualan (HPP)** Rp10.000 menghasilkan Rp19.000. Biaya seperti sewa dan listrik masih perlu dihitung terpisah.
3. Cek **Penjualan per kasir** dan **Arus pembayaran**. Pengembalian mengikuti waktu dana dikembalikan. Cocokkan tanggal jika hasilnya berbeda dari perkiraan.
4. Tekan **Unduh CSV**. Buka berkas dari folder unduhan memakai aplikasi lembar kerja. Periksa rentang tanggal pada nama berkas.

![Laporan 26 Desember 2026. Penjualan selesai berjumlah dua dengan margin 66%.](gambar/41-laporan.png)

> **Omzet berbeda dari isi laci?** Omzet mencakup QRIS. Saldo laci juga memuat uang awal sif. Gunakan **Sif kasir** saat menghitung uang fisik.

## Kasir

### Buka sif dan mulai berjualan

Gunakan akun kasir sendiri dan satu tab kasir pada satu perangkat. Siapkan uang kembalian dan pastikan internet tersambung.

1. Buka **Kasir**. Jika muncul **Siap berjualan?**, hitung uang tunai yang ada di laci sebelum transaksi pertama.
2. Masukkan angka ke **Saldo awal tunai (Rp)**. Ketik 100000 untuk Rp100.000, atau 0 bila laci kosong. Tekan **Buka sif**.

![Contoh saldo awal tunai Rp100.000.](gambar/17-buka-sif.png)

3. Pastikan daftar produk tersedia dan **Pesanan** masih kosong. Pilih **Semua**, sebuah kategori, **Favorit** atau **Sering dijual**. Ikon bintang menandai produk favorit.
4. Perhatikan angka **Antrian berikutnya**. Nomor yang tercetak di struk adalah nomor yang diberikan kepada pelanggan.

![Layar Kasir dalam mode Kotak sebelum transaksi pertama.](gambar/18-kotak.png)

> **Sif ternyata sudah aktif?** Periksa petugas dan saldo lewat **Shift** atau **Sif kasir**. Cocokkan transaksi yang masih terbuka sebelum melanjutkan.

### Ganti tampilan dan cari menu

Gunakan ikon kotak atau garis di bagian atas untuk membuka pilihan tampilan. Pilih **Kotak** untuk melihat kartu foto atau **Baris** untuk daftar. Tanda centang menunjukkan pilihan saat ini.

![Pilihan tampilan dengan Baris yang sedang aktif.](gambar/19-baris.png)

1. Di kolom **Cari produk, transaksi, menu…**, ketik minimal dua karakter. Misalnya, ketik Ko untuk melihat Kopi Susu. Anda juga bisa memakai SKU atau kode batang.
2. Pilih hasil produk untuk membuka daftar yang disaring. Ketuk produknya agar masuk ke **Pesanan**. Cek jumlah sebelum mengetuk lagi.

![Hasil pencarian Ko menampilkan harga dan stok Kopi Susu.](gambar/20-cari.png)

3. Untuk membuka halaman lain dari kasir, ketik Transaksi, lalu pilih **Menu Transaksi**. Cara yang sama bisa dipakai untuk **Sif kasir** atau **Pengaturan** bila tersedia.
4. Anda juga bisa mencari nomor struk atau nomor antrean, misalnya A001. Cocokkan tanggal dan nominal bila ada beberapa hasil.

![Memilih Menu Transaksi membuka riwayat penjualan.](gambar/30-cari-menu.png)

> **Daftar masih tersaring?** Ketik lagi di kolom pencarian, hapus seluruh isinya, lalu pilih kategori **Semua**.

### Buka pesanan di ponsel

Di ponsel, daftar produk dan isi pesanan bisa tampil bergantian. Di layar lebar, keduanya bisa terlihat sekaligus.

1. Ketuk produk satu kali. Perhatikan angka kecil pada kartu dan total di bawah layar. Pada contoh ini satu Kopi Susu berharga Rp15.000.
2. Ketuk bilah hijau **Pesanan · 1 item** untuk membuka panel. Cek nama produk, varian, jumlah, subtotal dan jenis pesanan.
3. Gunakan **+** atau **−** untuk mengubah jumlah. Tanda **×** pada baris barang menghapus barang tersebut. Tanda **×** di atas panel menutup panel agar Anda bisa memilih produk lain.

![Ponsel menampilkan jumlah barang dan total di bilah bawah.](gambar/48-ponsel.png)

![Panel Pesanan sesudah bilah bawah diketuk.](gambar/49-panel-ponsel.png)

> **Sebelum menagih** — Bacakan kembali pesanan pelanggan. Gambar ponsel ini diambil sesudah latihan empat transaksi, sehingga nomor berikutnya sudah A005.

### Pilih ukuran dan topping

Pelanggan memesan satu Kopi Susu ukuran Besar dengan Jeli. Harga awal Rp15.000 masih memakai ukuran Reguler.

1. Ketuk **Kopi Susu** sekali. Buka **Pesanan**, lalu ketuk ikon pensil **Kombinasi** pada baris Kopi Susu.
2. Pilih **Besar · Rp18.000** dan **Jeli · tambah Rp2.000**. Periksa **Jumlah** dan tambahkan **Catatan** bila ada permintaan khusus.
3. Tekan **Tambah ke pesanan**. Pilihan ini membuat baris tambahan. Contoh di bawah sekarang berisi Reguler dan Besar dengan Jeli seharga Rp35.000.

![Harga varian sudah mencakup harga dasar. Topping dihitung terpisah.](gambar/21-kombinasi.png)

![Dua baris muncul karena Reguler masih ada di pesanan.](gambar/22-dua-item.png)

4. Karena pelanggan hanya meminta satu gelas, tekan **×** di baris Reguler. Sisakan **Besar, Topping · Jeli**. Pastikan jumlahnya 1 dan subtotal Rp20.000.

> **Periksa jumlah** — Mengetuk produk kembali dapat menambah pesanan. Cocokkan jumlah di tab **Pesanan** sebelum menerima uang.

### Pilih Bungkus, diskon dan Hold

1. Pilih **Dine In** bila pelanggan makan di tempat, atau **Bungkus** untuk dibawa pulang. Di struk, Dine In tertulis **Di tempat**.
2. Jika berwenang, ketik 1000 di **Diskon rupiah**. Untuk subtotal Rp20.000, potongan Rp1.000 setara 5%. Total kini Rp19.000.
3. Jika pelanggan belum siap membayar, ketuk ikon jam **Hold pesanan ini** di sebelah pilihan Dine In. Pesanan masuk ke tab **Hold**. Ketuk **Pesanan** untuk melayani pelanggan lain.

![Contoh satu minuman untuk dibungkus dengan diskon Rp1.000.](gambar/23-diskon.png)

![Tab Hold menyimpan pesanan lengkap dengan totalnya.](gambar/24-hold.png)

4. Buka **Hold**, cocokkan isi dan nominal, lalu tekan **Lanjutkan**. Bila ada pesanan lain yang sedang aktif, pesanan itu akan bertukar tempat dengan pesanan yang dipilih. Tanda **×** di daftar Hold menghapus pesanan tertahan.

> **Selesaikan sebelum tutup sif** — Hold menyimpan hingga 20 pesanan di perangkat dan peramban yang dipakai. Belum ada pembayaran atau struk lunas. Jangan menghapus data peramban saat masih ada pesanan.

### Terima tunai dan serahkan struk

1. Lanjutkan pesanan Rp19.000. Tekan **Bayar**, lalu pilih **Tunai**. Hitung uang yang diterima dari pelanggan.
2. Masukkan 50000 di **Uang diterima** atau pilih **Rp50.000**. Gunakan **Pas** hanya bila uangnya tepat sebesar tagihan.
3. Pastikan layar menunjukkan **Kembali Rp31.000**. Tekan **Bayar Rp19.000** satu kali dan tunggu nota muncul.

![Tunai Rp50.000 untuk tagihan Rp19.000.](gambar/25-tunai.png)

![Struk A001 berstatus LUNAS untuk pesanan Bungkus.](gambar/26-struk.png)

4. Cocokkan **TOTAL**, metode bayar dan kembalian. Serahkan Rp31.000. Panggil pelanggan dengan nomor **ANTRIAN A001**. Nomor antrean dihitung per usaha dan berganti hari mengikuti WIB.
5. Bila perlu, pilih 58 mm atau 80 mm sebelum **Cetak**. Ada juga tombol **WhatsApp**. Tekan **Selesai** untuk kembali ke kasir.

> **Batas pengujian** — Nota tampil di layar. Cetak melalui printer fisik dan pengiriman WhatsApp belum teruji. Simpan nomor struk untuk membukanya kembali melalui **Transaksi**.

### Catat pembayaran QRIS manual

Contoh berikutnya adalah satu Teh Lemon Rp10.000 untuk **Dine In**. Siapkan aplikasi QRIS milik usaha atau minta petugas yang berwenang memeriksanya.

1. Periksa isi pesanan. Tekan **Bayar → QRIS manual**. Jika muncul **Gunakan QRIS fisik toko.**, arahkan pelanggan ke kode QRIS milik toko.
2. Buka riwayat dana masuk di aplikasi QRIS toko. Cocokkan penerima, waktu dan jumlah **Rp10.000**. Pastikan transaksi berhasil dan belum dicatat sebelumnya.
3. Setelah dana benar-benar masuk, centang **Dana sudah masuk di aplikasi QRIS toko**. Tekan **Bayar Rp10.000** satu kali.

![Centang konfirmasi hanya sesudah memeriksa dana masuk.](gambar/27-qris-manual.png)

![Struk A002 mencantumkan QRIS Rp10.000 dan Kembali Rp0.](gambar/28-struk-qris.png)

4. Pastikan struk menunjukkan **LUNAS** dan **QRIS**. Serahkan nomor antrean dan tekan **Selesai**. Tidak ada penambahan uang tunai di laci.

> **Dana belum terlihat?** Biarkan kotak konfirmasi kosong. Periksa lagi bersama pemilik. Gambar bukti bayar pelanggan saja belum cukup. Contoh ini hanya menguji pencatatan di POS tanpa transfer uang.

### Tangani pembayaran yang belum pasti

Jika jaringan putus tepat setelah menekan **Bayar**, transaksi mungkin sudah tersimpan. Berhenti dulu sebelum menerima pembayaran berikutnya.

1. Pertahankan tab dan perangkat yang sama. Sambungkan kembali internet. Jika memakai QRIS, periksa dana masuk di aplikasi toko.
2. Di **Pembayaran belum pasti**, tekan **Periksa status pembayaran**. Tunggu hasil pemeriksaan.
3. Bila struk muncul, cocokkan nomor, nominal dan metode. Tekan **Selesai**. Jangan masukkan ulang barang atau menagih lagi.

![Pilihan pemeriksaan saat aplikasi belum menerima jawaban pembayaran.](gambar/29-belum-pasti.png)

4. Bila muncul **Belum ditemukan. Coba lagi dengan kunci yang sama.**, periksa **Transaksi** dan cocokkan uang bersama pemilik. Setelah memastikan belum ada catatan, gunakan **Kirim ulang permintaan yang sama** dari layar ini.
5. Jika masih ragu, minta bantuan pemilik. Catat jam, metode dan nominal. Hindari membagikan isi **Detail teknis** atau menghapus data peramban.

> **Contoh uji** — Saat menjual Roti Bakar Rp12.000, jawaban pembayaran terputus. **Periksa status pembayaran** menampilkan struk A003 yang sudah tersimpan. Di riwayat hanya ada satu A003.

### Cari transaksi dan buka struk

Pilih **Transaksi**. Jika layar kasir memenuhi layar, ketik Transaksi di pencarian atas lalu pilih **Menu Transaksi**.

1. Di **Riwayat transaksi**, ketik nomor struk atau nomor antrean pada **Nomor transaksi**. Untuk mencari contoh pertama, gunakan A001.
2. Pilih **Tanggal** dan **Pembayaran** bila perlu. Gunakan **Semua metode**, **Tunai** atau **QRIS**.
3. Cocokkan tanggal, jam, kasir, metode dan **Nilai awal**. Tekan **Struk** di baris yang sesuai untuk melihat detail dan nota. Gunakan **Semua transaksi** untuk kembali.

![Empat penjualan sebelum koreksi. A001 dan A002 adalah contoh tunai dan QRIS.](gambar/31-riwayat.png)

**Dua transaksi lain untuk latihan koreksi**

- A003 adalah Roti Bakar Rp12.000 yang dikembalikan pelanggan.
- A004 adalah Pisang Goreng Rp8.000 yang keliru dipilih dan sudah dibayar tunai.

> **Transaksi tidak terlihat?** Hapus filter dan periksa tanggal. Kasir melihat penjualannya sendiri. Pemilik dapat meninjau penjualan seluruh kasir dalam usaha yang sama.

### Lakukan refund atau void

Gunakan **Koreksi penuh** untuk penjualan yang sudah selesai. Untuk pesanan yang belum dibayar, cukup ubah barang di **Pesanan**.

1. Pastikan sif Anda aktif, akun memiliki izin **Refund / void** dan transaksi berstatus **Selesai**. Buka **Transaksi → Struk**. Cocokkan struk dengan pelanggan dan minta persetujuan sesuai aturan toko.
2. Pilih **Pengembalian** untuk barang yang dikembalikan, atau **Pembatalan** untuk transaksi yang keliru. Isi **Alasan** dengan jelas.
3. Kembalikan seluruh dana melalui cara yang disepakati. Pastikan pelanggan sudah menerima uang. Untuk QRIS, selesaikan pengembalian melalui penyedia atau prosedur toko.

![Pengembalian A003 untuk pesanan yang dikembalikan.](gambar/33-pengembalian.png)

![Pembatalan A004 karena salah memilih produk.](gambar/32-pembatalan.png)

4. Setelah uang kembali penuh, centang **Dana sudah dikembalikan penuh** lalu tekan **Catat koreksi** satu kali. Periksa hasil di riwayat.

> **Koreksi penuh** — Tombol ini mencatat koreksi seluruh transaksi. POS tidak mengirim uang ke pelanggan. Bila hanya sebagian barang yang bermasalah, minta bantuan pemilik sebelum mencatat apa pun.

### Cocokkan hasil koreksi

Buka **Transaksi** lagi. Nominal di **Nilai awal** tetap terlihat. Baca kolom **Status** untuk mengetahui penjualan yang masih dihitung.

![A004 Dibatalkan, A003 Dikembalikan, A002 dan A001 tetap Selesai.](gambar/35-hasil-koreksi.png)

| Antrean | Pembayaran | Status akhir | Dampak pada uang tunai |
| --- | --- | --- | --- |
| A001 | Tunai Rp19.000 | Selesai | Masuk Rp19.000 |
| A002 | QRIS Rp10.000 | Selesai | Rp0 di laci |
| A003 | Tunai Rp12.000 | Dikembalikan | Masuk lalu keluar Rp12.000 |
| A004 | Tunai Rp8.000 | Dibatalkan | Masuk lalu keluar Rp8.000 |

Dua transaksi selesai menghasilkan omzet Rp29.000. Dari jumlah itu, Rp19.000 menambah uang tunai di laci dan Rp10.000 masuk lewat QRIS.

Untuk produk yang stoknya dilacak, koreksi mengembalikan jumlah barang ke catatan stok. Periksa juga kondisi fisik barang. Beri tahu pemilik jika barang rusak atau tidak bisa dijual lagi.

> **Sif berbeda?** Uang tunai yang dikembalikan masuk ke **Kas keluar** pada sif saat koreksi dicatat. Cocokkan jam koreksi dengan petugas yang menyerahkan uang.

### Periksa dan tutup sif

1. Selesaikan **Pesanan**, cek **Hold** dan pastikan tidak ada pembayaran yang belum pasti. Di layar **Kasir**, tekan **Shift** atau buka **Sif kasir**. Pastikan nama kasir dan waktu mulai benar.

![Sif aktif Bima Demo menampilkan saldo tunai Rp119.000.](gambar/36-sif-aktif.png)

2. Pilih **Periksa dan tutup sif**. Baca **Ringkasan kas**. Contoh ini memiliki **Saldo awal** Rp100.000, **Kas masuk** Rp39.000 dan **Kas keluar** Rp20.000. Jadi **Saldo seharusnya** Rp119.000.
3. Hitung pecahan uang di laci. Masukkan hasil sebenarnya ke **Saldo akhir di laci (Rp)**. Gunakan **Sesuai kas (Rp119.000) — selisih Rp0** hanya setelah hasil hitung memang cocok.

![Isi saldo akhir berdasarkan hasil hitung fisik.](gambar/37-tutup-sif.png)

4. Tekan **Tutup sif**. Baca konfirmasi **Tutup sif?** dan cocokkan angka sekali lagi. Jika ada yang keliru, batalkan konfirmasi dan periksa ulang. Jika semua sesuai, setujui penutupan.

> **Jangan tambahkan QRIS** — Dari empat transaksi latihan, kas masuk Rp19.000 + Rp12.000 + Rp8.000. Dua pengembalian uang tunai berjumlah Rp20.000. Uang kembalian pelanggan sudah diperhitungkan.

### Serahkan laci dan keluar

Pastikan penutupan tercatat sebelum menyerahkan uang dan perangkat kepada petugas berikutnya.

1. Di **Riwayat sif**, periksa nama, jam mulai dan jam selesai. Bila perlu, pilih **Detail** pada baris sif yang baru ditutup.
2. Bandingkan **Saldo seharusnya** dengan **Saldo akhir di laci**. Pada latihan ini keduanya Rp119.000 sehingga **Selisih Rp0**.

![Sif selesai dengan jam penutupan, saldo akhir dan selisih nol.](gambar/39-sif-selesai.png)

3. Serahkan uang sesuai prosedur toko. Sampaikan kepada pemilik jika ada koreksi atau selisih, beserta nomor transaksi dan nominalnya.
4. Di perangkat bersama, buka **Pengaturan → Keamanan → Keluar**. Pastikan layar masuk muncul sebelum menyerahkan perangkat.
5. Kasir berikutnya masuk dengan akunnya sendiri dan menghitung ulang uang yang benar-benar ditinggalkan di laci sebagai saldo awal.

> **Sif dan sesi masuk berbeda** — Menutup sif menyelesaikan perhitungan kas. **Keluar** mengakhiri penggunaan akun pada perangkat. Lakukan keduanya saat berganti petugas.

## Superadmin

### Setujui pendaftaran usaha

Masuk menggunakan akun superadmin dan buka **Platform**. Periksa nama, kontak dan username pemilik sebelum mengubah akses.

1. Pilih **Menunggu**. Di **Daftar usaha**, gunakan **Cari nama, nomor atau username** untuk mempersempit daftar.
2. Tekan **Kelola** di usaha yang tepat. Cocokkan ID dan data pemilik. Jika ada dua nama yang sama, pastikan nomor dan username juga cocok.

![Usaha dengan status Menunggu memiliki pilihan Setujui uji coba dan Tolak.](gambar/34-persetujuan.png)

3. Jika disetujui, tekan **Setujui uji coba**. Periksa nama usaha pada pertanyaan konfirmasi sebelum menyetujui. Gunakan **Tolak** hanya untuk permohonan yang memang ditolak.
4. Cari kembali usaha pada daftar **Aktif**. Periksa **Akhir masa aktif**. Minta pemilik masuk menggunakan akun yang didaftarkan.

> **Contoh** — Persetujuan pada 26 Desember 2026 memulai uji coba 14 hari hingga 9 Januari 2027. Untuk memperpanjang satu usaha, buka **Langganan manual** di barisnya. Biarkan **Paket langganan** tetap seperti semula.

### Catat perpanjangan langganan

1. Pilih **Platform → Daftar usaha → Kelola**. Cocokkan ID, nama, **Akhir masa aktif** dan **Riwayat akses** dengan bukti pembayaran. Pastikan pembayaran belum dicatat.
2. Buka **Langganan manual**. Isi **Bulan** dari 1 sampai 12. Pada contoh, isi 1 dan **Nominal diterima** 35000. Tambahkan **Catatan** untuk membantu pemeriksaan berikutnya.
3. Setelah memeriksa pembayaran, centang **Pembayaran sudah diverifikasi**. Tekan **Catat perpanjangan** satu kali.

![Contoh pencatatan manual satu bulan senilai Rp35.000.](gambar/42-perpanjangan.png)

4. Periksa tanggal baru dan **Riwayat akses**. Masa aktif ditambah dalam bulan kalender dari akhir akses yang masih berlaku, atau dari waktu pencatatan jika masa akses sudah habis.

![Akhir masa aktif berubah dari 9 Januari menjadi 9 Februari 2027.](gambar/43-masa-aktif.png)

> **Data usaha berubah.** Muat ulang daftar. Cocokkan ID, riwayat dan tanggal terbaru sebelum mengulang tindakan. Jika perpanjangan sudah tercatat, hentikan di sini.

### Tangguhkan atau pulihkan akses

Penangguhan memengaruhi pemilik dan semua kasir usaha tersebut. Pastikan keputusan sudah benar dan periksa apakah ada pembayaran yang masih berlangsung.

1. Di **Platform**, cari usaha dan buka **Kelola**. Cocokkan nama, nomor, username dan ID dengan permintaan yang Anda tangani.
2. Pilih **Tangguhkan**. Pada pertanyaan **Ubah akses usaha** yang memuat nama usaha, periksa lagi namanya sebelum mengonfirmasi.
3. Pastikan status menjadi **Ditangguhkan**. Sesi lama tidak berlaku lagi. Pengguna usaha tidak dapat masuk selama penangguhan.

![Status Ditangguhkan dan tombol Aktifkan kembali pada usaha yang sama.](gambar/46-ditangguhkan.png)

4. Untuk memulihkan, pilih filter **Ditangguhkan**, buka **Kelola** dan tekan **Aktifkan kembali**. Konfirmasi setelah memeriksa nama.
5. Periksa status, **Akhir masa aktif** dan **Riwayat akses**. Minta pengguna masuk kembali. Bila akses sudah kedaluwarsa, periksa langganan secara terpisah.

> **Tanggal masa aktif** — Membuka penangguhan mempertahankan tanggal akses yang ada. Tambahkan masa langganan hanya setelah pembayaran yang sesuai diverifikasi.

## Tanya jawab dan pemecahan masalah

### Lupa kata sandi atau keluar sendiri

**Saya lupa kata sandi. Apa yang harus dilakukan?**

Di halaman masuk pilih **Lupa kata sandi?**. Ada kolom **Email akun** dan tombol **Kirim tautan**. Pada pengujian, aplikasi menjawab **Pemulihan email belum dikonfigurasi.** Pemulihan lewat email belum tersedia di lingkungan yang diuji.

- **Kasir** dapat meminta pemilik membuka **Pengaturan → Kasir → Ubah kasir**. Pemilik mengisi **Kata sandi baru (opsional)** dan **Kata sandi pemilik**, lalu menekan **Simpan**.
- **Pemilik** yang tidak bisa masuk perlu menghubungi pengelola DIKABARI untuk verifikasi akun. Jika masih tahu kata sandi lama, gunakan **Pengaturan → Keamanan → Ganti kata sandi**.

![Pesan saat pemulihan email belum dikonfigurasi.](gambar/45-lupa.png)

![Ganti kata sandi saat Anda masih mengetahui kata sandi lama.](gambar/44-keamanan.png)

**Mengapa tiba-tiba harus masuk lagi?**

Sesi berlaku 12 jam. Mengganti kata sandi, mengubah akun kasir atau menangguhkan usaha juga dapat mengakhiri sesi. Masuk lagi dengan akun yang sama. Bila muncul **Akun belum aktif atau data masuk salah.**, cek penulisan, persetujuan usaha dan status akun bersama pemilik.

> **Ada transaksi yang terputus?** Buka **Transaksi** dan periksa dana masuk sebelum mencoba lagi. Jangan membagikan kata sandi kepada siapa pun yang menawarkan bantuan.

### Stok minus atau selisih sif

**Stok kurang atau menjadi minus. Bagaimana memperbaikinya?**

1. Cocokkan barang, SKU dan jumlah fisik. Periksa **Stok → Kelola stok → Riwayat stok**. Telusuri penjualan, koreksi dan barang masuk yang belum dicatat.
2. Jika ada kiriman yang terlewat, gunakan **Barang masuk**. Jika hasil hitung fisik berbeda, gunakan **Koreksi ke saldo baru** dan tulis alasan. Perhatikan jumlah **Dipesan**.
3. Minta pemilik memeriksa **Pengaturan → Usaha → Persediaan → Cegah stok negatif**. Jika pencegahan dimatikan, penjualan bisa membuat saldo minus. Saat stok ditolak, cek persediaan sebelum melanjutkan.

**Uang laci tidak sama dengan saldo seharusnya. Apa yang saya isi?**

Hitung ulang per pecahan. Cek uang awal, kembalian, penjualan tunai, QRIS yang salah dicatat, pengembalian dana, **Hold** dan transaksi yang belum pasti. Cocokkan dengan riwayat bersama pemilik.

![Contoh hitung Rp118.000 saat saldo seharusnya Rp119.000.](gambar/38-selisih.png)

> **Ada kekurangan Rp1.000** — Jika laci berisi Rp118.000 dan sistem menghitung Rp119.000, selisihnya −Rp1.000. Tombol **Sesuai kas** mengisi saldo perkiraan. Pertahankan hasil hitung fisik, baca selisih di konfirmasi **Tutup sif?** dan laporkan perbedaannya kepada pemilik.
