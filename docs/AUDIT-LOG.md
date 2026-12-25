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
