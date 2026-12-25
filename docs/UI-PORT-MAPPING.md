# Pemetaan antarmuka DIKABARI POS

Acuan baca saja [Laravel 19d8ecb](https://github.com/garulangit/pos-dikabari/tree/19d8ecbf9c03a50660bada1faea277e895a36ba5/resources/views), basis React c0112de. Nama Blade relatif terhadap resources/views dengan akhiran .blade.php, target relatif terhadap apps/web/src dengan akhiran .tsx. Setiap nama dalam kurung kurawal adalah berkas terpisah. Gaya berasal dari resources/css/{app,terminal,theme}.css dan kelas Blade.

| Area | Blade | React | Status |
|---|---|---|---|
| Shell | components/{layout,brand,icon,theme,theme-init,messages} | main, routes/Account, lib/{Appearance,Shell,ui,Notifications} | Terporting · shell + tabs · HP ikon tetap dan panel terbuka, tab opsional |
| Instalasi | components/{pwa-install,pwa-update} | lib/Install | Terporting · install · dialog dibandingkan dengan fragmen Blade statis, aktivasi pembaruan belum diuji |
| Dashboard | reports/{dashboard,header,best} | routes/Reports | Terporting · dashboard · tren mengikuti data yang tersedia |
| Kasir | sales/{pos,cart,options,held,payment} | routes/Terminal | Terporting · cashier + kasir + cart + options + pay + qris · pilihan tetap dari Kombinasi |
| Transaksi | sales/{index,table,show} | routes/Sales | Terporting · sales + receipt · filter langsung seperti rebuild |
| Sif | shifts/{index,open,show} | routes/Sales | Terporting · open-shift + shifts + shift-detail · rincian transaksi per sif tidak ada di respons sif |
| Produk | products/{index,form,options,photo} | routes/Catalog | Terporting · products + form |
| Stok | inventory/{index,show,history} | routes/Catalog | Terporting · stock + mutasi · tanpa riwayat global |
| Laporan | reports/{index,header,best}, sales/table | routes/Reports | Terporting · reports · hanya nilai agregat yang disediakan rebuild |
| Pengaturan | settings/{index,business,cashiers,security,repairs,audit,plan} | routes/{Account,Sales,Workshop}, lib/Appearance | Terporting · settings + staff + plan + service-settings + audit + security + appearance + cashieraccount + superaccount · status akses terbatas pada enabled dan until |
| Servis | repairs/{index,badge,create,customer,show,quote,payments,payment-method,receipt} | routes/Workshop | Terporting · service + intake + detail · tanpa hitung terlambat atau pendapatan servis, lima grup tiket lokal |
| Pelanggan | repairs/customers | routes/Workshop | Terporting · customers · riwayat dibatasi pada tiket yang dimuat |
| Pelacakan | tracking/{layout,index,show,approval,decision} | routes/Portal | Terporting · tracking + result + offer + decision · nama usaha tersedia setelah pencarian, konfirmasi tetap mengikuti rebuild |
| Platform | admin/index, livewire/renewal-estimate | routes/Account, routes/Reports | Terporting · platform + manage · masa aktif termasuk uji coba, riwayat per usaha |
| Autentikasi | auth/{login,register,password-fields,forgot,reset} | routes/Account | Terporting · login + register + forgot + reset · kolom wajib tetap mengikuti rebuild |
| Beranda | home, doodles | routes/Home | Terporting · landing + features + menu · gambar asli dari public dan doodles |
| Legal | legal | routes/Home | Terporting · privacy + terms · isi draf mengikuti rebuild |
| Galat dan email | errors/{minimal,4xx,5xx}, auth/reset-email | — | Respons server, tanpa halaman React setara |
| Paginasi | pagination | routes/{Account,Sales,Terminal} | Padanan parsial · tombol muat lagi pada daftar. API tidak mengirim nomor halaman Blade |

## Cakupan

Status terporting berarti struktur layar dan kontrol yang memiliki padanan di rebuild sudah dipindahkan. Bukti mencakup keadaan utama yang disebutkan dalam tabel. Status ini tidak menyatakan semua variasi data, modal, perizinan dan keluaran cetak sudah identik piksel demi piksel.

## Pengecualian dan bukti

Pertahankan Dashboard di urutan pertama, panel kiri di HP, tema tab, mode hitam, tombol mode, notifikasi, klik langsung ke pesanan, kombinasi dari keranjang, badge kuantitas serta nota popup. Izin, data, mutasi, perhitungan dan validasi tetap mengikuti rebuild. Fitur tanpa kontrak yang sesuai tidak ditambahkan.

Arsip DIKABARI-Port.zip memuat index.html, hasil-uji.txt, commit.txt, diff.txt dan references.tsv. Di direktori pairs, nama berkas mengikuti pola `<id>-<lebar>.jpg`. Setiap pasangan menampilkan referensi Laravel di kiri dan render React di Chromium lokal di kanan. Direktori react berisi PNG asli. Tiga lebar React adalah 390, 980, dan 1440 piksel. Perbandingan dibuat per tahap, sehingga gambar awal dapat mendahului penyelarasan ikon dan kontrol terakhir.

Acuan kiri memakai tangkapan resmi docs/screenshots pada revisi sumber. Referensi pemasangan memakai fragmen pwa-install dari Blade dengan CSS sumber yang dikompilasi lokal. Server Laravel tidak dijalankan. Jika ukuran atau keadaan khusus tidak ada, gambar terdekat dipakai untuk membandingkan struktur. Contohnya tab Tampilan dan Aktivitas memakai menu Pengaturan. Ukuran asli dan berkas acuan tercantum dalam references.tsv.

Matriks tambahan untuk dashboard, kasir, appearance dan platform menyertakan akhiran `-side-light`, `-side-dark`, `-tabs-light` dan `-tabs-dark`. Semua data operasi dalam bukti adalah data demo lokal. API notifikasi di lingkungan demo tidak memiliki tabel yang dibutuhkan. Untuk tangkapan layar saja, permintaan daftar notifikasi diberi respons kosong. Pengiriman dan penandaan notifikasi belum diverifikasi.

### Selisih yang perlu ditinjau

- Dashboard dan Laporan memakai hasil API yang ada. Grafik menampilkan waktu dengan transaksi yang tersedia. Laporan tidak menambahkan potongan biaya atau agregat baru. Daftar produk terlaris dan stok mengikuti batas respons.
- Sif dan Stok mempertahankan rincian yang tersedia per entitas. Belum ada padanan untuk tabel transaksi per sif dan riwayat mutasi gabungan.
- Kelompok tiket Servis mengikuti status dari RepairController. Agregat keterlambatan dan pendapatan servis tidak ditambahkan. Riwayat pelanggan memakai tiket yang dimuat. Formulir penawaran serta konfirmasi tetap menggunakan alur rebuild.
- Sebelum hasil pencarian, pelacakan publik hanya memiliki slug. Logo dan kontak mengikuti data yang tersedia. Platform mengelompokkan uji coba bersama masa aktif dan menyediakan riwayat akses per usaha. Notifikasi, pengelolaan akun serta konfirmasi pembayaran tetap memakai kontrol rebuild.
- Uji perangkat fisik, instalasi dan pembaruan nyata, keluaran printer termal, email dan layanan eksternal berada di luar verifikasi lokal. Galat server dan email tetap ditangani oleh server yang ada.
