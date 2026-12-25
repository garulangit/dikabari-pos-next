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
