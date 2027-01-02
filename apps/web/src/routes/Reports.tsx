import { Rupiah } from "../lib/Rupiah";
import { Glyph } from "../lib/Glyph";
import { useState } from "react";
import * as s from "@pos/shared";
import { call, rp, date, ping } from "../lib/api";
import { Form, Field, useLoad, Action, Loading, LoadError } from "../lib/ui";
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
  if (mode === "yesterday") {
    now.setUTCDate(now.getUTCDate() - 1);
    const day = now.toISOString().slice(0, 10);
    return { from: day, to: day };
  }
  if (mode === "seven") now.setUTCDate(now.getUTCDate() - 6);
  if (mode === "month") now.setUTCDate(1);
  if (mode === "week")
    now.setUTCDate(now.getUTCDate() - ((now.getUTCDay() + 6) % 7));
  return { from: now.toISOString().slice(0, 10), to };
}

type Navigation = { dashboard: boolean; go: (id: string) => void };
export function Reports({ dashboard, go }: Navigation) {
  const [preset, choose] = useState("month");
  const [range, set] = useState(period("month"));
  const key = JSON.stringify(range);
  const {
    data: loaded,
    error,
    refresh,
  } = useLoad(async () => ({ key, report: await call(s.report, range) }), key, {
    clearOnLoad: true,
  });
  const data = loaded?.key === key && !error ? loaded.report : undefined;

  return (
    <>
      <div className="row justify-between">
        <div>
          <h1>{dashboard ? "Ringkasan" : "Laporan"} penjualan</h1>
          <p className="muted">
            {range.from.split("-").reverse().join("/")}{" "}
            {range.from !== range.to &&
              " – " + range.to.split("-").reverse().join("/")}{" "}
            · WIB
          </p>
        </div>
        {dashboard ? (
          <button className="primary" onClick={() => go("Kasir")}>
            <Glyph name="shopping-cart" size={16} />
            Buka kasir
          </button>
        ) : (
          <button
            disabled={!data}
            className="primary"
            onClick={() =>
              data && download(data.rows, range.from + "-" + range.to)
            }
          >
            <Glyph name="download" size={16} />
            Unduh CSV
          </button>
        )}
      </div>
      <div className="row justify-between">
        <div className={dashboard ? "segments periods" : "segments"}>
          {(dashboard
            ? ["day", "yesterday", "seven", "month", "custom"]
            : ["day", "week", "month"]
          ).map((v, i) => (
            <button
              key={v}
              aria-pressed={preset === v}
              onClick={() => {
                choose(v);
                if (v !== "custom") set(period(v));
              }}
            >
              {dashboard
                ? [
                    "Hari ini",
                    "Kemarin",
                    "7 hari",
                    "Bulan ini",
                    "Pilih tanggal",
                  ][i]
                : ["Hari ini", "Minggu ini", "Bulan ini"][i]}
            </button>
          ))}
        </div>
        {dashboard && preset !== "custom" ? (
          <button className="link" onClick={() => go("Laporan")}>
            Lihat laporan <Glyph name="arrow-right" size={16} />
          </button>
        ) : (
          <div className="row">
            {(["from", "to"] as const).map((key) => (
              <Field
                key={key}
                label={
                  key === "from"
                    ? "Dari tanggal (tgl/bln/thn)"
                    : "Sampai tanggal (tgl/bln/thn)"
                }
                lang="id-ID"
                type="date"
                value={range[key]}
                onChange={(e) => {
                  choose("custom");
                  set({ ...range, [key]: e.target.value });
                }}
              />
            ))}
          </div>
        )}
      </div>
      {error ? (
        <LoadError error={error} retry={refresh} />
      ) : !data ? (
        <Loading label="Memuat laporan…" />
      ) : (
        <Summary
          data={data}
          dashboard={dashboard}
          go={go}
          hourly={range.from === range.to}
        />
      )}
    </>
  );
}
function download(rows: s.Report["rows"], name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "penjualan-" + name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Summary({
  data,
  dashboard,
  go,
  hourly,
}: Navigation & { data: s.Report; hourly: boolean }) {
  const { rows, low, top, flows } = data,
    t = s.totals(rows);
  const daily = Object.entries(
    groupRows(rows, (r) =>
      hourly
        ? new Date(r.created_at).toLocaleString("id-ID", {
            timeZone: "Asia/Jakarta",
            hour: "2-digit",
            hourCycle: "h23",
          })
        : date(r.created_at).split(",")[0],
    ),
  ).map(([day, items]) => ({
    day,
    revenue: s.totals(items!).revenue,
    count: s.totals(items!).count,
  }));
  const series = hourly
    ? Array.from({ length: 24 }, (_, h) => {
        const key = String(h).padStart(2, "0");
        return (
          daily.find((d) => d.day.startsWith(key)) || {
            day: key + ".00",
            revenue: 0,
            count: 0,
          }
        );
      })
    : daily;
  const maxDay = Math.max(1, ...series.map((d) => d.revenue));
  const margin = t.revenue ? Math.round((t.profit / t.revenue) * 100) : 0;
  const methods = flows.map((f) => {
    const m = f.payment_method;
    const revenue = rows
      .filter((r) => r.status === "completed")
      .reduce(
        (n, r) =>
          n +
          (r.payment_method === m ? r.total - r.deposit : 0) +
          (r.deposit_method === m ? r.deposit : 0),
        0,
      );
    return { m, revenue, f };
  });
  const methodTotal = Math.max(
    1,
    methods.reduce((a, x) => a + x.revenue, 0),
  );
  const cashPct = Math.round(
    ((methods.find((x) => x.m === "cash")?.revenue || 0) / methodTotal) * 100,
  );
  const cashiers = Object.entries(groupRows(rows, (r) => r.cashier_name))
    .map(([k, v]) => ({
      k,
      count: s.totals(v!).count,
      revenue: s.totals(v!).revenue,
    }))
    .sort((a, b) => b.revenue - a.revenue);
  const maxTop = Math.max(1, ...top.map((r) => r.units));

  const best = (
    <section className="card">
      <div>
        <h2>Produk terlaris</h2>
        <small>Berdasarkan jumlah yang terjual</small>
      </div>
      {top.length ? (
        top.slice(0, 6).map((r, i) => (
          <div key={r.name} className="ranking">
            <b>{i + 1}</b>
            <div>
              <div className="row justify-between">
                <span title={r.name}>{r.name}</span>
                <strong>{r.units} terjual</strong>
              </div>
              <div>
                <i style={{ width: (r.units / maxTop) * 100 + "%" }} />
              </div>
            </div>
          </div>
        ))
      ) : (
        <p className="muted">Belum ada produk terjual.</p>
      )}
    </section>
  );
  const stock = (
    <section className="card">
      <div>
        <h2>
          Stok menipis{" "}
          {low.length > 0 && <span className="badge">{low.length}</span>}
        </h2>
        <small>Stok saat ini di batas minimum atau lebih rendah</small>
      </div>
      {low.length ? (
        low.slice(0, 6).map((r, i) => (
          <div key={i} className="row justify-between">
            {r.name}
            <b className="badge">{r.stock} tersisa</b>
          </div>
        ))
      ) : (
        <div className="stock-ok">
          <Glyph name="package-check" size={28} />
          Tidak ada peringatan stok.
        </div>
      )}
      <button className="link" onClick={() => go("Stok")}>
        Periksa stok <Glyph name="arrow-right" size={16} />
      </button>
    </section>
  );
  return (
    <>
      <dl className="card metrics">
        {(
          [
            ["wallet", "Omzet", rp(t.revenue)],
            ["receipt-text", "Transaksi selesai", t.count],
            ["chart-no-axes-combined", "Laba kotor", rp(t.profit)],
            ["calculator", "Rata-rata transaksi", rp(t.average)],
          ] as const
        ).map(([icon, title, v]) => (
          <div key={title}>
            <dt>
              <Glyph name={icon} size={16} />
              {title}
            </dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {dashboard && (
        <section className="card count-summary">
          <h2>Opname terakhir</h2>
          {data.count ? (
            <p>
              #{data.count.id} · {date(data.count.closed_at!)} WIB ·{" "}
              {data.count.matched} cocok · Selisih {data.count.delta} unit ·{" "}
              {rp(data.count.value!)}
            </p>
          ) : (
            <p className="muted">Belum ada sesi ditutup pada periode ini.</p>
          )}
        </section>
      )}
      {dashboard ? (
        <div className="overview">
          <section className="card">
            <div>
              <h2>Tren omzet</h2>
              <small>
                Penjualan per {hourly ? "jam" : "hari"} dalam rupiah
              </small>
            </div>
            {series.some((r) => r.revenue) ? (
              <div className="trend">
                <div>
                  {[maxDay, Math.floor(maxDay / 2), 0].map((n, i) => (
                    <span key={i}>{n.toLocaleString("id-ID")}</span>
                  ))}
                </div>
                <div>
                  {series.map((r, i) => (
                    <div
                      key={r.day}
                      tabIndex={0}
                      role="img"
                      aria-label={r.day + " " + rp(r.revenue)}
                    >
                      <i style={{ height: (100 * r.revenue) / maxDay + "%" }} />
                      <span>
                        {i % Math.ceil(series.length / 5) === 0
                          ? hourly
                            ? r.day.slice(0, 2) + ".00"
                            : r.day.split("/").slice(0, 2).join("/")
                          : ""}
                      </span>
                      <b>
                        {r.day} · {rp(r.revenue)}
                      </b>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="muted">Belum ada omzet pada periode ini.</p>
            )}
          </section>
          {best}
          <section className="card">
            <div className="row justify-between">
              <h2>Transaksi terbaru</h2>
              <button className="link" onClick={() => go("Riwayat")}>
                Lihat semua <Glyph name="arrow-right" size={16} />
              </button>
            </div>
            {rows.length
              ? rows
                  .slice(-5)
                  .reverse()
                  .map((r) => (
                    <div className="recent" key={r.id}>
                      <div>
                        <b>{r.number}</b>
                        <small>
                          {date(r.created_at)} · {r.cashier_name}
                        </small>
                      </div>
                      <div>
                        <b>{rp(r.total)}</b>
                        <small>
                          {r.payment_method === "cash" ? "Tunai" : "QRIS"} ·{" "}
                          {r.status === "completed"
                            ? "Selesai"
                            : r.status === "cancelled"
                              ? "Dibatalkan"
                              : "Dikembalikan"}
                        </small>
                      </div>
                    </div>
                  ))
              : "Belum ada transaksi pada periode ini."}
          </section>
          {stock}
        </div>
      ) : (
        <div className="report-columns">
          <div className="stack">
            <section className="card">
              <h2>Perhitungan laba kotor</h2>
              <div className="row justify-between">
                Omzet <b>{rp(t.revenue)}</b>
              </div>
              <div className="row justify-between">
                Harga pokok penjualan (HPP) <b>−{rp(t.cost)}</b>
              </div>
              <div className="row justify-between border-t pt-3">
                <b>Laba kotor</b>
                <b className="accent">{rp(t.profit)}</b>
              </div>
              <p className="notice">
                Margin {margin}% · {t.count} transaksi selesai
              </p>
            </section>
            <section className="card ledger">
              <h2>Penjualan per kasir</h2>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Kasir</th>
                      <th>Transaksi</th>
                      <th>Omzet</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cashiers.map((c) => (
                      <tr key={c.k}>
                        <td>{c.k}</td>
                        <td>{c.count}</td>
                        <td>
                          <strong>{rp(c.revenue)}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!cashiers.length && (
                <p className="empty-state">Belum ada data.</p>
              )}
            </section>
            {stock}
          </div>
          <div className="stack">
            <section className="card">
              <div>
                <h2>Arus pembayaran</h2>
                <small>
                  Berdasarkan waktu penerimaan atau pengembalian dana.
                </small>
              </div>
              {methods.map(({ m, f }) => (
                <div key={m}>
                  <h3>{m === "cash" ? "Tunai" : "QRIS"}</h3>
                  <div className="row justify-between">
                    Uang muka <b>{rp(f.deposits)}</b>
                  </div>
                  <div className="row justify-between">
                    Retur DP <b>{rp(f.returns)}</b>
                  </div>
                  <div className="row justify-between">
                    Retur penjualan <b>{rp(f.refunds)}</b>
                  </div>
                </div>
              ))}
            </section>
            <section className="card">
              <div>
                <h2>Metode pembayaran</h2>
                <small>Porsi omzet per metode.</small>
              </div>
              {t.revenue > 0 && (
                <div className="method-strip">
                  <i style={{ width: cashPct + "%" }} />
                </div>
              )}
              {methods.map(({ m, revenue }) => (
                <div className="row justify-between" key={m}>
                  <span>
                    <i className={"dot " + m} />{" "}
                    {m === "cash" ? "Tunai" : "QRIS"}
                  </span>
                  <b>{rp(revenue)}</b>
                </div>
              ))}
            </section>
            {best}
          </div>
        </div>
      )}
    </>
  );
}
export function Plan() {
  const { data } = useLoad(ping);
  return (
    data && (
      <Form
        title="Paket langganan"
        submit="Simpan paket"
        onSave={async (f) => {
          await call(s.plan, { monthly_price: +f.price, trial_days: +f.days });
          location.reload();
        }}
      >
        <p className="muted">
          Perubahan masa uji coba berlaku untuk pendaftaran baru.
        </p>
        <Rupiah
          label="Harga per bulan (Rp)"
          name="price"
          defaultValue={data.monthly_price}
        />
        <Field
          name="days"
          type="number"
          label="Masa uji coba (hari)"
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
            <Rupiah
              label="Nominal diterima"
              name="amount"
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
