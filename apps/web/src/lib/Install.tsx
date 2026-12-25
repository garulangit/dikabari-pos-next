import { useState, useEffect } from "react";
type Prompt = Event & { prompt: () => Promise<void> };
export function Install() {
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
    <div className="row">
      {prompt ? (
        <button
          onClick={async () => {
            await prompt.prompt();
            set(undefined);
          }}
        >
          Pasang aplikasi
        </button>
      ) : (
        <details>
          <summary>Panduan pemasangan</summary>Di Safari iOS pilih Bagikan →
          Tambah ke Layar Utama. Di Chrome pilih menu → Instal aplikasi.
          Pembayaran memerlukan koneksi.
        </details>
      )}
      {update && (
        <button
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
          Perbarui aplikasi
        </button>
      )}
    </div>
  );
}
