# Pemetaan antarmuka DIKABARI POS

Acuan baca saja [Laravel 19d8ecb](https://github.com/garulangit/pos-dikabari/tree/19d8ecbf9c03a50660bada1faea277e895a36ba5/resources/views), basis React c0112de. Nama Blade relatif terhadap resources/views dengan akhiran .blade.php, target relatif terhadap apps/web/src dengan akhiran .tsx. Setiap nama dalam kurung kurawal adalah berkas terpisah. Gaya berasal dari resources/css/{app,terminal,theme}.css dan kelas Blade.

| Area | Blade | React | Status |
|---|---|---|---|
| Shell | components/{layout,brand,icon,theme,theme-init,messages} | main, routes/Account, lib/{Appearance,Shell,ui,Notifications} | Terporting · shell · HP ikon tetap dan panel terbuka, tab opsional |
| Instalasi | components/{pwa-install,pwa-update} | lib/Install | Terporting · install · dialog dibandingkan dengan fragmen Blade statis, aktivasi pembaruan belum diuji |
| Dashboard | reports/{dashboard,header,best} | routes/Reports | Terporting · dashboard · tren mengikuti data yang tersedia |
| Kasir | sales/{pos,cart,options,held,payment} | routes/Terminal | Terporting · kasir + cart + pay · pilihan tetap dari Kombinasi |
| Transaksi | sales/{index,table,show} | routes/Sales | Terporting · sales + receipt · filter langsung seperti rebuild |
| Sif | shifts/{index,open,show} | routes/Sales | Terporting · shifts + shift-detail · rincian transaksi per sif tidak ada di respons sif |
| Produk | products/{index,form,options,photo} | routes/Catalog | Terporting · products + form |
| Stok | inventory/{index,show,history} | routes/Catalog | Terporting · stock + mutasi · tanpa riwayat global |
| Laporan | reports/{index,header,best}, sales/table | routes/Reports | Terporting · reports · hanya nilai agregat yang disediakan rebuild |
| Pengaturan | settings/{index,business,cashiers,security,repairs,audit,plan} | routes/{Account,Sales,Workshop}, lib/Appearance | Terporting · settings + staff + plan + service-settings + audit + security + appearance · status akses terbatas pada enabled dan until |
| Servis | repairs/{index,badge,create,customer,show,quote,payments,payment-method,receipt} | routes/Workshop | Terporting · service + intake + detail · tanpa hitung terlambat atau pendapatan servis, lima grup tiket lokal |
| Pelanggan | repairs/customers | routes/Workshop | Terporting · customers · riwayat dibatasi pada tiket yang dimuat |
| Pelacakan | tracking/{layout,index,show,approval,decision} | routes/Portal | Terporting · tracking + result + offer + decision · nama usaha tersedia setelah pencarian, konfirmasi tetap mengikuti rebuild |
| Platform | admin/index, livewire/renewal-estimate | routes/Account, routes/Reports | Terporting · platform + manage · masa aktif termasuk uji coba, riwayat per usaha |
| Autentikasi | auth/{login,register,password-fields,forgot,reset} | routes/Account | Terporting · login + register + forgot + reset · kolom wajib tetap mengikuti rebuild |
| Beranda | home, doodles | routes/Home | Terporting · landing + features + menu · gambar asli dari public dan doodles |
| Legal | legal | routes/Home | Terporting · privacy + terms · isi draf mengikuti rebuild |
| Galat dan email | errors/{minimal,4xx,5xx}, auth/reset-email | — | Respons server, tanpa halaman React setara |
| Paginasi | pagination | routes/{Account,Sales,Terminal} | API memakai batas dan kursor, tanpa nomor halaman |

## Pengecualian dan bukti

Pertahankan Dashboard di urutan pertama, panel kiri di HP, tema tab, mode hitam, tombol mode, notifikasi, klik langsung ke pesanan, kombinasi dari keranjang, badge kuantitas serta nota popup. Izin, data, mutasi, perhitungan dan validasi tetap mengikuti rebuild. Fitur tanpa kontrak yang sesuai tidak ditambahkan.

Bukti per area menggunakan screenshot resmi docs/screenshots dari repo lama di kiri dan Chromium lokal di kanan. Lebar React 390, 980, dan 1440 piksel. Ukuran gambar sumber dapat berbeda. Periksa label status untuk cakupan masing-masing.
