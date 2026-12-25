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
      <h1>Ringkasan usaha</h1>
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
  const daily = groupRows(rows, (r) => date(r.created_at).split(",")[0]);
  return (
    <>
      <div className="tiles">
        {Object.entries({
          Omzet: rp(t.revenue),
          HPP: rp(t.cost),
          "Laba kotor": rp(t.profit),
          "Transaksi selesai": t.count,
          "Rata-rata": rp(t.average),
        }).map(([k, v]) => (
          <article className="card" key={k}>
            <small>{k}</small>
            <h2>{v}</h2>
          </article>
        ))}
      </div>
      <button
        className="primary"
        onClick={() => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(
            new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }),
          );
          a.download = "penjualan-" + name + ".csv";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        }}
      >
        Unduh CSV
      </button>
      <div className="tiles">
        <section className="card">
          <h3>Omzet harian</h3>
          {Object.entries(daily).map(([day, items]) => (
            <label key={day}>
              {day} · {rp(s.totals(items!).revenue)}
              <progress
                className="w-full"
                max={t.revenue || 1}
                value={s.totals(items!).revenue}
              />
            </label>
          ))}
        </section>
        <section className="card">
          <h3>Per kasir</h3>
          {Object.entries(groupRows(rows, (r) => r.cashier_name)).map(
            ([k, v]) => (
              <p key={k}>
                {k} · {s.totals(v!).count} · {rp(s.totals(v!).revenue)}
              </p>
            ),
          )}
        </section>
        <section className="card">
          <h3>Terlaris</h3>
          {top.map((r) => (
            <p key={r.name}>
              {r.name} · {r.units}
            </p>
          ))}
        </section>
        <section className="card">
          <h3>Menipis saat ini</h3>
          {low.map((r, i) => (
            <p key={i}>
              {r.name} · {r.stock}
            </p>
          ))}
        </section>
        {flows.map((f) => {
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
          return (
            <article className="card" key={m}>
              <h3>
                {m === "cash" ? "Tunai" : "QRIS"} · {rp(revenue)}
              </h3>
              <p>DP masuk {rp(f.deposits)}</p>
              <p>
                Penjualan & pelunasan{" "}
                {rp(
                  rows
                    .filter((r) => r.payment_method === m)
                    .reduce((n, r) => n + r.total - r.deposit, 0),
                )}
              </p>
              <p>Retur DP {rp(f.returns)}</p>
              <p>Retur penjualan {rp(f.refunds)}</p>
            </article>
          );
        })}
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
