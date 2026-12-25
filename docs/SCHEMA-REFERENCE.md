# Referensi Skema Database (sudah live, jangan dibuat ulang)

Supabase project `pos-prod` (Singapore), 17 tabel hasil migrasi Laravel
aplikasi lama. Ini ringkasan untuk orientasi; definisi persisnya ada di
migrasi repo lama `pos-dikabari` (`database/migrations/`) dan harus
dibaca dari sana sebelum menulis query.

Tabel inti: `platforms` (1 baris konfigurasi platform), `merchants`,
`users` (username, peran owner/kasir/superadmin, approval), `products`
(katalog/varian/tambahan), `shifts`, `sales`, `sale_items`,
`stock_movements`, `audit_logs`, `password_reset_tokens`,
`merchants.qris_image` (gambar QRIS statis privat).

Modul servis: `repair_customers`, `repair_technicians`,
`repair_tickets`, `repair_events`, `repair_quote_history`,
`repair_deposits`.

Laravel internal: `migrations`, `cache`, `cache_locks`, `jobs`,
`job_batches`, `failed_jobs` — abaikan, jangan dipakai aplikasi baru
(kecuali `migrations` sebagai catatan).

Aturan: semua tabel bisnis terikat `merchant_id`; uang integer rupiah;
timestamp UTC, tampilan Asia/Jakarta; nilai transaksi snapshot
immutable. Perubahan skema hanya migrasi aditif bernomor di
`packages/db/migrations/`, dilaporkan ke lead.
