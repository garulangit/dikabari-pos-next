import { useEffect, useRef, useState, type ReactNode } from "react";
import * as s from "@pos/shared";
import { call, date } from "./api";
import { Action } from "./ui";
import { Mode } from "./Appearance";
import { Notifications } from "./Notifications";
import { Glyph, type GlyphName } from "./Glyph";

export function Brand() {
  return (
    <span className="brand">
      <img width="34" height="34" src="/favicon.svg" alt="" />
      DIKABARI<b>POS</b>
    </span>
  );
}
const links: Record<string, [string, GlyphName]> = {
  Dashboard: ["Dashboard", "layout-dashboard"],
  Kasir: ["Kasir", "monitor-smartphone"],
  Riwayat: ["Transaksi", "receipt-text"],
  Sif: ["Sif kasir", "clock-3"],
  Katalog: ["Produk", "package"],
  Stok: ["Stok", "boxes"],
  Laporan: ["Laporan", "chart-no-axes-combined"],
  Servis: ["Servis", "wrench"],
  Platform: ["Kelola usaha", "store"],
  Akun: ["Pengaturan", "settings"],
};
export function Shell({
  u,
  page,
  go,
  connection,
  children,
}: {
  u: s.User;
  page: string;
  go: (page: string) => void;
  connection: string;
  children: ReactNode;
}) {
  const owner = u.role === "owner";
  const tabs =
    u.role === "superadmin"
      ? ["Platform"]
      : !u.enabled
        ? []
        : [
            ...(owner ? ["Dashboard"] : []),
            "Kasir",
            "Riwayat",
            "Sif",
            ...(owner ? ["Katalog", "Stok", "Laporan"] : []),
            ...(u.repairs_enabled ? ["Servis"] : []),
          ];
  tabs.push("Akun");
  const label = (id: string) =>
    id === "Katalog" && u.repairs_enabled ? "Produk & Jasa" : links[id][0];
  const [open, toggle] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => {
    toggle(false);
    trigger.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [open]);
  useEffect(() => {
    const alignActive = () => {
      if (document.documentElement.dataset.layout !== "tabs") return;
      const active = document.querySelector<HTMLElement>(
        ".sidebar [aria-current]",
      );
      const nav = active?.parentElement;
      if (active && nav)
        nav.scrollLeft =
          active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
    };
    alignActive();
    window.addEventListener("resize", alignActive);
    return () => window.removeEventListener("resize", alignActive);
  }, [page]);
  useEffect(() => {
    let x0 = 0, y0 = 0, drag = false;
    const root = document.documentElement;
    const start = (e: TouchEvent) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; drag = x0 < (root.dataset.open === "true" ? 260 : 48); };
    const move = (e: TouchEvent) => {
      if (!drag) return;
      const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
      if (Math.abs(dy) > Math.abs(dx) + 30) return;
      const base = root.dataset.open === "true" ? 260 : 48;
      const w = Math.max(48, Math.min(260, base + dx));
      root.style.setProperty("--sidebar-w", w + "px");
      root.dataset.dragging = "true";
    };
    const end = (e: TouchEvent) => {
      if (!drag) return;
      const dx = e.changedTouches[0].clientX - x0;
      const base = root.dataset.open === "true" ? 260 : 48;
      toggle(base + dx > 166);
      root.style.removeProperty("--sidebar-w");
      delete root.dataset.dragging;
      drag = false;
    };
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", end, { passive: true });
    return () => { window.removeEventListener("touchstart", start); window.removeEventListener("touchmove", move); window.removeEventListener("touchend", end); };
  }, []);
  const navigate = (id: string) => {
    go(id);
    toggle(false);
    window.scrollTo(0, 0);
  };
  const status =
    connection === "Server tidak terhubung"
      ? "Terputus"
      : connection === "Memeriksa koneksi…"
        ? "Memeriksa…"
        : "Terhubung";
  return (
    <div className="workspace" data-open={open} data-page={page} ref={(el) => { document.documentElement.dataset.open = String(open); void el; }}>
      {open && (
        <button
          className="scrim no-print"
          aria-label="Tutup panel"
          onClick={close}
        />
      )}
      <aside id="sidebar" className="sidebar no-print">
        <div className="brand-row">
          <Brand />
          <button onClick={close} aria-label="Tutup menu">
            <span aria-hidden="true" style={{fontSize:"1.4rem",lineHeight:1}}>‹</span>
          </button>
        </div>
        <div className="shop">
          <Glyph name="store" />
          <div>
            <b>{u.business || "DIKABARI"}</b>
            <small>
              {owner
                ? "Pemilik"
                : u.role === "cashier"
                  ? "Kasir"
                  : "Superadmin"}
            </small>
          </div>
        </div>
        <nav aria-label="Menu utama">
          {tabs.map((id) => (
            <button
              key={id}
              aria-label={label(id)}
              title={label(id)}
              data-menu={id}
              aria-current={id === page ? "page" : undefined}
              onClick={() => navigate(id)}
            >
              <Glyph name={links[id][1]} />
              <span>{label(id)}</span>
            </button>
          ))}
        </nav>
        <div className="logout">
          {u.role !== "superadmin" && u.until && (
            <small>
              {u.enabled ? "Aktif hingga" : "Akses berakhir"}{" "}
              <b>{date(u.until)}</b>
            </small>
          )}
          <Action
            run={async () => {
              await call(s.logout, {});
              location.replace("/login");
            }}
          >
            <Glyph name="log-out" /> Keluar
          </Action>
        </div>
      </aside>
      <header className="topbar no-print">
        <button
          ref={trigger}
          className="menu-toggle"
          aria-controls="sidebar"
          aria-label="Buka menu"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          <Glyph name="menu" size={24} />
        </button>
        <h1>{label(page)}</h1>
        <span
          role="status"
          className="connection"
          data-online={status === "Terhubung"}
          title={status}
        >
          <span>{status}</span>
        </span>
        <Notifications />
        <Mode />
        <button
          className="profile"
          onClick={() => navigate("Akun")}
          aria-label="Pengaturan akun"
        >
          <b>{u.name.slice(0, 1).toUpperCase()}</b>
          <span>{u.name}</span>
        </button>
      </header>
      <div className="content stack">{children}</div>
    </div>
  );
}
