import { useRegisterLayout, useViewMode } from "./view";
import { useEffect, useState } from "react";

import { Glyph } from "./Glyph";
export function Mode() {
  const [theme, set] = useState(() => localStorage.theme);
  const [system, follow] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const change = () => follow(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  const dark = theme === "dark" || (theme !== "light" && system);
  const next = dark ? "terang" : "gelap";
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  return (
    <button
      aria-label={"Mode " + next}
      onClick={() => {
        const preference = dark ? "light" : "dark";
        localStorage.theme = preference;
        set(preference);
      }}
    >
      <Glyph name={dark ? "sun" : "moon"} />
    </button>
  );
}
export function Layout() {
  const { layout, preference, setLayout } = useRegisterLayout();
  const [view, setView] = useViewMode();
  return (
    <section className="card display-settings">
      <div>
        <h2>Susunan kasir</h2>
        <p className="muted">Pilihan otomatis tersimpan di perangkat ini.</p>
      </div>
      <div className="display-choices" role="group" aria-label="Susunan kasir">
        {(
          [
            ["bottom", "Menu di bawah", "Pesanan di bawah katalog"],
            ["columns", "Dua kolom", "Pesanan di kanan katalog"],
          ] as const
        ).map(([key, label, hint]) => (
          <button
            key={key}
            type="button"
            aria-pressed={preference === key}
            aria-label={label}
            onClick={() => setLayout(key)}
          >
            <span aria-hidden="true" className={"preview " + key}>
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <b />
            </span>
            <strong>{label}</strong>
            <small>{hint}</small>
          </button>
        ))}
      </div>
      {layout !== preference && (
        <p role="status" className="notice">
          Dua kolom tersimpan. Saat layar sempit, pesanan tetap di bawah. Coba putar perangkat ke
          posisi mendatar.
        </p>
      )}
      <div>
        <h2>Tampilan katalog</h2>
        <p className="muted">Berlaku di Kasir, Produk dan Stok.</p>
      </div>
      <div className="display-choices" role="group" aria-label="Tampilan katalog">
        {(["Kotak", "Baris"] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={view === mode}
            onClick={() => setView(mode)}
          >
            <Glyph name={mode === "Kotak" ? "layout-grid" : "list"} size={18} />
            {mode}
          </button>
        ))}
      </div>
    </section>
  );
}
