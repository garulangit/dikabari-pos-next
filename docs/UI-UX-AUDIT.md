# Audit UI/UX DIKABARI POS — 25 Des 2026

Metode: render lokal (mock API data fiktif, Playwright chromium headless),
screenshot matriks tema/mode/perangkat di `docs/screenshots/`, kritik
mandiri 2 putaran, cek typecheck/lint/build.

## Temuan & status
| Prioritas | Temuan | Status |
|---|---|---|
| P1 | Logo terpotong rail di HP (z-index) | Diperbaiki: header z-30 |
| P1 | Ikon gambar tangan tidak seragam | Diganti Phosphor satu set (MIT, inline SVG) |
| P2 | Transisi kaku, rasa tekan datar | Spring cubic-bezier(.32,.72,0,1), press scale .96, reduced-motion dihormati |
| P2 | Angka rupiah tidak tabular | font-variant-numeric tabular-nums di KPI/total |
| P2 | Fokus input kurang jelas | Ring aksen + border aksen |
| P3 | Tab Tema 2 datar | Terangkat: shadow + translateY saat aktif |
| P3 | Tipografi generik | Stack sistem ala Apple (-apple-system/SF Pro fallback) |

## Scorecard (1-10, subjektif beralasan; objektif: build/test)
| Aspek | Before | After | Alasan |
|---|---|---|---|
| Visual quality | 6 | 8 | Ikon seragam, hierarki dashboard bento |
| Brand identity | 7 | 8 | Hijau konsisten, logo mepet kiri |
| Typography | 6 | 8 | Stack sistem + tabular |
| Layout | 6 | 8 | Panel berkelompok, Dashboard atas |
| Navigation | 6 | 8 | Dua tema berfungsi HP/desktop |
| Mobile usability | 6 | 8 | Rail sempit, tab bawah, target ≥48px |
| Desktop usability | 7 | 8 | Sidebar 248px ala referensi |
| Cashier workflow | 7 | 9 | Klik langsung, badge jumlah, nota popup |
| Dark mode | 7 | 8 | Totally dark + aksen garis |
| Accessibility | 6 | 7 | Fokus terlihat, reduced-motion; audit axe penuh belum |
| Consistency | 6 | 8 | Satu set ikon Phosphor |
| Performance | 8 | 8 | Bundle web ~129KB gzip, tanpa dependensi baru |

Belum teruji: axe-core/Lighthouse formal, 9 ukuran layar penuh,
role kasir/superadmin visual, printer fisik, data katalog ribuan item.

## Putaran responsive rebuild (screenshot user 25 Des 14:50 WIB)
Regression case: sidebar desktop permanen kecil di HP, dashboard padat,
nama terlaris 1 huruf/baris, rupiah pecah, kartu kosong tinggi.
Perbaikan: ≤1049px Tema 1 navigasi bawah (bukan sidebar), bento 2 kolom
hero/chart/donut/top span 2, nominal nowrap, rank minmax(0,1fr), nav
bawah muat 7 menu tanpa scroll (flex 1 1 0, label .6rem/.52rem di 320px),
katalog HP nama full-width, kasir line-clamp 2 + placeholder 84px,
token --danger/--warn, primary:disabled terbaca, radio/checkbox 24px,
fieldset/legend bergaya, hover primary terlihat.
Bukti: cek otomatis 15 viewport (320–1920 + 980) × 2 tema × 7 menu,
scrollWidth tidak pernah melebihi innerWidth; screenshot di
docs/screenshots/. Skor mobile direvisi jujur: 8 hanya untuk dashboard/
kasir/katalog HP sesudah putaran ini; platform/landing/tracking belum
terverifikasi visual, axe/Lighthouse formal belum, fokus modal belum.
CSS strata append-only (±150 baris tertimpa) tercatat sebagai utang P1.
