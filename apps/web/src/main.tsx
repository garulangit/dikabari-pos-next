import { Mode } from "./lib/Appearance";
import { Home, Legal } from "./routes/Home";
import { Install } from "./lib/Install";
import { Notifications } from "./lib/Notifications";
import { Portal } from "./routes/Portal";
import { Login, Workspace, Recovery } from "./routes/Account";
import { call, Failure } from "./lib/api";
import { me } from "@pos/shared";
import { useLoad } from "./lib/ui";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ping, rp } from "./lib/api";
import "./style.css";
document.documentElement.dataset.layout =
  localStorage.posLayout === "tabs" ? "tabs" : "side";
function App() {
  const user = useLoad(() =>
    call(me, {}).catch((e) => {
      if (e instanceof Failure && e.status === 401) return null;
      throw e;
    }),
  );
  const [info, setInfo] = useState("Memeriksa koneksi…");
  const [online, setOnline] = useState<boolean | null>(null);
  const [title, setTitle] = useState("");
  useEffect(() => {
    const check = () =>
      ping()
        .then((p) => {
          setOnline(true);
          setInfo(
            `${rp(p.monthly_price)}/bulan · Uji coba ${p.trial_days} hari`,
          );
        })
        .catch(() => {
          setOnline(false);
          setInfo("Server tidak terhubung");
        });
    check();
    const timer = setInterval(check, 60000);
    return () => clearInterval(timer);
  }, []);
  return (
    <>
      <header>
        <strong className="row brand">
          <img className="size-9 rounded-lg" src="/icons/192.png" alt="" />
          DIKABARI <b>POS</b>
        </strong>
        {user.data && <h1 className="header-title">{title}</h1>}
        <span className="row header-right">
          {user.data && (
            <>
              <span className="conn" role="status">
                <i className={online ? "on" : "off"} aria-hidden="true" />
                <span className="conn-text">
                  {online === null
                    ? "Memeriksa…"
                    : online
                      ? "Terhubung"
                      : "Terputus"}
                </span>
              </span>
              <span className="avatar" aria-hidden="true">
                {user.data.name.trim().charAt(0).toUpperCase() || "?"}
              </span>
              <strong className="header-name">{user.data.name}</strong>
            </>
          )}
          <Notifications />
          <Mode />
        </span>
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
          <Workspace u={user.data} onPage={setTitle} />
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
