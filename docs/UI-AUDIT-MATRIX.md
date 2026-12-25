# Matriks Audit UI — DIKABARI POS (25 Des 2026, responsive rebuild)

Metode: render lokal build Vite + mock API data fiktif ekstrem (omzet
Rp58.416.000, nama produk panjang), Playwright chromium headless,
cek otomatis `scrollWidth <= innerWidth` + elemen keluar viewport pada
15 viewport (320×568 … 1920×1080, termasuk 980 desktop-mode) × 2 tema,
klik semua menu owner; screenshot visual diperiksa manual.
Hasil cek otomatis: tidak ada overflow horizontal dokumen di semua
kombinasi; elemen di luar viewport hanya tombol nav yang memang di
dalam kontainer scroll (sebelum perbaikan putaran 2).

| Halaman | Role | Komponen | Mobile | Tablet | Desktop | Panel kiri | Tab tengah | Light | Dark | Masalah ditemukan | Prioritas | Perbaikan | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Dashboard (Reports) | owner | bento KPI, chart, donut, terlaris, filter tanggal, CSV | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Sidebar desktop permanen di HP; 4 kartu sebaris; nama terlaris 1 huruf/baris; rupiah pecah; kartu kosong tinggi (screenshot user) | P0 | ≤1049px nav bawah; bento 2 kolom hero/chart/donut/top span 2; rank minmax(0,1fr); nominal nowrap tabular | Terverifikasi render 320–1920 | dashboard-side-light-hp, dashboard-320, dashboard-980-desktopmode |
| Kasir (Terminal) | owner/kasir | pencarian, kategori, grid produk, keranjang, bayar, nota popup | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Nama produk 4 baris, placeholder foto raksasa, label nav terakhir di luar layar | P1 | line-clamp 2 nama, placeholder 84px di HP, nav bawah muat semua menu (flex 1 1 0) | Terverifikasi render | kasir-side-light-hp, kasir-tabs-dark-hp |
| Katalog (Catalog) | owner | daftar tabel, edit/stok/arsip, form produk | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Nama produk terjepit kolom sempit di HP | P1 | ≤430px nama full-width, harga+stok sebaris, aksi wrap | Terverifikasi render | katalog-side-light-hp |
| Akun (Account) | semua | pemilih tema, profil, Keluar, ganti sandi, kasir, pengaturan | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Preview tema tidak menggambarkan perilaku HP | P2 | Belum: caption perilaku HP (tercatat) | Render OK, caption terbuka | akun-side-light-hp |
| Servis (Workshop) | owner | daftar tiket, intake, detail, DP | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Belum ditemukan overflow | — | — | Render daftar kosong OK; detail tiket belum di-mock | servis-side-light-hp |
| Sif (Sales) | owner/kasir | buka/tutup sif, rekonsiliasi | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | — | — | Render OK | sif-side-light-hp |
| Riwayat (Sales) | owner/kasir | daftar transaksi, filter, detail | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | — | — | Render OK | riwayat-side-light-hp |
| Platform (Account admin) | superadmin | daftar usaha, persetujuan, tarif, kirim notifikasi | △ | △ | △ | △ | △ | △ | △ | Belum di-mock role superadmin | P2 | — | Belum terverifikasi visual | — |
| Landing/Login/Registrasi (Home/Account) | publik | hero, harga, form auth | △ | △ | △ | — | — | △ | △ | Belum di-screenshot putaran ini | P2 | — | Belum terverifikasi visual | — |
| Tracking servis publik (Portal) | publik | status tiket | △ | △ | △ | — | — | △ | △ | Belum di-mock | P2 | — | Belum terverifikasi visual | — |
| Notifikasi (header) | semua | lonceng, badge, panel | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Tanpa aria-expanded/Escape; unread hanya warna | P1 | Tercatat, belum dikerjakan | Terbuka | dashboard-side-light-hp (badge) |

✓ = diperiksa render; △ = belum. Skor tidak diklaim 9/10: bukti objektif
adalah nol overflow dokumen di 15 viewport × 2 tema × 7 menu dan
screenshot; penilaian subjektif ada di UI-UX-AUDIT.md.
