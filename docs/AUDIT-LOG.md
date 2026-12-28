# Pemeriksaan rebuild

Acuan Laravel main 19d8ecbf9c03a50660bada1faea277e895a36ba5. Remote tujuan tanpa ref, branch awal rebuild/cloudflare-supabase tanpa induk. Sesuai instruksi pemilik satu branch dan audit mandiri tanpa jeda. Tidak ada pengujian pada akun eksternal atau data nyata.

Di setiap fase jalankan npm run typecheck, npm run lint, npm test, npm run build (Wrangler dry-run staging dan Vite), git diff --cached --check dan telaah perubahan, penghapusan, dependensi, pola kredensial serta scope SQL. Angka tes di bawah mencakup regresi. Tes integrasi memanggil HTTP Hono melalui app.request dengan cluster PostgreSQL 17 sementara, fixture subset migrasi Laravel khusus pengujian. Belum membuktikan jalur jaringan Hyperdrive staging atau Actions. Ukuran dependensi langsung menurut du -sk setelah npm install Linux, tidak termasuk paket transitif.

## 1 · Fondasi

Empat perintah hijau, 1 API membaca platform 1 dan tarif aktual fixture, 1 web format rupiah. Tambah lint dan build Worker yang hilang dari kit. Review bersih tanpa penghapusan. URI tes dirakit dengan UUID sekali pakai. SELECT parameter tetap platform global. Ikon PWA dari aplikasi lama. Tailwind dan postgres untuk CSS dan Hyperdrive, embedded-postgres untuk tes tanpa database eksternal, ESLint dan typescript-eslint untuk lint, Prettier untuk format, @types/node untuk tipe tes, @pos/shared untuk kontrak lokal. Paket lain bawaan kit. ID Hyperdrive menunggu lead.
- postgres (408 KiB)
- tailwindcss (868 KiB)
- @tailwindcss/vite (32 KiB)
- embedded-postgres (68 KiB)
- @embedded-postgres/linux-x64 (60628 KiB)
- eslint (3972 KiB)
- typescript-eslint (76 KiB)
- prettier (11376 KiB)
- @types/node (2764 KiB)
## 2 · Akun dan merchant

Semua pemeriksaan lokal hijau (2 API + 1 web) setelah memperbaiki tipe hasil JSON tes dan JSX. Registrasi dua usaha, pemilik nonaktif, login bcrypt Laravel, persetujuan trial, perekrutan, cookie aman, penolakan akses ID kasir lintas usaha, peran, injeksi merchant_id, logout dan audit. Sesi 12 jam, hanya hash di 001_sessions.sql (aditif, RLS, rollback tercantum). bcryptjs untuk membaca hash Laravel dan membuat password baru. Worker perlu anggaran CPU bcrypt. Kueri identitas sesi/login dan daftar admin global sesuai peran, data toko dikunci per merchant dalam transaksi. Tidak ada file dihapus atau secret. npm merapikan duplikat Vitest transitif. CI fase 1 sukses (51721518174).
- bcryptjs (152 KiB)

## 3 · Katalog dan stok

3 API + 1 web, empat perintah hijau. Foto PNG melalui binding R2 simulasi dan HTTP, 404 untuk toko kedua, modal disembunyikan dari kasir, stok 10 → 14, koreksi versi lama ditolak. Scope merchant diperiksa sebelum membaca objek dan pada mutasi. Tidak ada secret atau penghapusan. image-size memeriksa format dan dimensi tanpa decoder native. Risiko objek yatim jika transaksi gagal sesudah unggah. Jalur lama perlu dipetakan oleh lead saat menyalin aset. Edit item dengan reservasi dibatasi lebih ketat sampai penawaran selesai.
- image-size (568 KiB)

## 4 · Kasir

