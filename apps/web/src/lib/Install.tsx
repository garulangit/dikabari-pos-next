import { Glyph } from "./Glyph";
import { useState, useEffect, useRef } from "react";
type Prompt = Event & { prompt: () => Promise<void> };
export function Install() {
  const guide = useRef<HTMLDialogElement>(null);
  const [prompt, set] = useState<Prompt>(),
    [update, ready] = useState<ServiceWorker>();
  useEffect(() => {
    const install = (e: Event) => {
      e.preventDefault();
      set(e as Prompt);
    };
    window.addEventListener("beforeinstallprompt", install);
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          if (reg.waiting) ready(reg.waiting);
          reg.onupdatefound = () => {
            const next = reg.installing;
            if (next)
              next.onstatechange = () => {
                if (
                  next.state === "installed" &&
                  navigator.serviceWorker.controller
                )
                  ready(next);
              };
          };
        })
        .catch(() => console.warn("Pemasangan PWA tidak tersedia"));
    }
    return () => window.removeEventListener("beforeinstallprompt", install);
  }, []);
  return (
    <div className="install-app no-print">
      {prompt ? (
        <button
          onClick={async () => {
            await prompt.prompt();
            set(undefined);
          }}
        >
          <Glyph name="download" />
          Pasang aplikasi
        </button>
      ) : (
        <>
          <button onClick={() => guide.current?.showModal()}>
            <Glyph name="download" /> Pasang aplikasi
          </button>
          <dialog ref={guide} aria-labelledby="install-title">
            <div className="card">
              <h2 id="install-title">Pasang DIKABARI POS</h2>
              <section>
                <h3 className="row">
                  <Glyph name="share" size={16} /> iPhone dan iPad
                </h3>
                <p>
                  Buka halaman ini di Safari. Ketuk <strong>Bagikan</strong>,
                  pilih <strong>Tambah ke Layar Utama</strong>, lalu{" "}
                  <strong>Tambah</strong>.
                </p>
              </section>
              <section>
                <h3 className="row">
                  <Glyph name="download" size={16} /> Android dan komputer
                </h3>
                <p>
                  Buka menu Chrome atau Edge dan pilih{" "}
                  <strong>Instal aplikasi</strong> atau{" "}
                  <strong>Tambahkan ke layar utama</strong>. Jika pilihan itu
                  tidak muncul, periksa apakah aplikasi sudah terpasang.
                </p>
              </section>
              <p className="border-t pt-3">
                Pembayaran tetap memerlukan koneksi ke server.
              </p>
              <button
                className="primary"
                onClick={() => guide.current?.close()}
              >
                Tutup
              </button>
            </div>
          </dialog>
        </>
      )}
      {update && (
        <aside className="card update-install" role="status">
          <h2>Pembaruan tersedia</h2>
          <p>
            Simpan perubahan dan selesaikan pembayaran sebelum memuat ulang
            halaman.
          </p>
          <div className="row">
            <button
              className="primary"
              onClick={() => {
                if (
                  confirm(
                    "Selesaikan pesanan dan periksa pembayaran dahulu. Muat ulang sekarang?",
                  )
                ) {
                  navigator.serviceWorker.addEventListener(
                    "controllerchange",
                    () => location.reload(),
                    { once: true },
                  );
                  update.postMessage("activate");
                }
              }}
            >
              Perbarui sekarang
            </button>
            <button onClick={() => ready(undefined)}>Nanti</button>
          </div>
        </aside>
      )}
    </div>
  );
}
