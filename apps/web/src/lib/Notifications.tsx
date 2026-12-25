import { useEffect, useState } from "react";
import * as s from "@pos/shared";
import { call, date } from "./api";
import { Glyph } from "./Glyph";
export function Notifications() {
  const [data, set] = useState<{
    unread: number;
    items: {
      id: string;
      kind: string;
      title: string;
      body: string;
      created_at: string;
      read: boolean;
    }[];
  }>();
  const [open, setOpen] = useState(false);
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
  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      const ids = view.items
        .filter((x) => !x.read && /^\d+$/.test(x.id))
        .map((x) => Number(x.id));
      if (ids.length) {
        await call(s.notificationsRead, { ids }).catch(() => {});
        void load();
      }
    }
  };
  return (
    <div className="notif-wrap">
      <button
        className="mode-toggle"
        aria-expanded={open}
        aria-label={`Notifikasi${view.unread ? `, ${view.unread} belum dibaca` : ""}`}
        onClick={toggle}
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
          {view.items.length ? (
            view.items.map((x) => {
              const target = { stock: "stok", payment: "riwayat", subscription: "akun", repair: "servis", approval: "platform" }[x.kind];
              const inner = (<><strong>{x.title}</strong>{x.body && <p>{x.body}</p>}<small>{date(x.created_at)}</small></>);
              return target ? (
                <a key={x.id} className={x.read ? "muted notif-item" : "notif-item"} href={"#/" + target} onClick={() => setOpen(false)}>{inner}</a>
              ) : (
                <article key={x.id} className={x.read ? "muted" : ""}>{inner}</article>
              );
            })
          ) : (
            <p className="muted">Tidak ada notifikasi.</p>
          )}
        </div>
      )}
    </div>
  );
}
