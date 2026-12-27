import { useEffect, useState } from "react";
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
  const load = () =>
    call(s.notifications, {})
      .then(set)
      .catch(() => set(undefined));
  useEffect(() => {
    void load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, []);
  const view = data ?? { unread: 0, items: [] };
  const active = view.items.filter((x) => !x.read);
  const done = view.items.filter((x) => x.read);
  // Tandai terbaca: hilang dari daftar aktif, pindah ke riwayat.
  // Optimistis di layar dulu, lalu simpan ke server.
  const markRead = (x: Item) => {
    set((prev) =>
      prev
        ? {
            unread: Math.max(0, prev.unread - (x.read ? 0 : 1)),
            items: prev.items.map((y) =>
              y.id === x.id ? { ...y, read: true } : y,
            ),
          }
        : prev,
    );
    const payload = /^\d+$/.test(x.id)
      ? { ids: [Number(x.id)], keys: [] }
      : { ids: [], keys: [x.id] };
    void call(s.notificationsRead, payload)
      .then(load)
      .catch(() => void load());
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
    <div className="notif-wrap">
      <button
        className="mode-toggle"
        aria-expanded={open}
        aria-label={`Notifikasi${view.unread ? `, ${view.unread} belum dibaca` : ""}`}
        onClick={() => setOpen(!open)}
      >
        <Glyph name="bell" />
        {view.unread > 0 && (
          <span className="notif-badge">
            {view.unread > 9 ? "9+" : view.unread}
          </span>
        )}
      </button>
      {open && (
        <div className="notif-panel card">
          <h3>Notifikasi</h3>
          {active.length ? (
            active.map((x) => renderItem(x, true))
          ) : (
            <p className="muted">Tidak ada notifikasi baru.</p>
          )}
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
