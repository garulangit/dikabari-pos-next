import { Icon } from "../lib/Appearance";
import { rp } from "../lib/api";
export function Home({ plan }: { plan: string }) {
  return (
    <div className="home">
      <section>
        <p className="font-semibold tracking-widest text-sm accent">
          DIKABARI POS
        </p>
        <h1>
          Jualan lancar,
          <br />
          stok terpantau.
        </h1>
        <p className="muted text-lg max-w-lg">
          Catat transaksi tunai dan QRIS, kelola sif, serta lacak pekerjaan
          servis dari satu tempat.
        </p>
        <div className="row my-6">
          <a className="primary btn" href="/register">
            Daftarkan usaha →
          </a>
          <a className="btn" href="/login">
            Masuk
          </a>
        </div>
        <small>{plan}</small>
      </section>
      <aside className="preview">
        <div className="card">
          <div className="row justify-between">
            <b>Kedai Sore</b>
            <small>Contoh pesanan</small>
          </div>
          {[
            ["Kopi susu", 15000],
            ["Roti bakar", 10000],
          ].map(([item, n], i) => (
            <div className="row" key={item}>
              <span className="tile-icon">
                <Icon name={i ? "roti" : "kopi"} />
              </span>
              <div className="grow">
                <b>{item}</b>
                <br />
                <small>1 porsi</small>
              </div>
              {rp(+n)}
            </div>
          ))}
          <div className="row justify-between border-t border-dashed pt-3">
            Total <b className="text-xl">{rp(25000)}</b>
          </div>
          <div className="notice text-center font-semibold">
            ✓ Pembayaran tercatat
          </div>
        </div>
      </aside>
    </div>
  );
}
export function Legal() {
  return (
    <article className="card max-w-xl mx-auto">
      <small>Draf untuk peninjauan staging</small>
      {location.pathname === "/privasi" ? (
        <>
          <h1>Privasi</h1>
          <p>
            Usaha menyimpan identitas akun, transaksi, nomor pelanggan, catatan
            dan foto servis untuk operasional serta rekonsiliasi. Data diproses
            melalui Cloudflare dan Supabase. Draf pesanan tersimpan terenkripsi
            pada perangkat.
          </p>
          <p>
            Jaga kerahasiaan tautan pelacakan dan persetujuan. Hubungi pemilik
            usaha untuk koreksi data. Jangan gunakan data pelanggan asli di
            staging.
          </p>
        </>
      ) : (
        <>
          <h1>Ketentuan penggunaan</h1>
          <p>
            Pengguna bertanggung jawab menjaga akses akun, mencocokkan saldo sif
            dan memeriksa dana QRIS secara manual. Pembayaran membutuhkan
            koneksi internet. Periksa riwayat jika respons hilang.
          </p>
          <p>
            Pengelola mengaktifkan trial dan langganan secara manual. Gunakan
            lingkungan staging hanya untuk pengujian.
          </p>
        </>
      )}
      <a className="btn" href="/">
        Kembali
      </a>
    </article>
  );
}