Empat perintah lokal sukses, 4 API + 2 web. CHROME_BIN=/usr/bin/chromium npm test -w apps/api menjalankan 5 termasuk Chromium 390 px terhadap build web dan HTTP Hono. Varian, tahan pesanan, reload, lanjut, tunai pas, potong respons setelah commit, reload dan cek status memperoleh struk Rp12.000. Port IndexedDB dari draft-store.js lama, masa 7/30 hari, kontrol revisi dan AES-GCM, kunci dari DRAFT_SECRET per akun/versi/sif. playwright-core untuk Chromium lokal dan Actions.

Tes PostgreSQL mengirim tunai paralel dengan kunci sama dan mengulang QRIS, total 2 penjualan dari 4 permintaan, stok 14 → 10 → 12 setelah dua permintaan retur yang sama. Cek status toko kedua kosong. Payload berbeda ditolak, diskon berlebih dan stok kurang rollback, penutupan basi ditolak, selisih -100 dan saldo retur sif lain Rp15.000. 002_payment_requests.sql aditif sebelum pemrosesan dalam transaksi, rollback bersama transaksi gagal, hanya permintaan sukses persisten di server, permintaan belum pasti tetap lokal. Review SQL terparameter per merchant, tanpa secret atau penghapusan. CI fase 2/3 sukses 51721900655 dan 51722194227. Uji cetak fisik, QRIS penyedia, WhatsApp dan Hyperdrive tetap di staging.
- playwright-core (14244 KiB)

## 5 · Laporan dan langganan

Perbaikan CI fase 4 run 51722875973. CHROME_BIN bawaan runner mengaktifkan tes sebelum dist/index.html dibuat (ENOENT pada anotasi). Ganti dengan POS_TEST_BROWSER eksplisit sesudah build, perbarui checkout dan setup-node ke v6, ulangi lokal juga dengan CHROME_BIN sudah terisi. Hindari Object.groupBy agar kompatibel dengan target browser. Tidak ada dependensi baru, penghapusan atau secret. Laporan berparameter dari sesi pemilik. Admin mengelola tarif global dan usaha terpilih dengan pengecekan xmin agar revisi lama ditolak.

Tes API + PostgreSQL: omzet QRIS Rp25.000 dikurangi HPP Rp7.000 setelah retur tunai, arus retur Rp25.000, usaha lain kosong, kasir 403. Tarif 35.000/14, perpanjangan 31 Januari → 28 Februari, pengulangan lama 409, sesi lama tetap mati sesudah suspend/resume. Tes CSV melindungi formula. Ekspor dibuat di peramban dari baris periode, perlu uji memori untuk volume besar.
Empat perintah hijau, 5 API + 3 web, lalu 6 API termasuk Chromium.

## 6 · Servis

CI fase 5 sukses 51723225447. Tiket dan teknisi dibatasi merchant. Portal hanya berdasarkan slug toko aktif dengan nomor + 4 digit atau token privat. Tidak ada secret, penghapusan file atau migrasi baru. qrcode.react membuat QR nota di peramban tanpa mengirim URL ke penyedia. Uji aktual printer dan pemindaian tetap tugas staging.
- qrcode.react (148 KiB)

Empat perintah hijau, 7 API + 3 web, lalu 8 API termasuk Chromium. Tes alur API PostgreSQL: penerimaan ulang identik, foto (perbaiki ekspektasi 403 menjadi 404 karena objek tak terlihat, pastikan 200 pemilik), penawaran revisi lama dan keputusan ganda ditolak, stok terpesan tidak dapat dijual, DP tunai Rp5.000 + QRIS Rp5.000, replay pelunasan, serah terima, garansi, pembalikan utuh. DP sebelum pelunasan hanya dapat dikembalikan pemilik, saldo kembali semula meskipun dicoba dua kali. npm audit menemukan advisori Zod dan runner uji kit, tindak lanjut fase 7.

## 7 · Pengerasan

CI fase 6 sukses 51723957284. Jalankan npm ci --no-fund, npm audit, npm run typecheck, npm run lint, npm test dan npm run build. Semua lolos lokal, 0 advisori, 14 tes API/unit dan 3 web. Sesudah build, POS_TEST_BROWSER=/usr/bin/chromium npm test -w apps/api menjalankan 16 tes termasuk dua tambahan. Total 19 tes unik pada versi akhir. CI checkout bersih menjalankan tes dasar dan rangkaian Chrome pasca-build. Lihat Actions untuk status tepat pada SHA yang ditinjau.

