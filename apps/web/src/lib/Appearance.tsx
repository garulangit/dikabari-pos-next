import { useLayoutEffect } from "react";
import { useColorMode, useShellTheme, useViewMode } from "./view";
import { Glyph } from "./Glyph";

export function Mode() {
  const [color, setColor] = useColorMode();
  const dark = color === "dark";
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = color;
  }, [color]);
  return (
    <button
      aria-label={dark ? "Mode terang" : "Mode gelap"}
      onClick={() => setColor(dark ? "light" : "dark")}
    >
      <Glyph name={dark ? "sun" : "moon"} />
    </button>
  );
}

export function Layout() {
  const [theme, setTheme] = useShellTheme();
  const [view, setView] = useViewMode();
  const [color, setColor] = useColorMode();
  return (
    <section className="card display-settings">
      <div>
        <h2>Tema</h2>
        <p className="muted">Pilihan tersimpan di perangkat ini.</p>
      </div>
      <div className="display-choices" role="group" aria-label="Tema">
        {(
          [
            ["classic", "Klasik", "Menu di kiri"],
            ["modern", "Modern", "Menu di bawah"],
          ] as const
        ).map(([key, label, hint]) => (
          <button
            key={key}
            type="button"
            aria-pressed={theme === key}
            aria-label={label}
            onClick={() => setTheme(key)}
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
            <strong>
              {label}
              {theme === key && <Glyph name="check" size={16} />}
            </strong>
            <small>{hint}</small>
          </button>
        ))}
      </div>
      <div>
        <h2>Mode katalog</h2>
        <p className="muted">Berlaku di Kasir, Produk dan Stok.</p>
      </div>
      <div className="display-choices" role="group" aria-label="Mode katalog">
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
      <h2>Mode warna</h2>
      <div className="display-choices" role="group" aria-label="Mode warna">
        {(["light", "dark"] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={color === mode}
            onClick={() => setColor(mode)}
          >
            <Glyph name={mode === "light" ? "sun" : "moon"} size={18} />
            {mode === "light" ? "Terang" : "Gelap"}
          </button>
        ))}
      </div>
    </section>
  );
}
