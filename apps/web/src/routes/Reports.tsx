import { useState } from "react";
import * as s from "@pos/shared";
import { call, rp, date, ping } from "../lib/api";
import { Form, Field, useLoad, Action } from "../lib/ui";
export function csv(rows: s.Report["rows"]) {
  const cell = (v: string | number) =>
    typeof v === "number"
      ? v
      : '"' +
        (/^[\p{Z}\p{C}]*[=+@\-＝＋－＠]/u.test(v) ? "'" : "") +
        v.replaceAll('"', '""') +
        '"';
  return (
    "\uFEFFWaktu (WIB),Nomor,Kasir,Pembayaran,Status,Subtotal,Diskon,Nilai,Retur,Batal,Omzet,HPP,Laba kotor,Koreksi (WIB)\r\n" +
    rows
      .map((r) => {
        const t = s.totals([r]);
        return [
          date(r.created_at),
          r.number,
          r.cashier_name,
          r.deposit
            ? r.deposit_method + " + " + r.payment_method
            : r.payment_method,
          r.status,
          r.subtotal,
          r.discount,
          r.total,
          r.status === "refunded" ? r.total : 0,
          r.status === "cancelled" ? r.total : 0,
          t.revenue,
          t.cost,
          t.profit,
          r.refunded_at ? date(r.refunded_at) : "",
        ]
          .map(cell)
          .join(",");
      })
      .join("\r\n")
  );
}
function period(mode: string) {
  const now = new Date(Date.now() + 7 * 3600000),
    to = now.toISOString().slice(0, 10);
  if (mode === "month") now.setUTCDate(1);
  if (mode === "week")
    now.setUTCDate(now.getUTCDate() - ((now.getUTCDay() + 6) % 7));
  return { from: now.toISOString().slice(0, 10), to };
}
export function Reports() {
  const [range, set] = useState(period("month"));
  const { data, error } = useLoad(
    () => call(s.report, range),
    JSON.stringify(range),
  );
  return (
    <>
      <h1>Dashboard</h1>
      <div className="row">
        {[
          ["day", "Hari ini"],
          ["week", "Minggu ini"],
          ["month", "Bulan ini"],
        ].map(([v, l]) => (
          <button key={v} onClick={() => set(period(v))}>
            {l}
          </button>
        ))}
        <Field
          label="Dari"
          type="date"
          value={range.from}
          onChange={(e) => set({ ...range, from: e.target.value })}
        />
        <Field
          label="Sampai"
          type="date"
          value={range.to}
          onChange={(e) => set({ ...range, to: e.target.value })}
        />
      </div>
      {error || !data ? (
        "Periksa rentang tanggal dan koneksi."
      ) : (
        <Summary data={data} name={range.from + "-" + range.to} />
      )}
    </>
  );
}
function Summary({ data, name }: { data: s.Report; name: string }) {
  const { rows, low, top, flows } = data,
    t = s.totals(rows);
  const daily = Object.entries(groupRows(rows, (r) => date(r.created_at).split(",")[0]))
    .map(([day, items]) => ({ day, revenue: s.totals(items!).revenue, count: s.totals(items!).count }));
  const maxDay = Math.max(1, ...daily.map((d) => d.revenue));
  const margin = t.revenue ? Math.round((t.profit / t.revenue) * 100) : 0;
  const methods = flows.map((f) => {
    const m = f.payment_method;
    const revenue = rows.filter((r) => r.status === "completed").reduce(
      (n, r) => n + (r.payment_method === m ? r.total - r.deposit : 0) + (r.deposit_method === m ? r.deposit : 0), 0);
    return { m, revenue, f };
  });
  const methodTotal = Math.max(1, methods.reduce((a, x) => a + x.revenue, 0));
  const cashPct = Math.round(((methods.find((x) => x.m === "cash")?.revenue || 0) / methodTotal) * 100);
  const points = daily.map((d, i) => `${daily.length < 2 ? 50 : (i / (daily.length - 1)) * 100},${36 - (d.revenue / maxDay) * 32}`).join(" ");
  const cashiers = Object.entries(groupRows(rows, (r) => r.cashier_name))
    .map(([k, v]) => ({ k, count: s.totals(v!).count, revenue: s.totals(v!).revenue }))
    .sort((a, b) => b.revenue - a.revenue);
  const maxTop = Math.max(1, ...top.map((r) => r.units));
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }));
    a.download = "penjualan-" + name + ".csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <div className="bento">
      <section className="card bento-hero">
        <small>Omzet periode ini</small>
        <h2 className="bento-big">{rp(t.revenue)}</h2>
        <p className="muted">{t.count} transaksi selesai · rata-rata {rp(t.average)}</p>
        {daily.length > 0 && (
          <svg className="spark" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
        )}
        <button className="primary" onClick={download}>Unduh CSV</button>
      </section>
      <section className="card bento-kpi"><small>Laba kotor</small><h2>{rp(t.profit)}</h2><p className="muted">Margin {margin}% · HPP {rp(t.cost)}</p></section>
      <section className="card bento-kpi"><small>Transaksi</small><h2>{t.count}</h2><p className="muted">Rata-rata {rp(t.average)} / transaksi</p></section>
      <section className="card bento-chart">
        <h3>Omzet harian</h3>
        {daily.length ? (
          <div className="bars">
            {daily.map((d) => (
              <div className="bar-col" key={d.day} title={`${d.day} · ${rp(d.revenue)} · ${d.count} transaksi`}>
                <span className="bar-val">{d.revenue ? rp(d.revenue).replace("Rp", "") : ""}</span>
                <div className="bar" style={{ height: `${Math.max(3, (d.revenue / maxDay) * 100)}%` }} />
                <small>{d.day.slice(0, 5)}</small>
              </div>
            ))}
          </div>
        ) : <p className="muted">Belum ada penjualan di periode ini.</p>}
      </section>
      <section className="card bento-donut">
        <h3>Tunai vs QRIS</h3>
        <div className="donut" style={{ background: `conic-gradient(var(--accent) 0 ${cashPct}%, var(--teal, #2dd4bf) ${cashPct}% 100%)` }}>
          <div className="donut-hole"><strong>{cashPct}%</strong><small>tunai</small></div>
        </div>
        {methods.map(({ m, revenue, f }) => (
          <p key={m}><span className={"dot " + m} /> {m === "cash" ? "Tunai" : "QRIS"} · {rp(revenue)}<br /><small className="muted">DP {rp(f.deposits)} · retur DP {rp(f.returns)} · retur penjualan {rp(f.refunds)}</small></p>
        ))}
      </section>
      <section className="card bento-top">
        <h3>Terlaris</h3>
        {top.length ? top.slice(0, 6).map((r) => (
          <div className="rank" key={r.name}><span>{r.name}</span><div className="rank-bar"><i style={{ width: `${(r.units / maxTop) * 100}%` }} /></div><strong>{r.units}</strong></div>
        )) : <p className="muted">Belum ada data.</p>}
      </section>
      <section className="card">
        <h3>Per kasir</h3>
        {cashiers.length ? cashiers.map((c) => <p key={c.k}>{c.k} · {c.count} transaksi · <strong>{rp(c.revenue)}</strong></p>) : <p className="muted">Belum ada data.</p>}
      </section>
      <section className="card">
        <h3>Stok menipis</h3>
        {low.length ? low.slice(0, 6).map((r, i) => <p key={i}>{r.name} · <strong>{r.stock}</strong></p>) : <p className="muted">Stok aman.</p>}
      </section>
    </div>
  );
}
export function Plan() {
  const { data } = useLoad(ping);
  return (
    data && (
      <Form
        title="Tarif platform"
        onSave={async (f) => {
          await call(s.plan, { monthly_price: +f.price, trial_days: +f.days });
          location.reload();
        }}
      >
        <Field
          label="Harga bulanan"
          name="price"
          type="number"
          defaultValue={data.monthly_price}
        />
        <Field
          name="days"
          type="number"
          label="Hari uji coba"
          defaultValue={data.trial_days}
        />
      </Form>
    )
  );
}
export function Renewal({
  b,
  refresh,
}: {
  b: s.z.output<typeof s.businesses.output>[number];
  refresh: () => void;
}) {
  const { id, revision } = b;
  const [months, set] = useState(1);
  const { data } = useLoad(ping);
  const history = useLoad(() => call(s.changes, { id }), revision);
  return (
    <>
      {b.approval === "approved" && (
        <Action
          run={async () => {
            if (confirm("Ubah akses usaha " + b.name + "?")) {
              await call(s.manage, {
                id,
                revision,
                months,
                action: b.suspended ? "resume" : "suspend",
                note: "",
              });
              refresh();
            }
          }}
        >
          {b.suspended ? "Aktifkan kembali" : "Tangguhkan"}
        </Action>
      )}
      {!b.suspended && b.approval !== "rejected" && (
        <details>
          <summary>Langganan manual</summary>
          <Form
            submit="Catat perpanjangan"
            onSave={async (f) => {
              await call(s.manage, {
                id,
                revision,
                months,
                action: "renew",
                note: f.note,
                amount: f.amount ? +f.amount : undefined,
              });
              refresh();
            }}
          >
            <Field
              label="Bulan"
              type="number"
              min={1}
              max={12}
              value={months}
              onChange={(e) => set(+e.target.value)}
            />
            <Field
              label="Nominal diterima"
              name="amount"
              type="number"
              placeholder={rp(months * (data?.monthly_price || 0))}
              required={false}
            />
            <Field name="note" label="Catatan" required={false} />
            <Field
              type="checkbox"
              label="Pembayaran sudah diverifikasi"
              required
            />
          </Form>
        </details>
      )}
      <details>
        <summary>Riwayat akses</summary>
        {history.data?.map((a, i) => (
          <p key={i}>
            {date(a.created_at)} {a.action} {JSON.stringify(a.details)}
          </p>
        ))}
      </details>
    </>
  );
}
function groupRows(
  rows: s.Report["rows"],
  key: (r: s.Report["rows"][number]) => string,
) {
  const groups: Record<string, s.Report["rows"]> = Object.create(null);
  for (const r of rows) (groups[key(r)] ??= []).push(r);
  return groups;
}