- Tes HTTP memastikan origin ditolak sebelum verifikasi, Turnstile memeriksa hostname dan action, dan rate limiter menolak dengan 429. Binding Turnstile, email dan limiter disimulasikan. Verifikasi password pemilik untuk kasir dan QRIS, reset akun email sekali pakai dengan invalidasi sesi. Demo menggunakan password acak serta data sintetis dan menonaktifkan Turnstile lokal.
- Uji 40 permintaan katalog bersamaan dengan dua merchant melalui Hono dan PostgreSQL lokal, seluruh hasil sesuai merchant. Contoh durasi 203 ms pada run verbose, bukan SLA cloud. Tes unit tambahan untuk reservasi dan pengguna/hash saat replay. Miniflare memerlukan convertV4MiniflareOptions pada versi 5. Setelah perbaikan, workerd menjalankan bundel, login, Hyperdrive emulasi dan baca-tulis objek R2. Uji Chromium melalui server HTTP lokal mencakup cookie login, nota QR, reload tema, navigasi offline dan cache terbatas aset publik. Startup Vite dan npm run demo juga diverifikasi melalui login superadmin.
- Cron harian, ekspor per merchant dan data platform global terpisah. Uji ekspor ke simulasi R2, baca manifest, dekripsi sampel transaksi dan media, pastikan sesi tidak dicadangkan. Kunci media UUID Laravel didukung tanpa mengubah DB. R2 memerlukan salinan objek yang sesuai. Objek tak terpetakan menghentikan backup sebelum manifest. Tidak ada tes pada akun eksternal atau pemulihan DB penuh.
- Review diff dan pola kredensial bersih, tidak ada file dihapus. SQL dinamis hanya nama tabel dari daftar tetap atau field terpilih oleh Zod. Nilai berparameter. SQL mentah terbatas file fixture/migrasi tetap pada cluster sementara. Pengecualian kueri merchant untuk identitas akun dan pemulihan email, platform, kontrol admin, pemilihan toko publik dan snapshot sistem. Klien toko tidak dapat menentukan merchant_id. Audit login, mutasi dan pembayaran disimpan di database.
- Miniflare menjadi dependensi dev langsung untuk menguji runtime dan demo. Upgrade Zod ke 4.6.7 dan Vitest ke 5.1.2 memperbaiki advisori versi kit. ESLint 9 masih mengeluarkan peringatan deprekasi. Versi terselesaikan lengkap di package-lock.json.
- miniflare (23764 KiB)
- zod (8380 KiB)
- vitest (3132 KiB)

### Batas dan keputusan

- Local dan test tidak menggunakan akun Cloudflare atau Supabase. Belum ada pengesahan skema live, jaringan staging, provider email, widget sungguhan, perangkat POS atau cutover. Lihat STAGING.md. Tidak ada main pada remote awal. GitHub menjadikan branch rebuild sebagai HEAD awal.
- UI menyebut kasir, database memakai cashier. Uang dan aturan DP mengikuti kode layanan lama. Periode memakai WIB, penyimpanan UTC. Sesi baru berlaku 12 jam dan penggantian password meminta login ulang. Gambar diunggah utuh maksimal 2 MB, belum ada pembuatan thumbnail server 320 px atau penghapusan metadata otomatis. Ukur dampak katalog besar. Gunakan foto uji tanpa informasi sensitif di metadata.
- Antrean servis dan laporan menarik data dalam memori. Mutasi dan pembacaan privat mengunci merchant untuk konsistensi. Uji volume realistis, biaya bcrypt dan batas cron sebelum memperluas akses. Periksa bahasa dan tampilan terhadap perangkat asli. Halaman hukum masih draf. Bukti lokal dan CI tidak membuktikan kesetaraan semua jalur Laravel.

## Fase 2 Pengaturan Tampilan

