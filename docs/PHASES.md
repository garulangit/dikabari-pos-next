# Fase Rebuild DIKABARI POS (Cloudflare + Supabase)

Status: 🧪 diuji lokal, perlu verifikasi staging dan audit lead · ⬜ belum · 🔄 jalan · ✅ lolos audit lead

- 🧪 Fase 1 — Fondasi: monorepo, CI, API health, web shell + tema + PWA,
  kontrak shared, koneksi DB staging.
- 🧪 Fase 2 — Auth & merchant: register + approval, login, peran,
  merchant scope, audit log.
- 🧪 Fase 3 — Katalog & stok: produk/varian/tambahan, foto R2, stok.
- 🧪 Fase 4 — Kasir: terminal, draf, pembayaran idempoten tunai/QRIS,
  struk, sif/rekonsiliasi.
- 🧪 Fase 5 — Laporan & langganan: laporan/CSV, langganan + trial,
  panel superadmin.
- 🧪 Fase 6 — Servis: tiket, foto privat, nota QR, tracking publik,
  persetujuan biaya, DP/pelunasan, garansi.
- 🧪 Fase 7 — Pengerasan: Turnstile, rate limit, backup, uji beban,
  daftar periksa go-live.

Lihat [bukti dan batas pengujian](AUDIT-LOG.md) dan [prosedur staging](STAGING.md).
Fase 1 menggunakan emulator Hyperdrive untuk pengujian akhir. Koneksi ke
Supabase staging dan pemeriksaan perangkat fisik menunggu lead. Penanda
lolos audit lead hanya diberikan sesudah review.

## Tampilan setelah rebuild

Branch `ui/redesign-tema` menambahkan dua tata letak dan mode warna independen.
Layar React mengikuti acuan Laravel pada revisi `19d8ecb`. Lihat
[pemetaan per halaman dan batas verifikasi](UI-PORT-MAPPING.md) serta
[keputusan tampilan](DESIGN.md). Pengujian lokal mencakup tiga lebar
layar dan kedua mode warna. Review lead dan verifikasi perangkat fisik
masih terbuka. Tidak ada perubahan status staging atau produksi.

## Pengaturan Tampilan · Fase 2

- 🧪 `feat/tampilan` dari `feat/varian-submenu` pada `d5dff69c78f9fb06333d55e5f3c39855bc017e65`. Tema Klasik/Modern, mode katalog dan warna tersimpan per perangkat. Kerangka Modern sudah dapat dipakai. [Bukti lokal dan hasil uji](AUDIT-LOG.md#fase-2-tema-klasik-dan-kerangka-modern) siap untuk ditinjau pemilik.
- ⬜ Fase 3 belum dimulai. Tampilan final navigasi Modern, tab Kasir/Servis dan bar pesanan khusus menunggu arahan pemilik.
