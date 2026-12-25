import { useState } from "react";
import { Mode } from "../lib/Appearance";
import { Brand } from "../lib/Shell";
import { Glyph } from "../lib/Glyph";
import { rp } from "../lib/api";
const features = [
  [
    "coffee",
    "Sesuai selera pelanggan",
    "Atur ukuran, tingkat gula, es, dan topping beserta tambahan harganya.",
  ],
  [
    "qr-code",
    "Tunai atau QRIS",
    "Hitung kembalian otomatis. Untuk QRIS, kasir memeriksa pembayaran di aplikasi penyedia sebelum mencatatnya.",
  ],
  [
    "receipt-text",
    "Struk cetak dan digital",
    "Cetak struk 58 atau 80 mm, atau bagikan rincian pesanan melalui WhatsApp.",
  ],
  [
    "boxes",
    "Stok per produk",
    "Stok berkurang saat penjualan selesai. Lihat produk yang hampir habis dan telusuri perubahannya.",
  ],
  [
    "users",
    "Sif dan akses kasir",
    "Beri setiap kasir akun sendiri. Saat tutup sif, cocokkan uang laci dengan catatan penjualan.",
  ],
  [
    "chart-no-axes-combined",
    "Laporan untuk pemilik",
    "Lihat menu terlaris, omzet, dan laba kotor per periode. Unduh data dalam format CSV.",
  ],
] as const;
const faq = [
  [
    "Apakah perlu membeli perangkat kasir?",
    "Buka aplikasi di peramban ponsel, tablet, atau komputer. Jika peramban mendukungnya, pilih Tambahkan ke layar utama untuk memasang aplikasi. Printer hanya diperlukan jika Anda ingin mencetak struk.",
  ],
  [
    "Bisakah kasir bekerja tanpa internet?",
    "Koneksi internet aktif diperlukan untuk menyimpan transaksi. Jika koneksi terputus saat membayar, periksa riwayat transaksi sebelum mencoba lagi.",
  ],
  [
    "Apakah pembayaran QRIS terdeteksi otomatis?",
    "Kasir perlu memastikan pembayaran masuk di aplikasi penyedia QRIS lalu mengonfirmasinya di DIKABARI POS.",
  ],
  [
    "Apa yang terjadi saat masa aktif berakhir?",
    "Penjualan dan laporan akan terkunci. Pemilik dapat masuk ke Pengaturan untuk melihat ID usaha dan menghubungi pengelola untuk perpanjangan.",
  ],
  [
    "Siapa yang bisa melihat harga modal?",
    "Hanya pemilik usaha yang dapat melihat harga modal dan laporan laba kotor. Kasir memiliki akses ke penjualan, struk, serta sifnya sendiri.",
  ],
];
const sections = [
  ["fitur", "Fitur"],
  ["harga", "Harga"],
  ["pertanyaan", "Tanya jawab"],
];
export function Home({ price, trial }: { price?: number; trial?: number }) {
  const [menu, show] = useState(false),
    [preview, select] = useState("pos");
  const links = sections.map(([id, title]) => (
    <a key={id} href={"#" + id} onClick={() => show(false)}>
      {title}
    </a>
  ));
  return (
    <div className="landing" id="utama">
      <header>
        <nav aria-label="Navigasi utama">
          <a href="#utama">
            <Brand />
          </a>
          <div className="site-links">{links}</div>
          <div className="row">
            <a href="/login">Masuk</a>
            <a className="btn primary register" href="/register">
              Daftar usaha <Glyph name="arrow-up-right" size={16} />
            </a>
            <Mode />
            <button
              className="hamburger"
              aria-label="Menu"
              aria-expanded={menu}
              onClick={() => show(!menu)}
            >
              <Glyph name="menu" size={24} />
            </button>
          </div>
        </nav>
        {menu && (
          <nav aria-label="Bagian halaman" className="site-dropdown">
            {links}
          </nav>
        )}
      </header>
      <section className="hero">
        <div className="relative mx-auto max-w-6xl">
          <img
            className="absolute top-20 left-[4%] w-[15%] -rotate-12 hidden lg:block"
            src="/previews/cup.svg"
            alt=""
          />
          <img
            className="absolute right-[3%] top-32 w-[16%] rotate-12 hidden lg:block"
            src="/previews/bread.svg"
            alt=""
          />
          <span className="hero-tag">
            <Glyph name="store" size={16} /> Aplikasi kasir untuk UMKM kuliner
          </span>
          <h1>
            Kasir simpel.
            <br />
            <span className="relative accent">
              Bisnis terkendali.
              <svg
                aria-hidden="true"
                className="absolute -bottom-4 right-2 w-[57%]"
                viewBox="0 0 380 20"
                fill="var(--underline)"
              >
                <path d="M3 14C85 -1 277 -6 373 12L376 16C265 7 99 9 4 20Q-1 19 3 14Z" />
              </svg>
            </span>
          </h1>
          <p className="mx-auto mt-8 max-w-xl text-base font-medium leading-relaxed muted sm:text-lg">
            Catat pesanan, pantau stok, dan lihat laba kotor dari satu aplikasi.
            Cocok untuk gerai minuman, kedai kopi, dan kafe kecil.
          </p>
          <div className="row justify-center mt-7">
            <a className="btn primary" href="/register">
              {trial ? "Coba gratis " + trial + " hari" : "Daftar usaha"}{" "}
              <Glyph name="arrow-right" />
            </a>
            <a className="btn" href="#harga">
              Lihat harga
            </a>
          </div>
          <div className="mx-auto mt-11 max-w-5xl sm:mt-14">
            <div className="site-preview">
              <img
                width="1932"
                height="1210"
                alt={
                  preview === "pos"
                    ? "Kasir Kedai Sore dengan daftar produk, pesanan, dan total belanja"
                    : "Dasbor penjualan Kedai Sore dengan omzet, produk terlaris, dan stok menipis"
                }
                src={"/previews/" + preview + ".webp"}
              />
            </div>
            <div className="mt-6 flex justify-center gap-1.5">
              <button
                aria-pressed={preview === "pos"}
                onClick={() => select("pos")}
              >
                <Glyph name="shopping-bag" size={16} />
                Kasir
              </button>
              <button
                aria-pressed={preview === "dashboard"}
                onClick={() => select("dashboard")}
              >
                <Glyph name="chart-column" size={16} />
                Dasbor
              </button>
            </div>
            <p className="mt-2 text-xs muted">
              Tampilan aplikasi dengan data contoh.
            </p>
          </div>
        </div>
      </section>
      <section
        id="fitur"
        className="mx-auto max-w-6xl px-6 py-20 md:px-10 md:py-28"
      >
        <h2 className="max-w-xl">Dari pesanan pertama sampai tutup kasir.</h2>
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([icon, name, description]) => (
            <div key={icon}>
              <span className="auth-icon mb-4">
                <Glyph name={icon} size={24} />
              </span>
              <h3>{name}</h3>
              <p className="mt-2 leading-relaxed muted">{description}</p>
            </div>
          ))}
        </div>
      </section>
      <section id="harga" className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="flex flex-col justify-between gap-8 rounded-3xl px-6 py-10 sm:p-14 md:flex-row md:items-center">
          <div className="max-w-md">
            <h2>Satu paket untuk usaha Anda.</h2>
            <p className="mt-4 text-base leading-relaxed">
              Semua fitur untuk satu gerai.{" "}
              {trial ? "Coba gratis " + trial + " hari. " : ""}Aktivasi dan
              perpanjangan dilakukan lewat pengelola DIKABARI.
            </p>
          </div>
          <div>
            <p>
              <b className="text-4xl font-extrabold tracking-tight">
                {price === undefined ? "—" : rp(price)}
              </b>{" "}
              / bulan
            </p>
            <a href="/register" className="btn mt-5 w-full">
              Daftar usaha <Glyph name="arrow-right" size={16} />
            </a>
          </div>
        </div>
      </section>
      <section
        id="pertanyaan"
        className="mx-auto max-w-3xl px-5 py-20 md:py-28"
      >
        <h2 className="mb-7">Pertanyaan umum</h2>
        {faq.map(([question, answer]) => (
          <details key={question}>
            <summary>
              {question}
              <Glyph name="plus" />
            </summary>
            <p className="pb-6 pr-6 text-[15px] leading-relaxed muted">
              {answer}
            </p>
          </details>
        ))}
      </section>
      <footer>
        <Brand />
        <div className="row">
          <a href="/privasi">Kebijakan privasi</a>
          <a href="/ketentuan">Ketentuan layanan</a>
        </div>
      </footer>
    </div>
  );
}
export function Legal() {
  return (
    <article className="legal-copy">
      <h1>
        {location.pathname === "/privasi"
          ? "Kebijakan privasi"
          : "Ketentuan layanan"}
      </h1>
      <p className="draft">Draf untuk peninjauan staging</p>
      {location.pathname === "/privasi" ? (
        <>
          <h2>Data yang digunakan</h2>
          <p>
            DIKABARI POS menyimpan data yang Anda masukkan — akun, produk,
            transaksi, stok, serta catatan dan foto servis — supaya usaha Anda
            bisa berjalan dan laporan Anda akurat. Data usaha Anda hanya bisa
            diakses oleh akun Anda dan kasir yang Anda beri izin; kami tidak
            menjual data Anda ke pihak lain. Pesanan yang belum selesai
            tersimpan aman di perangkat Anda, jadi tidak hilang bila aplikasi
            tertutup.
          </p>
          <h2>Akses dan permintaan data</h2>
          <p>
            Jaga kerahasiaan kata sandi dan tautan pelacakan servis Anda. Bila ada data yang keliru atau ingin dihapus, hubungi pengelola DIKABARI POS.
          </p>
        </>
      ) : (
        <>
          <h2>Penggunaan akun</h2>
          <p>
            Pengguna bertanggung jawab menjaga akses akun, mencocokkan saldo sif
            dan memeriksa dana QRIS secara manual. Pembayaran membutuhkan
            koneksi internet. Periksa riwayat jika respons hilang.
          </p>
          <h2>Pembayaran dan langganan</h2>
          <p>
            Pengelola mengaktifkan trial dan langganan secara manual. Gunakan
            lingkungan staging hanya untuk pengujian.
          </p>
        </>
      )}
      <a className="btn" href="/">
        Kembali ke beranda
      </a>
    </article>
  );
}