Catatan historis sampai commit `3bce208`. Lihat [keputusan terbaru tentang tema](#fase-2-tema-klasik-dan-kerangka-modern) untuk versi sesudahnya.

Branch `feat/tampilan` berasal dari `feat/varian-submenu` pada `d5dff69c78f9fb06333d55e5f3c39855bc017e65`. Cakupan mengikuti temuan audit Fase 1 yang bisa diperbaiki di tampilan dan perangkat uji. Daftar persetujuan per temuan tidak tersedia terpisah.

### Keputusan tampilan

- Kasir dan pemilik bisa membuka Pengaturan → Tampilan. Pilihan susunan di `pos-register-layout` dan pilihan katalog di kunci lama `pos-view` berlaku pada profil browser dan origin yang sama. Keduanya tersimpan di localStorage. Pilihan Kotak atau Baris berlaku juga di Produk dan Stok. Pemilih di header dan CSS tab navigasi lama sudah dihapus.
- Sebelum pengguna memilih, orientasi tegak memakai Menu di bawah, sedangkan orientasi mendatar dengan lebar minimal 640 px memakai Dua kolom. Di bawah 640 px susunan selalu menumpuk agar harga dan tombol tetap terbaca. Pilihan Dua kolom tetap tersimpan dan kembali berlaku saat ruang mencukupi.
- Menu di bawah menampilkan ringkasan pesanan yang dapat digulir dan tombol dengan jumlah item serta total. Ketuk item untuk menyunting, atau ketuk Pesanan untuk membuka kontrol lengkap. Dua kolom menempatkan kontrol tersebut di kanan. Posisi tombol Bayar tetap saat daftar digulir.

### Tindak lanjut audit

- **P1** — Kartu Produk dan Stok mode Kotak mendapat grid tersendiri. Pada HP mendatar, daftar pesanan mendapat ruang gulir dan antrean ringkas. Submenu, rekap dan status pilihan menggunakan warna tema. CSV hanya aktif jika laporan untuk rentang yang sedang dipilih berhasil dimuat.
- **P2** — Label tren harian dan jam tetap terbaca. Kasir, dialog dan pencarian memakai stok tersedia setelah reservasi. Produk dan Stok tetap menunjukkan stok fisik, disertai keterangan tersedia saat ada reservasi. Grup wajib pilihan jamak tanpa nilai awal membuka dialog. Nomor struk masuk ke kolom pencarian Transaksi dan tidak terbawa kembali ke Kasir. Hasil pencarian lama diabaikan, kesalahan parsial dan kegagalan notifikasi terlihat. Panel dibatasi sesuai layar. Tombol jumlah, favorit dan pengurangan mendapat area sentuh lebih besar. Jumlah di luar 1–999 ditolak di formulir dan penggabungan yang mencapai batas memberi tahu jumlah yang tidak masuk.
- **P3** — Dialog pilihan mengikuti tinggi isi. Panel notifikasi dapat ditutup dengan Escape atau ketukan di luar. Aturan tata letak Kasir dipisahkan dari CSS lama. Pemilihan bawaan memakai fungsi bersama dan penambahan serta penyuntingan memakai satu jalur penggabungan. Perhitungan harga dan mekanisme pembayaran tidak diubah.
- **Perangkat uji** — Pengujian awal menemukan penunjuk tombol lama serta data uji kasir yang belum memiliki izin servis untuk skenario servis. Perangkat uji kini memakai tombol saat ini, izin eksplisit pada akun uji dan migrasi 009/010 yang sudah ada di PostgreSQL sementara. Tidak ada perubahan izin pengguna aplikasi, API, kontrak bersama, skema grup, migrasi baru, dependensi, mode offline atau mutasi stok.

### Bukti lokal

| Perintah | Hasil |
| --- | --- |
| `npm run typecheck` dan `npm run lint` | Lulus, tanpa kesalahan tipe atau peringatan ESLint |
| `npm test` | 14 tes API dan 4 tes web lulus |
| `npm run build` | Web Vite dan API Wrangler dry-run lulus |
| `POS_TEST_BROWSER=/usr/bin/chromium npm test -w apps/api` | 16 tes lulus, termasuk pemulihan draf, Hold, respons pembayaran hilang, struk dan pergantian susunan setelah rotasi |
| `POS_TEST_BROWSER=/usr/bin/chromium node apps/web/test/display.mjs` | Lima ukuran utama, masing-masing dengan dua pilihan susunan, penyimpanan setelah muat ulang, 13 baris pesanan, submenu wajib, kegagalan 503, pemulihan CSV, pencarian struk dan notifikasi |

Untuk membuat ulang screenshot, jalankan build lalu tambahkan `POS_SCREENSHOT_DIR=/tmp/bukti-tampilan` pada perintah terakhir. Skrip menyajikan build web dari disk dengan data, respons API dan ilustrasi produk simulasi. Tes API terpisah memakai Worker, Hyperdrive dan R2 lokal dengan PostgreSQL sementara.

| Layar | Bukti Kasir | Pengaturan |
| --- | --- | --- |
| HP tegak | [390 × 844](bukti-tampilan/kasir-390x844.png) | [Tampilan](bukti-tampilan/tampilan-390x844.png) |
| HP mendatar | [844 × 390](bukti-tampilan/kasir-844x390.png) | [Tampilan](bukti-tampilan/tampilan-844x390.png) |
| Tablet tegak | [768 × 1024](bukti-tampilan/kasir-768x1024.png) | [Tampilan](bukti-tampilan/tampilan-768x1024.png) |
| Tablet mendatar | [1024 × 768](bukti-tampilan/kasir-1024x768.png) | [Tampilan](bukti-tampilan/tampilan-1024x768.png) |
| Desktop | [1440 × 900](bukti-tampilan/kasir-1440x900.png) | [Tampilan](bukti-tampilan/tampilan-1440x900.png) |

Bukti tambahan mencakup [pesanan terbuka](bukti-tampilan/pesanan-390x844.png), [mode Baris](bukti-tampilan/baris-390x844.png) dan [submenu gelap](bukti-tampilan/submenu-gelap-844x390.png). Ukuran tambahan yang diperiksa dengan skenario sama adalah 320 × 640, 360 × 800, 667 × 375, 1024 × 1366 dan 1280 × 720. Pemeriksaan ulang di 320 px memastikan total pesanan tidak terpisah ke dua baris.

Validasi menggunakan Chromium lokal. Perangkat fisik dan Safari belum diuji. Workflow CI hanya otomatis berjalan saat push ke `fase/**`, `rebuild/**` atau pada pull request. Tidak ada merge, deploy, akses ke produksi, DNS atau akun layanan.

## Fase 2 Tema Klasik dan kerangka Modern

Catatan historis sampai `cd6d4d5`. Perubahan letak Servis dan bar pesanan dicatat di [Fase 3](#fase-3-navigasi-modern).

Pekerjaan berlanjut di `feat/tampilan` setelah `3bce208bfa2e78c99eef18b6e96c99d91ea7201e`. Pemilik membatasi pekerjaan sampai saklar tema dan kerangka Modern. Tidak ada perubahan tambahan terhadap temuan audit di luar cakupan tersebut.

### Keputusan dan batas

- Pengaturan → Tampilan menyatukan Klasik/Modern, Kotak/Baris dan Terang/Gelap. Klasik merupakan pilihan awal. Sebelum warna dipilih, aplikasi mengikuti warna sistem. Tombol warna di header dan pengaturan langsung saling memperbarui.
- Penyimpanan memakai `localStorage` di profil browser dan origin yang sama. Tema memakai `pos-shell-theme`. Katalog dan warna tetap membaca `pos-view` dan `theme`. Pilihan susunan sebelumnya di `pos-register-layout` tidak dihapus dan tidak dipakai lagi. Posisi pesanan mengikuti ruang layar. Kedua tema menampilkan dua kolom pada orientasi mendatar dengan lebar minimal 640 px dan susunan bertumpuk pada layar lainnya.
- Klasik mempertahankan sidebar. Modern menempatkan Home, Transaksi, Kasir, Katalog dan Pengaturan di bawah. Setiap kelompok menggunakan izin yang sama dengan sidebar. Grup kosong hilang dan grup berisi satu menu langsung membuka menu tersebut. Superadmin hanya melihat Platform dan Pengaturan.
- Pengguna dengan akses servis dapat membuka Pengaturan → Tiket servis. Hold tetap di panel pesanan. Fase 3 mencakup polesan final navigasi, tombol tengah khusus, tab Kasir/Servis dan bar pesanan Modern. Fitur tersebut belum dikerjakan.
- Tidak ada perubahan pada API aplikasi, kontrak bersama, skema, perhitungan harga, pembayaran, mutasi stok, sif, antrean, atau service worker. Tidak ada dependensi atau migrasi baru. Perubahan di `apps/api/test` terbatas pada data uji dan uji browser.

### Uji lokal

| Perintah | Hasil |
| --- | --- |
| `npm run typecheck` dan `npm run lint` | Lulus |
| `npm test` | 14 tes API dan 4 tes web lulus |
| `npm run build` | Vite dan Wrangler dry-run lulus |
| `POS_TEST_BROWSER=/usr/bin/chromium npm test -w apps/api` | 16 tes lulus, termasuk alur dua tema memakai Worker lokal, Hyperdrive dan R2 emulasi serta PostgreSQL sementara |
| `POS_TEST_BROWSER=/usr/bin/chromium node apps/web/test/display.mjs` | Lulus pada lima ukuran di bawah. Render Chromium menggunakan respons dan ilustrasi produk simulasi |

Di masing-masing tema, kasir masuk dengan sesi yang sama, menambahkan Ayam langsung, memilih Saus lewat pensil, dan membuka Seblak dengan pilihan bergambar. Ayam Besar dengan Saus Rp13.000 dan Seblak level 2 dengan topping Ayam Rp19.000. Setelah Hold, ada satu pesanan baru Rp12.000. Pergantian tema dan penutupan serta pembukaan kembali tab mempertahankan pesanan baru dan Hold. Kasir menghapus item uji, melanjutkan Hold, lalu membayar tunai sampai muncul nota. Verifikasi API mendapati sif yang sama, dua transaksi Rp32.000 dan stok kedua produk masing-masing berkurang dari 10 ke 8. [Nota Klasik](bukti-tampilan/tema/nota-klasik.png) dan [nota Modern](bukti-tampilan/tema/nota-modern.png) berasal dari transaksi lokal tersebut.

### Bukti layar

| Ukuran | Kasir Klasik | Kasir Modern | Tampilan Klasik | Tampilan Modern |
| --- | --- | --- | --- | --- |
| HP tegak 390 × 844 | [Kasir](bukti-tampilan/tema/kasir-klasik-390x844.png) | [Kasir](bukti-tampilan/tema/kasir-modern-390x844.png) | [Tampilan](bukti-tampilan/tema/tampilan-klasik-390x844.png) | [Tampilan](bukti-tampilan/tema/tampilan-modern-390x844.png) |
| HP mendatar 844 × 390 | [Kasir](bukti-tampilan/tema/kasir-klasik-844x390.png) | [Kasir](bukti-tampilan/tema/kasir-modern-844x390.png) | [Tampilan](bukti-tampilan/tema/tampilan-klasik-844x390.png) | [Tampilan](bukti-tampilan/tema/tampilan-modern-844x390.png) |
| Tablet tegak 768 × 1024 | [Kasir](bukti-tampilan/tema/kasir-klasik-768x1024.png) | [Kasir](bukti-tampilan/tema/kasir-modern-768x1024.png) | [Tampilan](bukti-tampilan/tema/tampilan-klasik-768x1024.png) | [Tampilan](bukti-tampilan/tema/tampilan-modern-768x1024.png) |
| Tablet mendatar 1024 × 768 | [Kasir](bukti-tampilan/tema/kasir-klasik-1024x768.png) | [Kasir](bukti-tampilan/tema/kasir-modern-1024x768.png) | [Tampilan](bukti-tampilan/tema/tampilan-klasik-1024x768.png) | [Tampilan](bukti-tampilan/tema/tampilan-modern-1024x768.png) |
| Desktop 1440 × 900 | [Kasir](bukti-tampilan/tema/kasir-klasik-1440x900.png) | [Kasir](bukti-tampilan/tema/kasir-modern-1440x900.png) | [Tampilan](bukti-tampilan/tema/tampilan-klasik-1440x900.png) | [Tampilan](bukti-tampilan/tema/tampilan-modern-1440x900.png) |

Uji tambahan menggunakan 320 × 640, 360 × 800, 667 × 375, 1024 × 1366 dan 1280 × 720. Tambahkan variabel `POS_SCREENSHOT_DIR` untuk menyimpan render dan `POS_RECEIPT_DIR` untuk menyimpan nota uji browser. Jalankan build sebelum tes browser. Pengujian belum mencakup perangkat fisik atau Safari. Tidak ada merge maupun deploy.

## Fase 3 Navigasi Modern

Branch `fase/3-navigasi-modern` berangkat dari `feat/tampilan` pada `cd6d4d5f3fe3025aab3b9b5d34bbb16c039611bb`.

- Menu bawah berisi Home, Transaksi, Kasir, Katalog dan Pengaturan sesuai hak akses. Tombol Kasir tetap di tengah ketika Home atau Katalog disembunyikan. Superadmin mendapat Platform dan Pengaturan.
- Tab Kasir dan Servis hanya muncul jika modul aktif dan pengguna berhak. Pengaturan usaha tetap memuat konfigurasi servis. Daftar tiket kini dibuka dari Kasir → Servis. Hold tetap di panel pesanan.
- Pada layar tegak, ketuk jumlah atau total untuk membuka rincian. Bayar membuka dialog pembayaran yang sama seperti panel lengkap, termasuk syarat pesanan valid. Tata letak mengikuti ambang Fase 2, dua kolom untuk layar mendatar mulai lebar 640 px.
- Uji awal pada 844 × 390 menyisakan 48 px untuk daftar pesanan. Menempatkan tab di atas kolom katalog saja memberi daftar 97 px. Uji 667 × 375 menemukan tombol Bayar terpotong saat mengisi diskon. Panel kini mengurangi jarak saat kolom itu terbuka. Uji ulang 667 × 375 dan 640 × 360 lulus.
- Perubahan hanya pada tampilan web, pengujian dan dokumentasi. Tidak ada perubahan kontrak API, skema, harga, alur pembayaran, idempotensi, stok, sif, antrean atau service worker. Tidak ada dependensi baru, migrasi, file yang dihapus atau kredensial yang ditambahkan.

### Pengujian Fase 3

| Perintah | Hasil lokal |
| --- | --- |
| `npm run typecheck` dan `npm run lint` | Lulus |
| `npm test` | 14 tes API dan 4 tes web lulus |
| `npm run build` | Vite dan Wrangler dry-run lulus. Vite memperingatkan ukuran berkas JS 500,78 kB sebelum gzip dan Rollup mengabaikan anotasi komentar Zod. |
| `POS_TEST_BROWSER=/usr/bin/chromium npm test -w apps/api` | 16 tes lulus termasuk browser dengan Worker lokal, PostgreSQL sementara dan R2 emulasi |
| `POS_TEST_BROWSER=/usr/bin/chromium node apps/web/test/display.mjs` | Lulus pada lima ukuran di tabel. Uji akses juga mencakup kasir terbatas dan superadmin di 390 × 844. |

Setelah build, gunakan `POS_RECEIPT_DIR` untuk menyimpan nota pada uji API dan `POS_SCREENSHOT_DIR` untuk render tampilan. Browser menguji penambahan Ayam, penyuntingan Saus dengan pensil, Seblak level 2 dan topping bergambar, Hold, pemulihan setelah berganti tema dan membuka ulang tab, lalu pembayaran tunai. [Nota Klasik](bukti-tampilan/modern/nota-klasik.png) berasal dari panel pesanan dan [nota Modern](bukti-tampilan/modern/nota-modern.png) dari tombol Bayar di bar ringkas. Pemeriksaan mencatat dua transaksi Rp32.000 dalam satu sif dan stok tiap produk turun dari 10 ke 8.

### Render lokal Fase 3

Chromium menggunakan respons simulasi dan ilustrasi produk untuk tabel berikut. Tes memeriksa posisi tombol tengah, panel notifikasi, dialog submenu, gulir katalog dan pesanan, perubahan total setelah diskon serta pemulihan isi pesanan setelah berpindah ke Servis.

| Layar | Kasir | Mode gelap | Pesanan | Servis | Pengaturan |
| --- | --- | --- | --- | --- | --- |
| HP tegak 390 × 844 | [Kasir](bukti-tampilan/modern/kasir-modern-390x844.png) | [Gelap](bukti-tampilan/modern/kasir-modern-gelap-390x844.png) | [Rincian](bukti-tampilan/modern/pesanan-modern-390x844.png) | [Servis](bukti-tampilan/modern/servis-modern-390x844.png) | [Tampilan](bukti-tampilan/modern/tampilan-modern-390x844.png) |
| HP mendatar 844 × 390 | [Kasir](bukti-tampilan/modern/kasir-modern-844x390.png) | [Gelap](bukti-tampilan/modern/kasir-modern-gelap-844x390.png) | Panel kanan | [Servis](bukti-tampilan/modern/servis-modern-844x390.png) | [Tampilan](bukti-tampilan/modern/tampilan-modern-844x390.png) |
| Tablet tegak 768 × 1024 | [Kasir](bukti-tampilan/modern/kasir-modern-768x1024.png) | [Gelap](bukti-tampilan/modern/kasir-modern-gelap-768x1024.png) | [Rincian](bukti-tampilan/modern/pesanan-modern-768x1024.png) | [Servis](bukti-tampilan/modern/servis-modern-768x1024.png) | [Tampilan](bukti-tampilan/modern/tampilan-modern-768x1024.png) |
| Tablet mendatar 1024 × 768 | [Kasir](bukti-tampilan/modern/kasir-modern-1024x768.png) | [Gelap](bukti-tampilan/modern/kasir-modern-gelap-1024x768.png) | Panel kanan | [Servis](bukti-tampilan/modern/servis-modern-1024x768.png) | [Tampilan](bukti-tampilan/modern/tampilan-modern-1024x768.png) |
| Desktop 1440 × 900 | [Kasir](bukti-tampilan/modern/kasir-modern-1440x900.png) | [Gelap](bukti-tampilan/modern/kasir-modern-gelap-1440x900.png) | Panel kanan | [Servis](bukti-tampilan/modern/servis-modern-1440x900.png) | [Tampilan](bukti-tampilan/modern/tampilan-modern-1440x900.png) |

Skrip tampilan juga lulus dengan daftar ukuran diganti sementara di luar repo menjadi 320 × 640, 360 × 800, 640 × 360, 667 × 375, 1024 × 1366 dan 1280 × 720. Perangkat fisik dan Safari belum diuji. Tidak ada merge atau deploy.

### Tindak lanjut CI Fase 3

[CI pertama](https://github.com/garulangit/dikabari-pos-next/actions/runs/52210967941) gagal saat tes simulasi respons hilang menunggu tombol Periksa status pembayaran setelah reload. Tes laporan berikutnya membaca laba Rp18.000, belum termasuk Rp8.500 dari penjualan uji. Di tes lama, pencarian teks “belum pasti” juga cocok dengan judul yang muncul sebelum penyimpanan draf dan pengiriman pembayaran selesai. Temuan ini memungkinkan reload terlalu dini. Tes sekarang menunggu pesan khusus setelah respons terputus dan memeriksa bahwa API lokal sudah mengembalikan HTTP 200 sebelum respons dibuang. Pemeriksaan nota Rp12.000 dan laba Rp26.500 tetap berlaku. Perubahan terbatas pada tes dan catatan ini.
