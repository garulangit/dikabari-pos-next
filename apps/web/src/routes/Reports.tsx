import { useState } from "react";
import * as s from "@pos/shared";
import { call, rp, date, ping } from "../lib/api";
import { Form, Field, useLoad, Action } from "../lib/ui";
import { Icon } from "../lib/Appearance";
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
const fmtDay = (iso: string) => iso.split("-").reverse().join("/");
export function Reports({ go }: { go?: (page: string) => void }) {
  const [mode, setMode] = useState("month");
  const [range, set] = useState(period("month"));
  const { data, error } = useLoad(
    () => call(s.report, range),
    JSON.stringify(range),
  );
  return (
    <div className="dash">
      <div className="dash-head">
        <div>
          <h2 className="dash-title">Ringkasan penjualan</h2>
          <p className="muted dash-range">
            {fmtDay(range.from)} – {fmtDay(range.to)} · WIB
          </p>
        </div>
        {go && (
          <button className="primary" onClick={() => go("Kasir")}>
            <Icon name="Kasir" /> Buka kasir
          </button>
        )}
      </div>
      <div className="dash-tools">
        <div className="segmented" role="group" aria-label="Periode">
          {[
            ["day", "Hari ini"],
            ["week", "Minggu ini"],
            ["month", "Bulan ini"],
          ].map(([v, l]) => (
            <button
              key={v}
              aria-pressed={mode === v}
              onClick={() => {
                setMode(v);
                set(period(v));
              }}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="row dash-dates">
          <Field
            label="Dari"
            type="date"
            value={range.from}
            onChange={(e) => {
              setMode("custom");
              set({ ...range, from: e.target.value });
            }}
          />
          <Field
            label="Sampai"
            type="date"
            value={range.to}
            onChange={(e) => {
              setMode("custom");
              set({ ...range, to: e.target.value });
            }}
          />
        </div>
      </div>
      {error || !data ? (
        "Periksa rentang tanggal dan koneksi."
      ) : (
        <Summary data={data} name={range.from + "-" + range.to} range={range} go={go} />
      )}
    </div>
  );
}
function Summary({
  data,
  name,
  range,
  go,
}: {
  data: s.Report;
  name: string;
  range: { from: string; to: string };
  go?: (page: string) => void;
}) {
  const { rows, low, top, flows } = data,
    t = s.totals(rows);
  // Seri harian penuh dalam rentang agar tren terbaca seperti referensi.
  const byDay = new Map<string, number>();
  for (const r of rows)
    if (r.status === "completed") {
      const d = new Date(r.created_at).toLocaleDateString("en-CA", {
        timeZone: "Asia/Jakarta",
      });
      byDay.set(d, (byDay.get(d) || 0) + r.total);
    }
  const daily: { day: string; revenue: number }[] = [];
  for (
    let d = new Date(range.from + "T00:00:00Z");
    d <= new Date(range.to + "T00:00:00Z") && daily.length < 62;
    d.setUTCDate(d.getUTCDate() + 1)
  ) {
    const iso = d.toISOString().slice(0, 10);
    daily.push({ day: iso, revenue: byDay.get(iso) || 0 });
  }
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
  const cashiers = Object.entries(groupRows(rows, (r) => r.cashier_name))
    .map(([k, v]) => ({ k, count: s.totals(v!).count, revenue: s.totals(v!).revenue }))
    .sort((a, b) => b.revenue - a.revenue);
  const maxTop = Math.max(1, ...top.map((r) => r.units));
  const recent = [...rows]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 5);
  const statusLabel = (x: string) =>
    x === "completed"
      ? "Selesai"
      : x === "cancelled"
        ? "Dibatalkan"
        : x === "refunded"
          ? "Retur"
          : x;
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }));
    a.download = "penjualan-" + name + ".csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <>
      <section className="kpi-strip" aria-label="Ringkasan angka">
        <div className="kpi kpi-main">
          <small><Icon name="tas" /> Omzet</small>
          <strong>{rp(t.revenue)}</strong>
        </div>
        <div className="kpi">
          <small><Icon name="Riwayat" /> Transaksi selesai</small>
          <strong>{t.count}</strong>
        </div>
        <div className="kpi">
          <small><Icon name="Dashboard" /> Laba kotor</small>
          <strong>{rp(t.profit)}</strong>
          <span className="muted">Margin {margin}% · HPP {rp(t.cost)}</span>
        </div>
        <div className="kpi">
          <small><Icon name="label" /> Rata-rata transaksi</small>
          <strong>{rp(t.average)}</strong>
        </div>
      </section>
      <div className="dash-grid">
        <section className="card dash-card">
          <h3>Tren omzet</h3>
          <p className="muted dash-sub">Penjualan per hari dalam rupiah</p>
          {daily.some((d) => d.revenue) ? (
            <div className="trend">
              <div className="trend-y" aria-hidden="true">
                <span>{rp(maxDay).replace("Rp", "")}</span>
                <span>{rp(Math.round(maxDay / 2)).replace("Rp", "")}</span>
                <span>0</span>
              </div>
              <div className="trend-bars">
                {daily.map((d) => (
                  <div
                    className="trend-col"
                    key={d.day}
                    title={`${fmtDay(d.day)} · ${rp(d.revenue)}`}
                  >
                    <div
                      className="trend-bar"
                      style={{
                        height: `${d.revenue ? Math.max(3, (d.revenue / maxDay) * 100) : 0}%`,
                      }}
                    />
                    <small>
                      {daily.length <= 31 &&
                      (+d.day.slice(8) === 1 || +d.day.slice(8) % 5 === 0)
                        ? +d.day.slice(8)
                        : ""}
                    </small>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="muted">Belum ada penjualan di periode ini.</p>
          )}
        </section>
        <section className="card dash-card">
          <h3>Produk terlaris</h3>
          <p className="muted dash-sub">Berdasarkan jumlah yang terjual</p>
          {top.length ? (
            <ol className="rank-list">
              {top.slice(0, 5).map((r, i) => (
                <li key={r.name}>
                  <span className="rank-no">{i + 1}</span>
                  <span className="rank-body">
                    <span className="rank-top">
                      <span>{r.name}</span>
                      <strong>{r.units}</strong>
                    </span>
                    <span className="rank-bar">
                      <i style={{ width: `${(r.units / maxTop) * 100}%` }} />
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="muted">Belum ada data.</p>
          )}
        </section>
      </div>
      <div className="dash-grid">
        <section className="card dash-card">
          <div className="dash-card-head">
            <h3>Transaksi terbaru</h3>
            <span className="row">
              <button className="link-btn" onClick={download}>
                Unduh CSV
              </button>
              {go && (
                <button className="link-btn" onClick={() => go("Riwayat")}>
                  Lihat semua →
                </button>
              )}
            </span>
          </div>
          {recent.length ? (
            <ul className="tx-list">
              {recent.map((r) => (
                <li key={r.id}>
                  <span className="tx-icon">
                    <Icon name="Riwayat" />
                  </span>
                  <span className="tx-body">
                    <strong>{r.number}</strong>
                    <small className="muted">
                      {date(r.created_at)} · {r.cashier_name}
                    </small>
                  </span>
                  <span className="tx-amount">
                    <strong>{rp(r.total)}</strong>
                    <small className="muted">
                      {r.payment_method === "cash" ? "Tunai" : "QRIS"} ·{" "}
                      {statusLabel(r.status)}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Belum ada transaksi di periode ini.</p>
          )}
        </section>
        <section className="card dash-card">
          <h3>
            Stok menipis{" "}
            {low.length > 0 && <span className="badge warn">{low.length}</span>}
          </h3>
          <p className="muted dash-sub">
            Stok saat ini di batas minimum atau lebih rendah
          </p>
          {low.length ? (
            <ul className="stock-list">
              {low.slice(0, 5).map((r, i) => (
                <li key={i}>
                  <span>{r.name}</span>
                  <span className="badge warn">{r.stock} tersisa</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Stok aman.</p>
          )}
          {go && (
            <button className="link-btn" onClick={() => go("Katalog")}>
              Periksa stok →
            </button>
          )}
        </section>
      </div>
      <div className="dash-grid dash-extra">
        <section className="card dash-card">
          <h3>Tunai vs QRIS</h3>
          <div className="donut" style={{ background: `conic-gradient(var(--accent) 0 ${cashPct}%, var(--teal, #2dd4bf) ${cashPct}% 100%)` }}>
            <div className="donut-hole"><strong>{cashPct}%</strong><small>tunai</small></div>
          </div>
          {methods.map(({ m, revenue, f }) => (
            <p key={m}><span className={"dot " + m} /> {m === "cash" ? "Tunai" : "QRIS"} · {rp(revenue)}<br /><small className="muted">DP {rp(f.deposits)} · retur DP {rp(f.returns)} · retur penjualan {rp(f.refunds)}</small></p>
          ))}
        </section>
        <section className="card dash-card">
          <h3>Per kasir</h3>
          {cashiers.length ? cashiers.map((c) => <p key={c.k}>{c.k} · {c.count} transaksi · <strong>{rp(c.revenue)}</strong></p>) : <p className="muted">Belum ada data.</p>}
        </section>
      </div>
    </>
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
