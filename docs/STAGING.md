# Serah terima staging

Hanya untuk lead setelah meninjau branch dan hasil Actions pada SHA yang sama.
Tidak ada deployment otomatis. Remote tujuan awalnya kosong. Jangan
mengasumsikan ada main, jangan menggabungkan atau menukar domain dari sini.

## 1. Data dan akses

1. Gunakan proyek Supabase staging terpisah dengan data sintetis dan skema Laravel yang sudah tersedia. Batalkan bila proyek atau endpoint belum dipastikan staging. Jangan memakai DB produksi atau menyalin data pelanggan. Cocokkan tipe, constraint, nilai default, indeks parsial dan nama kolom dengan migrasi Laravel pada SHA di log. Waktu di database UTC. Pastikan platforms id 1 dan superadmin uji aktif ber-hash bcrypt dengan merchant_id kosong tersedia. Tidak ada bootstrap admin pada Worker.
2. Cadangkan staging dan uji pemulihan di lingkungan terisolasi. Dari peran migrasi staging terapkan hanya packages/db/migrations/001_sessions.sql lalu 002_payment_requests.sql sekali. Periksa akses sesudah migrasi. Tabel baru ber-RLS tanpa akses klien. Peran server tepercaya perlu hak tabel, sequence dan kebijakan RLS yang sesuai atau kepemilikan tabel. Verifikasi anon dan authenticated Supabase tidak dapat membaca atau menulis data privat langsung. Jangan memberikan kredensial DB ke Pages.
3. Hubungkan Hyperdrive khusus staging ke PostgreSQL staging, TLS dan verifikasi sertifikat aktif, caching query mati. Periksa transaksi, lock, cursor dan kolom sistem xmin. Isi ID staging di salinan lokal konfigurasi Wrangler, jangan simpan connection string di checkout. Tidak perlu menyentuh blok produksi.
4. Siapkan dua bucket R2 privat terpisah untuk FILES dan BACKUPS sesuai nama konfigurasi. Nonaktifkan akses publik. Gunakan media uji, tipe MIME yang benar dan kunci yang sama dengan DB. API mengenali jalur baru merchant/jenis/token serta jalur lama products, repairs, logos dan qris diikuti ID merchant dan UUID file. Verifikasi foto, QRIS dan logo per tenant sebelum uji kasir.
5. Konfigurasikan Turnstile untuk host Pages staging, binding MAIL Cloudflare Email Service dengan pengirim terverifikasi MAIL_FROM di vars staging, dan namespace limiter unik per lingkungan. Gunakan Workers dengan batas CPU yang mendukung bcrypt dan cron. Tinjau route custom_domain dalam kit bersama pengelola domain. Deployment dapat mengubah pemetaan host. Hanya lanjut pada host staging yang telah diotorisasi, tanpa perubahan domain produksi.

## 2. Build dan rilis oleh lead

Dari apps/api masukkan secret secara interaktif lewat Wrangler. Gunakan
DRAFT_SECRET acak minimal 32 karakter dan BACKUP_KEY acak 32 byte
dalam format 64 digit heksadesimal. Simpan riwayat kunci cadangan di vault
terpisah. Rotasi kunci draf memutus akses ke pesanan tersimpan.

```sh
npx wrangler secret put TURNSTILE_SECRET --env staging
npx wrangler secret put DRAFT_SECRET --env staging
npx wrangler secret put BACKUP_KEY --env staging
npx wrangler deploy --env staging --dry-run
```

Periksa output binding dan WEB_ORIGIN secara manual. Dari akar repo, setelah
persetujuan staging, jalankan `npm run deploy:staging -w apps/api`.
Periksa GET /api/health di api-next-pos.dikabari.my.id. Hasil harus
menunjukkan staging, tarif dan hari trial yang benar.

Pada **Pages staging**, gunakan Node 24, root monorepo, perintah
`npm ci && npm run build -w apps/web` dan keluaran apps/web/dist.
Set VITE_API_ORIGIN ke https://api-next-pos.dikabari.my.id tanpa garis
miring akhir dan VITE_TURNSTILE_SITE_KEY ke site key publik staging
sebelum build. Gunakan next-pos.dikabari.my.id dan HTTPS. Periksa CSP di
_headers, cookie host-only, CORS dengan credentials dan fallback SPA pada
jalur dalam. Domain preview acak tidak diizinkan oleh WEB_ORIGIN.
Jangan aktifkan publish otomatis ke produksi.

