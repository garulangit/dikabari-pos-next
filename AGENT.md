# AGENT.md — DIKABARI POS Rebuild (Cloudflare Family + Supabase)

Kamu adalah agen coding (Codex) untuk rebuild DIKABARI POS. Baca file ini
sampai selesai sebelum menulis kode apa pun. Aturan di file ini mengikat;
kalau ada konflik dengan permintaan sesaat, file ini menang kecuali pemilik
repo (Bos) menyatakan sebaliknya secara eksplisit.

## 1. Tujuan

Membangun ulang DIKABARI POS (aplikasi kasir web multi-usaha: kuliner, toko,
bengkel/servis) menjadi aplikasi yang berjalan **murni di Cloudflare family
+ Supabase**, tanpa server/VPS yang harus menyala:

- Frontend React (Vite, SPA + PWA) di **Cloudflare Pages**
- API **Hono** di **Cloudflare Workers**
- Database **Supabase Postgres** yang SUDAH ADA (lihat §4) lewat
  **Hyperdrive**
- File (foto produk, foto servis, gambar QRIS) di **Cloudflare R2**
- Captcha register/login: **Turnstile**
- Tugas terjadwal: **Cron Trigger** Workers

Aplikasi lama (Laravel) tetap live di `pos.dikabari.my.id` selama rebuild
dan menjadi **sumber kebenaran perilaku**. Domain produksi hanya ditukar
setelah pemilik mengetes staging baru dan memberi persetujuan eksplisit.

## 2. Sumber kebenaran (wajib dibaca sebelum coding)

1. Repo lama: `garulangit/pos-dikabari` (Laravel 13, branch `main`).
   Baca untuk aturan bisnis: auth username + approval superadmin, peran
   owner/kasir/superadmin, katalog/varian/tambahan/stok, kasir tunai +
   QRIS manual, idempotensi pembayaran, draf pesanan, sif/rekonsiliasi,
   struk 58/80mm + WhatsApp, laporan/laba kotor/CSV, langganan manual
   Rp35.000/bulan + trial 14 hari, modul servis (tiket, foto penerimaan
   privat, nota QR, tracking publik, persetujuan biaya, DP/pelunasan,
   garansi), PWA.
   Dokumentasi pentingnya: `README.md`, `docs/PROJECT_CONTEXT.md`,
   `docs/RELEASE-1.0.2.md`, `CHANGELOG.md`.
2. Skema database: `docs/SCHEMA-REFERENCE.md` di paket ini. Skema itu
   **sudah live** di Supabase produksi. Kamu TIDAK membuat skema baru.
3. File ini (`AGENT.md`).

Kalau perilaku repo lama dan tebakanmu berbeda, repo lama menang. Kalau
repo lama punya bug yang jelas, catat di laporan, jangan diam-diam
"memperbaiki" dengan mengubah perilaku bisnis.

## 3. Stack terkunci (jangan diganti tanpa persetujuan pemilik)

- TypeScript di semua lapisan, `strict: true`.
- API: Hono di Cloudflare Workers. Validasi input: Zod.
- Frontend: React + Vite (SPA), Tailwind CSS, PWA (manifest + service
  worker; transaksi tetap butuh koneksi, tidak offline penuh).
- Database access: driver Postgres yang kompatibel Workers lewat
  Hyperdrive (mis. `postgres.js` atau `pg` dengan `nodejs_compat`).
  Query berparameter selalu; tidak ada string SQL dari input pengguna.
- Auth: milik aplikasi sendiri (username + password hash + approval
  superadmin), session token acak tersimpan hash-nya di database,
  cookie HttpOnly + Secure + SameSite=Lax. **Jangan** pakai Supabase Auth.
- File: R2 binding, akses file privat hanya lewat API yang memeriksa
  kepemilikan merchant.
- Package manager: npm, workspaces. Node 24.
- Dilarang menambah dependensi baru tanpa menyebutkannya di laporan fase
  (nama, alasan, ukuran). Dilarang framework lain (Next.js, Express,
  Elysia, ORM berat) — Hono + React adalah keputusan pemilik.

## 4. Database (sudah ada, jangan dibuat ulang)

- Supabase project `pos-prod` (ref `oivqzqewiivgdaoghlps`, region
  Singapore), org `dikabari`. Skema 17 tabel hasil migrasi Laravel,
  ringkasannya di `docs/SCHEMA-REFERENCE.md`.
- **Kamu tidak punya dan tidak boleh meminta kredensial produksi.**
  Pengembangan dan pengujian memakai database staging terpisah yang
  disiapkan pemilik/lead. Connection string hanya lewat secret
  (`wrangler secret`) / Hyperdrive binding, tidak pernah di repo.
- Perubahan skema: hanya lewat file migrasi SQL bernomor di
  `packages/db/migrations/` + dicatat di laporan. Migrasi harus aditif
  dan bisa di-rollback. Dilarang mengubah/menghapus kolom yang dipakai
  aplikasi Laravel yang sedang live.
- Semua tabel bisnis terikat `merchant_id`. Setiap query WAJIB menyaring
  merchant dari session, bukan dari parameter klien. Ini aturan keamanan
  nomor satu: kebocoran antar-merchant = kegagalan fase.
- Uang disimpan sebagai integer rupiah (ikuti skema lama). Zona waktu
  bisnis Asia/Jakarta; timestamp database UTC.

## 5. Struktur repo (monorepo)

