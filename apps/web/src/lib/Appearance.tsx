import { useEffect, useState } from "react";

import { Glyph } from "./Glyph";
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
      <Glyph name={dark ? "sun" : "moon"} />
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
              if (key === "tabs")
                document
                  .querySelector(".sidebar [aria-current]")
                  ?.scrollIntoView({ block: "nearest", inline: "center" });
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
              {layout === key && <Glyph name="check" />}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