## 3. Daftar periksa sebelum go-live

- [ ] SHA Actions sama, typecheck/lint/test/build hijau. Cocokkan health dan status binding dengan staging. Periksa log tanpa payload, token, PII atau tautan privat.
- [ ] Uji Turnstile salah/valid, IP rate limit, cookie dan email pemulihan sekali pakai. Coba dua usaha, tiga peran, approval, expiry, suspend/resume dan akun nonaktif. Pastikan akses file dan laporan ditolak lintas usaha.
- [ ] Uji katalog besar, SKU, pemindai, stok dipesan, layar HP/tablet, multi-tab, tema, instalasi dan update PWA. Pastikan draf akun lain tidak terbuka. Putus jaringan sesudah bayar, cek status, cocokkan stok, laporan, retur dan laci.
- [ ] Uji QRIS manual dengan data simulasi, penerima yang benar, foto, nota QR, pelacakan, penawaran kedaluwarsa, DP beda metode, pelunasan sisa nol, garansi, WhatsApp, printer fisik 58/80 mm dan CSV.
- [ ] Bandingkan snapshot harga, HPP, rekap per metode dan tanggal WIB dengan Laravel. Ukur waktu respons dan memori per rentang laporan dan antrean servis pada volume target. Audit keamanan, kebijakan retensi, privasi, ketentuan dan izin pemilik terpisah.
- [ ] Periksa cron, dekripsi, pemulihan terisolasi, backup native Supabase dan prosedur rollback. Verifikasi biaya dan limit CPU, durasi transaksi Hyperdrive, subrequest dan kapasitas R2.

## 4. Cadangan dan rollback

Cron 18.00 UTC (01.00 WIB) membuat ekspor logis konsisten dalam transaksi
read-only repeatable read, lalu menyalin media privat yang direferensikan.
Bucket BACKUPS memuat prefiks lingkungan/waktu-UUID, potongan JSONL per
tabel dan merchant serta files/. Hanya prefiks dengan manifest.json lengkap
yang dapat dipakai. Pantau kegagalan dan usia manifest setiap hari.
Jadwalkan retensi lewat kebijakan bucket setelah uji pemulihan. Cadangan
ini tidak menggantikan PITR, struktur tabel, role dan sequence Supabase.
Sesi, token reset sementara, draf perangkat dan tabel internal Laravel
tidak dipulihkan.

Di lingkungan terisolasi dekripsi manifest dan semua part yang terdaftar
dengan AES-256-GCM. Setiap objek berisi IV 12 byte disusul ciphertext dan
tag 16 byte. AAD adalah UTF-8 nama objek lengkap termasuk prefiks.
Hentikan pemulihan bila satu tag tidak valid atau part hilang. Gunakan
skema staging identik yang kosong. Muat JSONL dengan FK terurut dari
platforms, merchants, users, products, shifts, sales, sale_items,
stock_movements, repair_customers, repair_technicians, repair_tickets,
repair_events, repair_quote_history, repair_deposits, audit_logs dan
pos_payment_requests. Sinkronkan sequence dan kembalikan media tanpa
prefiks files/. Verifikasi jumlah, FK, harga, laba, saldo, login dan file.
Uji lokal hanya memvalidasi manifest serta sampel dekripsi, belum restore
operasional. Ekspor besar bisa melampaui batas Worker.

Untuk rollback staging hentikan penulisan, cocokkan semua pembayaran yang
belum pasti, ekspor perubahan, lalu pulihkan versi Worker dan Pages sebelumnya.
Biarkan tabel aditif sampai proses rekonsiliasi selesai. Bila telah disetujui
lead, pilihan rollback SQL tertera di komentar migrasi, urutan 002 lalu 001.
Penghapusan tabel baru menghilangkan payload replay dan sesi. Jangan
menimpa transaksi baru dengan snapshot lama.
