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

## Navigasi Modern · Fase 3

- 🧪 `fase/3-navigasi-modern` dari `feat/tampilan` pada `cd6d4d5f3fe3025aab3b9b5d34bbb16c039611bb`. Tombol Kasir di tengah, tab Kasir/Servis sesuai izin, bar pesanan saat layar tegak dan dua kolom saat mendatar. [Hasil uji dan bukti layar](AUDIT-LOG.md#fase-3-navigasi-modern) siap untuk ditinjau pemilik. Belum merge atau deploy.

## Fase 8 · Stabilisasi ONLINE, tahap paket 01

🧪 Branch lokal `fase/8-stabilisasi-tes-ci` dari `main` pada
`e5f47a9862e96b209ec0bbf3f3490b7ad331147d`. Menunggu CI pada SHA
kandidat dan audit lead. Staging, pilot dan produksi belum diuji.

| Uji | Hasil awal | Verifikasi lokal setelah koreksi tes |
| --- | --- | --- |
| T01 | 18/18 tanpa browser. Dengan Chromium 18/20, gagal pada struk dan pemulihan mode Baris. | 18/18 tanpa browser, 21/21 dengan Chromium (17 API dan 4 web). Satu tes browser baru menolak struk dengan total atau status salah. |
| T02 | Profil simulasi tidak memenuhi kontrak `me`. Skrip berhenti di 390×844. | Profil kosong 360×800 membuka Modern. Klasik, Baris dan Gelap bertahan setelah disimpan dan dimuat ulang. Lima ukuran asli lulus. Struk Rp12.000 dan Rp32.000 berstatus LUNAS. |

Dari akar repo gunakan Node 24, PostgreSQL sementara dan Chromium sebagai
pengguna biasa. Jalankan skrip tampilan terpisah dari hitungan Vitest.

```sh
set -eu
npm ci
npm run typecheck
npm run lint
env -u POS_TEST_BROWSER npm test
VITE_API_ORIGIN="" npm run build
POS_TEST_BROWSER="$(command -v chromium)"
test -x "$POS_TEST_BROWSER"
export POS_TEST_BROWSER
TZ=UTC npm test
TZ=UTC node apps/web/test/display.mjs
```

CI memeriksa bundel lokal setelah build dan mencatat SHA serta checksum.
Tidak ada perubahan aplikasi, skema atau dependensi. Audit lengkap masih
melaporkan tiga temuan tinggi dan satu sedang pada dependensi pengembangan.
Enam temuan P1 dari paket tetap terbuka. Tahap 02 menunggu persetujuan lead.

## Autopilot V2 · Tahap 02 (fase/9-autopilot-v2)

Dasar main 9efdec12018dccd82706eb24121abe82869ec292. Tahap 01 sudah masuk
main, [CI 53328328764](https://github.com/garulangit/dikabari-pos-next/actions/runs/53328328764)
lulus pada branch sebelumnya. Instruksi V2 pemilik mengizinkan push per tahap.

- P1-01 hanya membatasi diskon positif. P1-02 menolak tabrakan nama pada
  produk tertaut. Nama yang terlanjur bentrok perlu ditinjau pemilik.
- P1-06 memakai migrasi aditif 012 sebelum klien baru. Permintaan kasir
  terdaftar sebelum bayar, lalu klien mengonfirmasi penerimaan struk. Jika
  jaringan terputus, cek status dengan kunci asal. Konfirmasi tutup sif membawa
  daftar peringatan persis ke sif berikutnya. Hanya pemilik yang bisa menutup
  pemeriksaan manual. Jangan tutup tanpa struk jika dana belum cocok.
  Penutupan tanpa struk mengunci kunci lama, tidak mengubah kas atau stok.
  Klien lama yang belum mendaftar tidak tercakup secara retroaktif.
- Input nominal menampilkan titik ribuan, nilai form tetap digit rupiah.
  Uji lokal mencakup paste, data awal, respons hilang, isolasi toko, izin
  dan replay. Tidak mengubah DB bersama atau menerbitkan aplikasi.

## Autopilot V2 · Tahap 03

Kandidat v1.1.1, belum deploy. P1-03 memeriksa sisa DP sebelum/sesudah
pelunasan. P1-04 menguji dua persetujuan langsung bersamaan, revisi dan
pelepasan stok. P1-05 menguji edit catatan, penolakan pelanggan, larangan
melewati persetujuan dan tautan versi aktif. Kedaluwarsa tautan 72 jam
serta penggantian melalui revisi baru tetap berlaku. Penawaran awal langsung
tetap mewakili persetujuan di tempat. Revisi alur tautan wajib memakai tautan.

## Autopilot V2 · Tahap 04

Kandidat v1.2.0. Migrasi aditif 013, satu sesi Stock Opname terbuka per
usaha, hak stok. Simpan hitungan tanpa mutasi. Saat penutupan server
memeriksa revisi, saldo, mutasi, modal dan reservasi, lalu mencatat selisih
serta petugas dalam satu transaksi. Bila stok bergerak saat dihitung,
batalkan sesi dan hitung ulang. Nilai selisih bersih memakai modal awal.
Riwayat menampilkan maksimal 100 sesi terbaru.

Dashboard memakai hari kalender WIB termasuk hari ini untuk rentang tujuh
hari. Ringkasan memakai waktu tutup opname. Profil mempertahankan alamat
menu Akun dan pengaturan lama. Perubahan logo serta satu dari enam warna
dibatasi ke pemilik usaha aktif. Status pembayaran punya warna tersendiri.

Verifikasi lokal mencakup PostgreSQL sementara, Worker, Chromium dengan
API lokal, dan lima ukuran viewport dengan data simulasi. Tangkapan layar
terang dan gelap disimpan sebagai bukti terpisah. Belum diuji di staging.
