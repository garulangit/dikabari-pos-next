import { useEffect, useRef, useState, useCallback } from "react";
import * as s from "@pos/shared";
import { call, date } from "./api";
import { Glyph } from "./Glyph";
type Item = {
  id: string;
  kind: string;
  title: string;
  body: string;
  created_at: string;
  read: boolean;
};
const targets: Record<string, string> = {
  stock: "stok",
  payment: "riwayat",
  subscription: "akun",
  repair: "servis",
  approval: "platform",
};
export function Notifications() {
  const [data, set] = useState<{ unread: number; items: Item[] }>();
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const request = useRef(0);
  const load = useCallback(async () => {
    const id = ++request.current;
    try {
      const result = await call(s.notifications, {});
      if (id === request.current) {
        set(result);
        setError("");
      }
    } catch {
      if (id === request.current) setError("Notifikasi gagal dimuat.");
    }
  }, []);
  useEffect(() => {
    void load();
    window.addEventListener("pos-notifications", load);
    const timer = setInterval(load, 60000);
    return () => {
      request.current++;
      window.removeEventListener("pos-notifications", load);
      clearInterval(timer);
    };
  }, [load]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        bell.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const view = data ?? { unread: 0, items: [] };
  const active = view.items.filter((x) => !x.read);
  const done = view.items.filter((x) => x.read);
  // Tandai terbaca: hilang dari daftar aktif, pindah ke riwayat.
  const markRead = async (x: Item) => {
    if (saving) return;
    setSaving(true);
    const payload = /^\d+$/.test(x.id)
      ? { ids: [Number(x.id)], keys: [] }
      : { ids: [], keys: [x.id] };
    try {
      await call(s.notificationsRead, payload);
      set(
        (prev) =>
          prev && {
            unread: Math.max(0, prev.unread - 1),
            items: prev.items.map((y) => (y.id === x.id ? { ...y, read: true } : y)),
          },
      );
      await load();
    } catch {
      setError("Gagal menandai notifikasi. Silakan coba tutup lagi.");
    } finally {
      setSaving(false);
    }
  };
  const renderItem = (x: Item, closable: boolean) => {
    const target = targets[x.kind];
    const inner = (
      <>
        <strong>{x.title}</strong>
        {x.body && <p>{x.body}</p>}
        <small>{date(x.created_at)}</small>
      </>
    );
    const main = target ? (
      <a
        className="notif-main"
        href={"#/" + target}
        onClick={() => {
          if (!x.read) markRead(x);
          setOpen(false);
        }}
      >
        {inner}
      </a>
    ) : (
      <div className="notif-main">{inner}</div>
    );
    return (
      <div key={x.id} className={x.read ? "notif-item muted" : "notif-item"}>
        {main}
        {closable && (
          <button
            type="button"
            className="notif-close"
            disabled={saving}
            aria-label={`Tutup notifikasi: ${x.title}`}
            onClick={() => markRead(x)}
          >
            ×
          </button>
        )}
      </div>
    );
  };
  return (
    <div className="notif-wrap" ref={wrap}>
      <button
        className="mode-toggle"
        ref={bell}
        aria-expanded={open}
        aria-label={`Notifikasi${view.unread ? `, ${view.unread} belum dibaca` : ""}`}
        onClick={() => setOpen(!open)}
      >
        <Glyph name="bell" />
        {view.unread > 0 && (
          <span className="notif-badge">{view.unread > 9 ? "9+" : view.unread}</span>
        )}
      </button>
      {open && (
        <div className="notif-panel card">
          <h3>Notifikasi</h3>
          {error && (
            <div role="alert" className="notice">
              {error} <button onClick={load}>Muat ulang</button>
            </div>
          )}
          {!data && !error && <p role="status">Memuat…</p>}
          {active.length
            ? active.map((x) => renderItem(x, true))
            : data && !error && <p className="muted">Tidak ada notifikasi baru.</p>}
          {done.length > 0 && (
            <div className="notif-history">
              <button
                type="button"
                className="notif-history-toggle"
                aria-expanded={history}
                onClick={() => setHistory(!history)}
              >
                Riwayat notifikasi ({done.length}) {history ? "▴" : "▾"}
              </button>
              {history && done.map((x) => renderItem(x, false))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
