import { useEffect, useRef, useState, type ReactNode } from "react";
import * as s from "@pos/shared";
import { call, date, rp } from "./api";
import { readHistory, recordHistory, type HistoryEntry } from "./view";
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

type SearchProps = {
  tabs: string[];
  label: (id: string) => string;
  navigate: (id: string, term?: string) => void;
  query: string;
  setQuery: (value: string) => void;
};
function GlobalSearch({ tabs, label, navigate, query, setQuery }: SearchProps) {
  const [open, setOpen] = useState(false);
  const term = query.trim();
  const shop = tabs.includes("Kasir");
  const [result, setResult] = useState<{
    term: string;
    products: s.Product[];
    sales: { id: number; total: number; number: string }[];
    error: boolean;
  }>();
  useEffect(() => {
    if (!shop || !open || term.length < 2) return;
    let active = true;
    setResult(undefined);
    const timer = setTimeout(async () => {
      const [catalog, history] = await Promise.allSettled([
        call(s.catalog, {}),
        call(s.history, { q: term.slice(0, 40) }),
      ]);
      if (!active) return;
      setResult({
        term,
        products:
          catalog.status === "fulfilled"
            ? catalog.value
                .filter(
                  (x) =>
                    x.usage !== "service" &&
                    [x.name, x.sku, x.barcode, x.category]
                      .join(" ")
                      .toLowerCase()
                      .includes(term.toLowerCase()),
                )
                .slice(0, 6)
            : [],
        sales: history.status === "fulfilled" ? history.value.slice(0, 5) : [],
        error: catalog.status === "rejected" || history.status === "rejected",
      });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [term, open, shop]);
  const menus = tabs.filter((id) => label(id).toLowerCase().includes(term.toLowerCase()));
  const ready = !shop
    ? { products: [], sales: [], error: false }
    : result?.term === term
      ? result
      : undefined;
  const jump = (id: string, text?: string) => {
    setOpen(false);
    navigate(id, text);
  };
  return (
    <div
      className="global-search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <Glyph name="search" size={18} />
      <input
        type="search"
        aria-label="Cari produk, transaksi, atau menu"
        placeholder="Cari…"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && open && ready?.products[0])
            jump("Kasir", ready.products[0].name);
        }}
      />
      {open && term.length >= 2 && (
        <div className="search-results" onMouseDown={(e) => e.preventDefault()}>
          {menus.map((id) => (
            <button key={id} onClick={() => jump(id)}>
              <Glyph name="layout-grid" size={16} /> Menu {label(id)}
            </button>
          ))}
          {ready?.products.map((x) => (
            <button key={x.id} onClick={() => jump("Kasir", x.name)}>
              <Glyph name="package" size={16} /> {x.name}{" "}
              <small>
                {rp(x.price)}
                {x.track_stock && " · stok " + (x.stock - x.held)}
              </small>
            </button>
          ))}
          {ready?.sales.map((x) => (
            <button key={x.id} onClick={() => jump("Riwayat", x.number)}>
              <Glyph name="receipt-text" size={16} /> Transaksi {x.number}{" "}
              <small>{rp(x.total)}</small>
            </button>
          ))}
          {!ready ? (
            <p role="status">Mencari…</p>
          ) : ready.error ? (
            <p role="alert">Sebagian hasil gagal dimuat. Periksa koneksi dan coba lagi.</p>
          ) : (
            !menus.length &&
            !ready.products.length &&
            !ready.sales.length && <p className="muted">Tidak ditemukan.</p>
          )}
        </div>
      )}
    </div>
  );
}
function HistoryMenu({ navigate }: { navigate: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<HistoryEntry[]>(readHistory);
  useEffect(() => {
    const on = () => setList(readHistory());
    addEventListener("pos-history", on);
    return () => removeEventListener("pos-history", on);
  }, []);
  return (
    <div className="header-menu">
      <button
        aria-label="Riwayat halaman terakhir"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
      >
        <Glyph name="history" />
      </button>
      {open && (
        <div className="search-results">
          {list.length ? (
            list.map((x) => (
              <button
                key={x.page + x.at}
                onMouseDown={() => {
                  navigate(x.page);
                  setOpen(false);
                }}
              >
                <Glyph name="history" size={16} /> {x.label}
                <small>
                  {new Date(x.at).toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </small>
              </button>
            ))
          ) : (
            <p className="muted">Belum ada riwayat.</p>
          )}
        </div>
      )}
    </div>
  );
}
export function Shell({
  u,
  page,
  go,
  query,
  setQuery,
  connection,
  children,
}: {
  u: s.User;
  page: string;
  go: SearchProps["navigate"];
  query: string;
  setQuery: SearchProps["setQuery"];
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
            ...(u.permissions.dashboard ? ["Dashboard"] : []),
            "Kasir",
            "Riwayat",
            "Sif",
            ...(u.permissions.katalog ? ["Katalog"] : []),
            ...(u.permissions.stok ? ["Stok"] : []),
            ...(u.permissions.laporan ? ["Laporan"] : []),
            ...(u.repairs_enabled && u.permissions.servis ? ["Servis"] : []),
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
    let x0 = 0,
      y0 = 0,
      drag = false;
    const root = document.documentElement;
    const start = (e: TouchEvent) => {
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      drag = x0 < (root.dataset.open === "true" ? 260 : 48);
    };
    const move = (e: TouchEvent) => {
      if (!drag) return;
      const dx = e.touches[0].clientX - x0,
        dy = e.touches[0].clientY - y0;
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
    return () => {
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", end);
    };
  }, []);
  const stack = useRef<string[]>([]);
  const prev = useRef(page);
  useEffect(() => {
    if (prev.current !== page) {
      stack.current.push(prev.current);
      prev.current = page;
    }
    recordHistory(page, label(page));
  }, [page]);
  const navigate = (id: string, term?: string) => {
    go(id, term);
    toggle(false);
    window.scrollTo(0, 0);
  };
  const back = () => {
    const target =
      stack.current.pop() ||
      (u.role === "superadmin" ? "Platform" : u.role === "owner" ? "Dashboard" : "Kasir");
    prev.current = target;
    go(target);
    window.scrollTo(0, 0);
  };
  const status =
    connection === "Server tidak terhubung"
      ? "Terputus"
      : connection === "Memeriksa koneksi…"
        ? "Memeriksa…"
        : "Terhubung";
  return (
    <div
      className="workspace"
      data-open={open}
      data-page={page}
      ref={(el) => {
        document.documentElement.dataset.open = String(open);
        void el;
      }}
    >
      {open && <button className="scrim no-print" aria-label="Tutup panel" onClick={close} />}
      <aside id="sidebar" className="sidebar no-print">
        <div className="brand-row">
          <Brand />
          <button onClick={close} aria-label="Tutup menu">
            <span aria-hidden="true" style={{ fontSize: "1.4rem", lineHeight: 1 }}>
              ‹
            </span>
          </button>
        </div>
        <div className="shop">
          <Glyph name="store" />
          <div>
            <b>{u.business || "DIKABARI"}</b>
            <small>{owner ? "Pemilik" : u.role === "cashier" ? "Kasir" : "Superadmin"}</small>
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
              {u.enabled ? "Aktif hingga" : "Akses berakhir"} <b>{date(u.until)}</b>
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
        {page === "Kasir" && (
          <button
            ref={trigger}
            className="register-menu"
            aria-label="Buka menu"
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            <Glyph name="layout-grid" /> Menu
          </button>
        )}
        <button className="header-back" aria-label="Kembali" onClick={back}>
          <Glyph name="arrow-left" />
        </button>
        {page === "Kasir" && (
          <span className="register-brand">
            <Brand />
          </span>
        )}
        <GlobalSearch
          tabs={tabs}
          label={label}
          navigate={navigate}
          query={query}
          setQuery={setQuery}
        />
        <span
          className="connection-dot"
          role="status"
          data-online={status === "Terhubung"}
          title={status}
        />
        <HistoryMenu navigate={navigate} />
        <button
          aria-label="Layar penuh"
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : document.documentElement.requestFullscreen?.()
          }
        >
          <Glyph name="maximize" />
        </button>
        <Notifications />
        <Mode />
        {page === "Kasir" && (
          <button className="primary header-shift" onClick={() => navigate("Sif")}>
            <Glyph name="clock-3" size={18} /> Sif
          </button>
        )}
      </header>
      <div className="content stack">{children}</div>
    </div>
  );
}
