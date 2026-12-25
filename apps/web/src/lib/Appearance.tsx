import { useEffect, useState } from "react";

const paths: Record<string, string> = {
  favorit: "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
  label: "M3 3h9l10 10-9 9L3 12Z M8 8h.1",
  penuh: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  tas: "M4 7h16l1 14H3zM8 9V6a4 4 0 0 1 8 0v3",
  kopi: "M3 4h14v8a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 6h2a3 3 0 0 1 0 6h-2M2 21h18",
  roti: "M5 20V11C-5 1 29 1 19 11v9zM8 9h.1M13 13h.1",
  Kasir:
    "M3 9h18l-2-6H5L3 9v2a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9M5 14v7h14v-7M10 21v-5h4v5",
  Sif: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  Riwayat: "M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l-3 3",
  Servis: "M14 10a6 6 0 0 1 7-8l-4 4 2 2 4-4a6 6 0 0 1-7 8L6 22l-4-4z",
  Katalog: "M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 5l9 5",
  Dashboard: "M3 3v18h18M8 16v-5m5 5V5m5 11V8",
  Akun: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 5 0 0 1 16 0v2z",
  Platform: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  Keluar: "M10 3H4v18h6M9 12h12m-5-5 5 5-5 5",
  terang:
    "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  gelap: "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
  cek: "M4 12l5 5L20 6",
};
export function Icon({ name }: { name: string }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Mode() {
  const [theme, set] = useState(() => localStorage.theme);
  const [system, follow] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches,
  );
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
      <Icon name={next} />
    </button>
  );
}
export function Layout() {
  const [layout, set] = useState(document.documentElement.dataset.layout);
  return (
    <section className="card themes">
      <h2>Tema tampilan</h2>
      <div className="choices">
        {["side", "tabs"].map((key, i) => (
          <button
            key={key}
            aria-pressed={layout === key}
            onClick={() => {
              localStorage.posLayout = key;
              document.documentElement.dataset.layout = key;
              set(key);
            }}
          >
            <span aria-hidden="true" className={"mini " + key}>
              <i />
              <b />
              <b />
              <b />
              <b />
              <em />
            </span>
            <span>
              {i ? "Tab tengah" : "Panel kiri"}
              {layout === key && <Icon name="cek" />}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
