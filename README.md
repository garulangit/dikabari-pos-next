# pos-dikabari-cf

Rebuild DIKABARI POS di Cloudflare family + Supabase:
React/Vite (Pages) + Hono (Workers) + Supabase Postgres (Hyperdrive) + R2.

Mulai dari `AGENT.md`. Aplikasi Laravel lama di repo `pos-dikabari`
tetap live selama rebuild dan menjadi sumber kebenaran perilaku.

## Menjalankan dengan data fiktif

Gunakan Node 24 dan npm di Linux sebagai pengguna non-root. Dari akar monorepo
jalankan `npm ci`. Di dua terminal terpisah jalankan `npm run demo` dan
`npm run dev:web`. Gunakan localhost port 5173, dengan API di 127.0.0.1
port 8787 melalui proksi Vite. Pastikan GET /api/health menjawab
`ok: true` dan `env: local`. Port dan asal harus cocok agar cookie aman.

Demo membangun bundel Worker secara lokal, membuat cluster PostgreSQL
sekali pakai dan memakai Miniflare tanpa akun cloud. Berkas mode 0600
di direktori sementara berisi kata sandi acak untuk username admin.
Lokasinya ditampilkan di terminal. Jangan menyalin nilai ke log atau chat.
Daftarkan toko fiktif lewat /register, setujui trial dari akun admin
lalu masuk sebagai pemilik. Gunakan profil peramban terpisah untuk kasir.
Tutup dengan Ctrl+C. Restart demo setelah perubahan API. Data, kunci draf
dan unggahan demo tidak dipakai ulang. Jangan masukkan data asli.
Turnstile, rate limiter cloud, email keluar dan cron tidak diaktifkan di demo.

## Verifikasi

```sh
npm run typecheck
npm run lint
npm test
npm run build
POS_TEST_BROWSER="$(command -v chromium)" npm test -w apps/api -- --reporter=verbose
npm audit
```

Tetapkan POS_TEST_BROWSER ke executable Chrome atau Chromium yang ada.
Tanpa variabel tersebut tes browser dan workerd tidak dijalankan. Build API
hanya melakukan dry-run. Semua fixture di apps/api/test hanya untuk
cluster sementara. Jangan jalankan fixture terhadap Supabase.

- [Audit dan batas pengujian](docs/AUDIT-LOG.md)
- [Fase](docs/PHASES.md)
- [Runbook staging dan daftar periksa](docs/STAGING.md)
