import { useEffect, useState } from "react";
import * as s from "@pos/shared";
import { call, date } from "./api";
export function Notifications() {
  const [data, set] = useState<{ unread: number; items: { id: string; kind: string; title: string; body: string; created_at: string; read: boolean }[] }>();
  const [open, setOpen] = useState(false);
  const load = () => call(s.notifications, {}).then(set).catch(() => set(undefined));
  useEffect(() => { void load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, []);
  if (!data) return null;
  const toggle = async () => {
    const next = !open; setOpen(next);
    if (next) {
      const ids = data.items.filter((x) => !x.read && /^\d+$/.test(x.id)).map((x) => Number(x.id));
      if (ids.length) { await call(s.notificationsRead, { ids }).catch(() => {}); void load(); }
    }
  };
  return (
    <div className="notif-wrap">
      <button className="mode-toggle" aria-label={`Notifikasi${data.unread ? `, ${data.unread} belum dibaca` : ""}`} onClick={toggle}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10.3 21a2 2 0 0 0 3.4 0"/></svg>
        {data.unread > 0 && <span className="notif-badge">{data.unread > 9 ? "9+" : data.unread}</span>}
      </button>
      {open && (
        <div className="notif-panel card">
          <h3>Notifikasi</h3>
          {data.items.length ? data.items.map((x) => (
            <article key={x.id} className={x.read ? "muted" : ""}>
              <strong>{x.title}</strong>
              {x.body && <p>{x.body}</p>}
              <small>{date(x.created_at)}</small>
            </article>
          )) : <p className="muted">Tidak ada notifikasi.</p>}
        </div>
      )}
    </div>
  );
}
