import { Mode } from "./lib/Appearance";
import { Home, Legal } from "./routes/Home";
import { Brand } from "./lib/Shell";
import { Portal } from "./routes/Portal";
import { Login, Workspace, Recovery } from "./routes/Account";
import { call, Failure } from "./lib/api";
import { heartbeat, me } from "@pos/shared";
import { useLoad, Loading } from "./lib/ui";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ping, rp } from "./lib/api";
import "./style.css";
import "./display.css";
import "./register.css";
document.documentElement.dataset.layout = "side";
document.addEventListener("invalid", (e) => {
  const el = e.target as HTMLInputElement;
  el.setCustomValidity(
    el.validity.valueMissing ? "Wajib diisi." :
    el.validity.patternMismatch ? "Formatnya belum sesuai. Periksa kembali." :
    el.validity.tooShort ? "Terlalu pendek, tambahkan karakter." :
    el.validity.rangeUnderflow ? "Nilainya terlalu kecil." :
    el.validity.typeMismatch ? "Formatnya belum benar." : "Periksa kembali isian ini.",
  );
}, true);
document.addEventListener("input", (e) => (e.target as HTMLInputElement).setCustomValidity?.(""), true);
function App() {
  const user = useLoad(() =>
    call(me, {}).catch((e) => {
      if (e instanceof Failure && e.status === 401) return null;
      throw e;
    }),
  );
  const [plan, setPlan] = useState<Awaited<ReturnType<typeof ping>>>();
  const [info, setInfo] = useState("Memeriksa koneksi…");
  useEffect(() => {
    const check = () =>
      ping()
        .then((p) => {
          setPlan(p);
          setInfo(
            `${rp(p.monthly_price)}/bulan · Uji coba ${p.trial_days} hari`,
          );
        })
        .catch(() => {
          setPlan(undefined);
          setInfo("Server tidak terhubung");
        });
    check();
    const timer = setInterval(check, 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!user.data || !user.data.merchant_id) return;
    const beat = () => {
      if (document.visibilityState === "visible")
        call(heartbeat, {}).catch(() => undefined);
    };
    beat();
    const timer = setInterval(beat, 60000);
    return () => clearInterval(timer);
  }, [user.data]);
  const internal =
    !!user.data &&
    !["/privasi", "/ketentuan", "/forgot-password", "/reset-password"].includes(
      location.pathname,
    ) &&
    !location.pathname.startsWith("/cek/") &&
    !location.pathname.startsWith("/servis/");
  const landing = !internal && location.pathname === "/";
  return (
    <>
      {!internal &&
        location.pathname !== "/" &&
        !location.pathname.startsWith("/cek/") &&
    !location.pathname.startsWith("/servis/") && (
          <header className="public-header">
            <a href="/">
              <Brand />
            </a>
            <Mode />
          </header>
        )}
      <main className={internal ? "internal" : "public"}>
        {["/privasi", "/ketentuan"].includes(location.pathname) ? (
          <Legal />
        ) : ["/forgot-password", "/reset-password"].includes(
            location.pathname,
          ) ? (
          <Recovery />
        ) : location.pathname.startsWith("/cek/") ||
          location.pathname.startsWith("/servis/") ? (
          <Portal />
        ) : user.error ? (
          <button onClick={user.refresh}>Coba lagi · {user.error}</button>
        ) : user.data === undefined ? (
          <Loading label="Memuat aplikasi…" />
        ) : user.data ? (
          <Workspace u={user.data} connection={info} />
        ) : location.pathname === "/" ? (
          <Home price={plan?.monthly_price} trial={plan?.trial_days} />
        ) : (
          <Login plan={info} />
        )}
      </main>
      <footer className="row justify-between"><div>© 2026 All rights reserved.<br/>Developed with 💘 by Andhika Febri<br/>POS Dikabari v.1.0.0</div>
        {!landing && (
          <div className="row">
            <a href="/privasi">Privasi</a>
            <a href="/ketentuan">Ketentuan</a>
          </div>
        )}
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