```text
apps/
  web/            React + Vite SPA (Cloudflare Pages)
    src/
      routes/     halaman per peran (owner, kasir, superadmin, publik)
      components/
      lib/        klien API, format rupiah/tanggal, PWA
  api/            Hono Worker
    src/
      index.ts    entry + routing
      middleware/ auth session, merchant scope, error handler
      routes/     auth, catalog, cashier, shifts, reports, service, admin
      lib/        db, password, session, r2, audit
packages/
  shared/         tipe + skema Zod bersama web/api (kontrak API)
  db/             migrasi SQL + catatan skema
docs/
  SCHEMA-REFERENCE.md
  PHASES.md       daftar fase + status
.github/workflows/ci.yml   cek saja: typecheck, lint, test, build
AGENT.md          file ini
README.md
```

Kontrak API tinggal di `packages/shared`: setiap endpoint punya skema
request/response Zod di sana, dipakai web dan api. Format error seragam:
`{ "error": { "code": "...", "message": "..." } }`.

## 6. Environment

| | Staging (uji) | Produksi |
|---|---|---|
| Web | `next-pos.dikabari.my.id` (Pages) | `pos.dikabari.my.id` |
| API | `api-next-pos.dikabari.my.id` (Workers) | `api-pos.dikabari.my.id` |
| Database | Supabase staging terpisah | Supabase `pos-prod` |
| R2 | bucket staging | bucket produksi |
| Secret | `wrangler secret --env staging` | terpisah, hanya lead/pemilik |

- `wrangler.jsonc` di `apps/api` sudah disiapkan dengan env `staging`
  dan `production`. Jangan menaruh secret/connection string di file ini.
- Deploy produksi BUKAN tugasmu. Kamu deploy staging saja, itu pun
  setelah fase lolos audit lead. Merge ke `main` hanya oleh lead setelah
  pemilik mengetes staging.

## 7. Aturan kerja (mengikat)

1. Satu fase = satu branch `fase/<nomor>-<nama>` dari `main` terbaru.
   Jangan pernah commit langsung ke `main`. Jangan force-push.
2. Commit kecil dan jelas. Push branch, laporkan **SHA lengkap** +
   ringkasan diff + bukti tes (perintah + hasil), bukan klaim "berhasil".
3. Dilarang menyentuh: repo `pos-dikabari` lama, database produksi,
   DNS/domain, akun Cloudflare/Supabase pemilik.
4. Dilarang menghapus file/fitur tanpa menyebutkannya di laporan.
5. Setiap endpoint: auth + merchant scope + validasi Zod + audit log
   untuk aksi penting (ikuti pola `audit_logs` lama).
6. Pembayaran kasir WAJIB idempoten: klien mengirim kunci idempotensi,
   server menyimpan permintaan sebelum memproses, respons hilang bisa
   dicek statusnya — persis perilaku v1.0.2 lama. Ini bagian paling
   rawan; uji dengan simulasi request ganda dan respons hilang.
7. Harga/nilai transaksi adalah snapshot immutable; penyesuaian hanya
   lewat mekanisme resmi yang ada di aplikasi lama.
8. UI: Bahasa Indonesia, mobile-first (kasir di HP/tablet), mode kasir
   minimalis layar penuh, tema Terang/Gelap/Ikuti sistem, tombol sentuh
   minimal 48px. Ikuti perilaku UI v1.0.2, bukan mengarang ulang.
9. Tes: unit untuk logika uang/stok/idempotensi, integrasi API untuk
   auth + merchant scope. CI harus hijau sebelum lapor selesai.
10. Kalau ragu soal aturan bisnis, berhenti dan tulis pertanyaan di
    laporan fase; jangan menebak aturan uang.

## 8. Urutan fase

Detail dan status di `docs/PHASES.md`. Ringkasnya:

- **Fase 1 — Fondasi:** monorepo jalan, CI hijau, API health, web shell
  + tema + PWA dasar, kontrak shared, koneksi database staging.
- **Fase 2 — Auth & merchant:** register username + approval superadmin,
  login/logout, peran owner/kasir/superadmin, merchant scope, audit log.
- **Fase 3 — Katalog & stok:** produk/varian/tambahan, foto ke R2,
  stok + stock movements.
- **Fase 4 — Kasir:** terminal, draf pesanan, pembayaran tunai + QRIS
  manual idempoten, struk, sif/rekonsiliasi.
- **Fase 5 — Laporan & langganan:** laporan/laba kotor/CSV, langganan
  manual + trial, panel superadmin.
- **Fase 6 — Servis:** tiket, foto privat, nota QR, tracking publik,
  persetujuan biaya, DP/pelunasan, garansi.
- **Fase 7 — Pengerasan:** Turnstile, rate limit, backup terjadwal,
  uji beban ringan, daftar periksa go-live.

Satu fase selesai = branch ter-push + SHA + CI hijau + bukti tes +
laporan singkat (yang dikerjakan, yang belum, risiko, dependensi baru).
Fase berikutnya mulai hanya setelah lead menyatakan fase sebelumnya
lolos audit.

## 9. Definisi selesai (per fase)

- [ ] Kode di branch fase, ter-push, SHA lengkap dilaporkan
- [ ] `npm run typecheck`, `npm run lint`, `npm test`, build web+api lolos
- [ ] Bukti tes alur utama fase (bukan hanya unit) dilampirkan
- [ ] Tidak ada secret di repo, tidak ada dependensi baru tak dilaporkan
- [ ] `docs/PHASES.md` diperbarui statusnya
- [ ] Laporan fase: dikerjakan / belum / risiko / pertanyaan
