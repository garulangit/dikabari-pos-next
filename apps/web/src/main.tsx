import { Home, Legal } from "./routes/Home";
import { Install } from "./lib/Install";
import { Portal } from "./routes/Portal";
import { Login, Workspace, Recovery } from "./routes/Account";
import { call, Failure } from "./lib/api";
import { me } from "@pos/shared";
import { useLoad } from "./lib/ui";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ping, rp } from "./lib/api";
import "./style.css";
function App() {
  const user = useLoad(() =>
    call(me, {}).catch((e) => {
      if (e instanceof Failure && e.status === 401) return null;
      throw e;
    }),
  );
  const [theme, setTheme] = useState(localStorage.theme || "system");
  const [info, setInfo] = useState("Memeriksa koneksi…");
  useEffect(() => {
    document.documentElement.dataset.theme = localStorage.theme = theme;
  }, [theme]);
  useEffect(() => {
    const check = () =>
      ping()
        .then((p) =>
          setInfo(
            `${rp(p.monthly_price)}/bulan · Uji coba ${p.trial_days} hari`,
          ),
        )
        .catch(() => setInfo("Server tidak terhubung"));
    check();
    const timer = setInterval(check, 60000);
    return () => clearInterval(timer);
  }, []);
  return (
    <>
      <header>
        <strong className="row">
          <img className="size-9 rounded-lg" src="/icons/192.png" alt="" />
          DIKABARI <b>POS</b>
        </strong>
        <select
          aria-label="Tema"
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
        >
          <option value="system">Ikuti sistem</option>
          <option value="light">Terang</option>
          <option value="dark">Gelap</option>
        </select>
      </header>
      <main>
        {["/privasi", "/ketentuan"].includes(location.pathname) ? (
          <Legal />
        ) : ["/forgot-password", "/reset-password"].includes(
            location.pathname,
          ) ? (
          <Recovery />
        ) : location.pathname.startsWith("/cek/") ? (
          <Portal />
        ) : user.error ? (
          <button onClick={user.refresh}>Coba lagi · {user.error}</button>
        ) : user.data === undefined ? (
          "Memuat…"
        ) : user.data ? (
          <Workspace u={user.data} />
        ) : location.pathname === "/" ? (
          <Home plan={info} />
        ) : (
          <Login />
        )}
      </main>
      <footer className="row justify-between">
        {info}
        <Install />
        <div className="row">
          <a href="/privasi">Privasi</a>
          <a href="/ketentuan">Ketentuan</a>
        </div>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
