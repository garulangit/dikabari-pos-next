# Perbaikan UI/UX — putaran 25 Des 2026

Skill/referensi: ui-ux-pro-max + impeccable (dipakai Codex di branch ini),
Phosphor Icons (phosphoricons.com, MIT — SVG inline, tanpa dependensi),
prinsip Apple Design Emil Kowalski (animasi fluid, tipografi sistem,
rasa tekan), ui-skills.com sebagai katalog. Detail riset di laporan lead.

Perubahan: ikon Phosphor satu set (navigasi, kasir, lonceng, matahari/bulan),
spring transition + press effect, tabular numbers, fokus input beraksen,
tab aktif terangkat, header di atas rail (logo tidak terpotong),
reduced-motion. Keputusan user dipertahankan: Dashboard atas + awal owner,
Tema1 panel kiri (HP rail sempit), Keluar di Akun, Tema2 tab bawah HP,
klik menu langsung default, badge/warna item terpilih, nota popup,
notifikasi lonceng, dark totally dark, ikon matahari/bulan.

## Responsive rebuild 25 Des (putaran 2)
Tema 1 di ≤1049px: navigasi bawah muat semua menu, bukan sidebar
permanen/rail. Dashboard bento HP 2 kolom, hero/chart/donut/terlaris
lebar penuh, rupiah nowrap tabular, nama produk tidak 1 huruf/baris.
Katalog HP: nama full-width. Kasir HP: nama maks 2 baris. Token
semantik danger/warn; tombol utama disabled tetap terbaca. Matriks
audit: docs/UI-AUDIT-MATRIX.md.
