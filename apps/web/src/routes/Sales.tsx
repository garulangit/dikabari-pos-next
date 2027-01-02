import { Rupiah } from "../lib/Rupiah";
import { Glyph } from "../lib/Glyph";
import { useState } from "react";
import * as s from "@pos/shared";
import { base, call, encode, rp, date } from "../lib/api";
import { Field, Form, Action, useLoad, Loading, LoadError } from "../lib/ui";
export function Settings({ u }: { u: s.User }) {
  return (
    <Form
      onSave={async (f, form) => {
        await call(s.settings, {
          name: f.name,
          address: f.address,
          receipt_footer: f.footer,
          phone: f.phone,
          paper_width: f.width === "58" ? 58 : 80,
          cashier_discount: +f.discount,
          prevent_negative: !!f.prevent,
          current: f.current || undefined,
          logo: f.removeLogo ? null : await encode(form, "logo"),
          qris: f.remove ? null : await encode(form),
        });
        location.reload();
      }}
    >
      <div className="business-grid">
        <section className="card">
          <h2>Profil usaha</h2>
          <Field
            label="Nama usaha"
            name="name"
            defaultValue={u.business || ""}
          />
          <Field
            label="Alamat"
            name="address"
            required={false}
            defaultValue={u.address || ""}
          />
          <Field
            label="Telepon"
            name="phone"
            required={false}
            defaultValue={u.phone || ""}
          />
          <Field label="Logo" name="logo" type="file" required={false} />
          {u.logo && (
            <div className="current-logo">
              <img src={base + "/api/file/logo/" + u.merchant_id} alt="Logo usaha saat ini" />
              <Field type="checkbox" label="Lepas logo" name="removeLogo" />
            </div>
          )}
        </section>
        <div className="stack">
          <section className="card">
            <h2>Cetak struk</h2>
            <Field
              label="Pesan struk"
              name="footer"
              required={false}
              defaultValue={u.receipt_footer || ""}
            />
            <label>
              Lebar kertas
              <select name="width" defaultValue={u.paper_width || 58}>
                <option>58</option>
                <option>80</option>
              </select>
            </label>
            <Field
              label="Diskon maksimum kasir (%)"
              type="number"
              max={100}
              name="discount"
              defaultValue={u.cashier_discount || 0}
            />
          </section>
          <section className="card">
            <h2>Persediaan</h2>
            <Field
              label="Cegah stok negatif"
              name="prevent"
              type="checkbox"
              defaultChecked={!!u.prevent_negative}
            />
          </section>
        </div>
      </div>
      <section className="card">
        <h2>QRIS statis</h2>
        <Field
          label="QRIS privat · PNG/JPG 192–2048 px, maks. 2 MB"
          type="file"
          name="photo"
          required={false}
        />
        {u.qris_image && (
          <>
            <QR u={u} />
            <Field label="Lepas QRIS" type="checkbox" name="remove" />
          </>
        )}
        <Field
          label="Kata sandi untuk mengubah QRIS"
          type="password"
          name="current"
          required={false}
        />
      </section>
    </Form>
  );
}
export function QR({ u }: { u: s.User }) {
  return u.qris_image ? (
    <img
      className="mx-auto max-w-64 w-full"
      crossOrigin="use-credentials"
      src={base + "/api/file/qris/" + u.merchant_id}
      alt="QRIS toko"
    />
  ) : (
    <p>Gunakan QRIS fisik toko.</p>
  );
}
export function OpenShift({ onOpened }: { onOpened: () => void }) {
  return (
    <div className="open-shift">
      {" "}
      <Form
        submit="Buka sif"
        onSave={async (f) => {
          await call(s.open, { cash: +f.cash });
          onOpened();
        }}
      >
        <Rupiah
          name="cash"
          label="Saldo awal tunai (Rp)"
          defaultValue={0}
        />
      </Form>
    </div>
  );
}
export function Shifts({ u, go }: { u: s.User; go: (v: string) => void }) {
  const { data, error, refresh } = useLoad(() => call(s.shifts, {}));
  const [selected, select] = useState<number>();
  const checks = useLoad(() => call(s.reviews, {}));
  const warnings = checks.error ? <LoadError error={checks.error} retry={checks.refresh} /> :
    checks.data?.length ? <section className="card" role="alert">
      <h2>Pembayaran perlu diperiksa</h2>
      <p>Jangan tagih ulang. Cocokkan uang dan struk bersama pemilik.</p>
      {checks.data.map(x=><div key={x.id} className="row">
        <b>Sif #{x.shift_id} · Pemeriksaan #{x.id}</b>
        {x.method && <span>{date(x.created_at!)} · {x.method.toUpperCase()} · {x.number ? x.number+" "+rp(x.total!) : "Belum ada struk"}</span>}
        {u.role==="owner" && <Action run={async()=>{
          if(!confirm(x.number ? "Struk dan uang sudah dicocokkan?" : "Pastikan tidak ada dana yang perlu dibukukan. Tutup permintaan dan blokir kirim ulang?")) return;
          await call(s.review,{id:x.id,recorded:!!x.number});
          checks.refresh();
          refresh();
        }}>{x.number ? "Konfirmasi struk" : "Tutup tanpa penjualan"}</Action>}
      </div>)}
      <button onClick={checks.refresh}>Periksa lagi</button>
    </section> : null;
  const [actual, setActual] = useState("");
  const current = data?.find((h) => h.user_id === u.id && !h.closed_at);
  const h = data?.find((h) => h.id === selected);
  if (h)
    return (
      <>
        {warnings}
        <button className="link" onClick={() => {setActual(""); select(undefined);}}>
          <Glyph name="arrow-left" />
          Riwayat sif
        </button>
        <div>
          <h1>{h.name}</h1>
          <p>
            {date(h.opened_at)} · {h.closed_at ? date(h.closed_at) : "Aktif"}
          </p>
        </div>
        <div className="detail-grid">
          <section className="card">
            <h2>Ringkasan kas</h2>
            <div className="row justify-between">
              Saldo awal <b>{rp(h.opening_cash)}</b>
            </div>
            <div className="row justify-between">
              Kas masuk <b>{rp(h.received)}</b>
            </div>
            <div className="row justify-between">
              Kas keluar <b>{rp(h.returned)}</b>
            </div>
            <div className="row justify-between notice">
              Saldo seharusnya <b>{rp(h.expected)}</b>
            </div>
            <p className="muted">Saldo seharusnya = kas awal + kas masuk − kas keluar selama sif ini. Kas awal bisa Rp0 bila laci mulai kosong; saldo berjalan tetap dihitung dari transaksi sif.</p>
          </section>
          {h.closed_at ? (
            <section className="card">
              <h2>Saldo akhir di laci</h2>
              <strong>{rp(h.actual_cash!)}</strong>Selisih {rp(h.discrepancy!)}
            </section>
          ) : (
            <Form
              title="Tutup sif"
              submit="Tutup sif"
              onSave={async (f) => {
                const carry=checks.data?.filter(x=>x.shift_id===h.id).map(x=>x.id) ?? [];
                if (
                  !confirm(
                    "Tutup sif?\nKas awal " + rp(h.opening_cash) +
                    "\nKas masuk " + rp(h.received) +
                    "\nKas keluar " + rp(h.returned) +
                    "\nSeharusnya di laci " + rp(h.expected) +
                    "\nDihitung di laci " + rp(+f.actual) +
                    "\nSelisih " + rp(+f.actual - h.expected) +
                    (carry.length ? "\nAda "+carry.length+" pembayaran belum pasti. Teruskan peringatan ke sif berikutnya?" : "\nSemua draf dan pembayaran sudah dicocokkan?"),
                  )
                )
                  return "Sif tetap terbuka.";
                await call(s.close, {
                  id: h.id,
                  carry,
                  actual: +f.actual,
                  expected: h.expected,
                });
                setActual("");
                refresh();
              }}
            >
              <Rupiah
                label="Saldo akhir di laci (Rp)"
                name="actual" value={actual} onValue={setActual}
              />
              <button type="button" disabled={h.expected < 0} onClick={() => setActual(String(h.expected))}>
                Sesuai kas ({rp(h.expected)}) — selisih Rp0
              </button>
            </Form>
          )}
        </div>
      </>
    );
  return (
    <>
      {error ? <LoadError error={error} retry={refresh} /> : !data && <Loading label="Memuat sif…" />}
      {warnings}
      {current ? (
        <section className="card">
          <div className="row justify-between">
            <div className="stack">
              <span className="badge">Sif Anda aktif</span>
              <h1>{rp(current.expected)}</h1>
              <p className="muted">
                Saldo tunai sejak {date(current.opened_at)}
              </p>
            </div>
            <div className="row">
              <button onClick={() => select(current.id)}>
                Periksa dan tutup sif
              </button>
              <button className="primary" onClick={() => go("Kasir")}>
                Ke kasir <Glyph name="arrow-right" />
              </button>
            </div>
          </div>
        </section>
      ) : (
        data && (
          <section className="card">
            <div>
              <h2>Buka sif baru</h2>
              <p className="mt-1 muted">
                Hitung uang tunai di laci sebelum mulai berjualan.
              </p>
            </div>
            <OpenShift onOpened={() => go("Kasir")} />
          </section>
        )
      )}
      <section className="card ledger">
        <h2>Riwayat sif</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Kasir",
                  "Mulai",
                  "Selesai",
                  "Saldo awal",
                  "Saldo akhir",
                  "Selisih",
                  "Detail",
                ].map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data?.map((x) => (
                <tr key={x.id}>
                  <td>
                    <strong>{x.name}</strong>
                  </td>
                  <td>{date(x.opened_at)}</td>
                  <td>
                    {x.closed_at ? (
                      date(x.closed_at)
                    ) : (
                      <span className="badge">Aktif</span>
                    )}
                  </td>
                  <td>{rp(x.opening_cash)}</td>
                  <td>{x.actual_cash === null ? "—" : rp(x.actual_cash)}</td>
                  <td>{x.discrepancy === null ? "—" : rp(x.discrepancy)}</td>
                  <td>
                    <button onClick={() => select(x.id)}>
                      Detail <Glyph name="chevron-right" size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data && !data.length && <p className="empty-state">Belum ada sif.</p>}
      </section>
    </>
  );
}
export function Receipt({
  r,
  u,
  done,
}: {
  r: s.Receipt;
  u: s.User;
  done: () => void;
}) {
  const [width, set] = useState(u.paper_width || 58);
  const lines = [
    u.business,
    u.address,
    u.phone,
    s.queueLabel(r.queue_number) ? "ANTRIAN " + s.queueLabel(r.queue_number) : "",
    r.number,
    date(r.created_at),
    r.cashier_name,
    r.order_type === "takeaway" ? "Bungkus" : "Di tempat",
    r.repair_reference,
    r.status === "completed"
      ? "LUNAS"
      : r.status === "cancelled"
        ? "DIBATALKAN"
        : "DIKEMBALIKAN",
    r.refund_reason,
    "------------------------",
    ...r.items.flatMap((i) => [
      i.name,
      i.options?.join(", "),
      i.note,
      `${i.quantity} × ${rp(i.price)} = ${rp(i.quantity * i.price)}`,
    ]),
    "------------------------",
    "Subtotal " + rp(r.subtotal),
    "Diskon " + rp(r.discount),
    "TOTAL " + rp(r.total),
    r.deposit ? "DP " + r.deposit_method + " " + rp(r.deposit) : "",
    r.payment_method.toUpperCase() + " " + rp(r.paid),
    "Kembali " + rp(r.change),
    u.receipt_footer,
  ]
    .filter(Boolean)
    .join("\n");
  return (
    <div className="stack mx-auto">
      <article className="paper" style={{ width: width + "mm" }}>
        <div className="receipt-head">
          {u.logo && (
            <img
              className="receipt-logo"
              alt=""
              crossOrigin="use-credentials"
              src={base + "/api/file/logo/" + u.merchant_id}
            />
          )}
          {u.business && <div className="receipt-business">{u.business}</div>}
          {u.address && <div>{u.address}</div>}
          {u.phone && <div>{u.phone}</div>}
          {s.queueLabel(r.queue_number) && (
            <div className="receipt-queue">ANTRIAN {s.queueLabel(r.queue_number)}</div>
          )}
          <div>{r.number}</div>
          <div>{date(r.created_at)}</div>
          <div>{r.cashier_name}</div>
          <div>{r.order_type === "takeaway" ? "Bungkus" : "Di tempat"}</div>
          {r.repair_reference && <div>{r.repair_reference}</div>}
          <div data-status={r.status}>
            {r.status === "completed"
              ? "LUNAS"
              : r.status === "cancelled"
                ? "DIBATALKAN"
                : "DIKEMBALIKAN"}
          </div>
          {r.refund_reason && <div>{r.refund_reason}</div>}
        </div>
        <div className="receipt-sep">------------------------</div>
        {r.items.map((i, n) => (
          <div className="receipt-item" key={n}>
            <div className="receipt-row">
              <span>{i.name}</span>
              <span>{rp(i.quantity * i.price)}</span>
            </div>
            {i.options?.length ? <div className="receipt-sub">{i.options.join(", ")}</div> : null}
            {i.note && <div className="receipt-sub">{i.note}</div>}
            <div className="receipt-sub">
              {i.quantity} × {rp(i.price)}
            </div>
          </div>
        ))}
        <div className="receipt-sep">------------------------</div>
        <div className="receipt-row"><span>Subtotal</span><span>{rp(r.subtotal)}</span></div>
        <div className="receipt-row"><span>Diskon</span><span>{rp(r.discount)}</span></div>
        <div className="receipt-row receipt-total"><span>TOTAL</span><span>{rp(r.total)}</span></div>
        {r.deposit ? (
          <div className="receipt-row"><span>DP {r.deposit_method}</span><span>{rp(r.deposit)}</span></div>
        ) : null}
        <div className="receipt-row">
          <span>{r.payment_method.toUpperCase()}</span><span>{rp(r.paid)}</span>
        </div>
        <div className="receipt-row"><span>Kembali</span><span>{rp(r.change)}</span></div>
        {u.receipt_footer && <div className="receipt-foot">{u.receipt_footer}</div>}
      </article>
      <div className="row">
        <select
          aria-label="Lebar struk"
          value={width}
          onChange={(e) => set(+e.target.value)}
        >
          <option value={58}>58 mm</option>
          <option value={80}>80 mm</option>
        </select>
        <button onClick={() => print()}>Cetak</button>
        <a
          className="btn"
          href={"https://wa.me/?text=" + encodeURIComponent(lines)}
          target="_blank"
          rel="noreferrer"
        >
          WhatsApp
        </a>
        <button className="primary" onClick={done}>
          Selesai
        </button>
      </div>
    </div>
  );
}
export function History({ u, go, query }: { query: string; u: s.User; go: (id: string) => void }) {
  const [filter, set] = useState<s.z.input<typeof s.history.input>>({ q: query }),
    [r, show] = useState<s.Receipt>();
  const { data, error, refresh } = useLoad(
    () => call(s.history, filter),
    JSON.stringify(filter),
  );
  const shifts = useLoad(() => call(s.shifts, {}));
  const h = shifts.data?.find((h) => !h.closed_at && h.user_id === u.id);
  if (r)
    return (
      <div className="detail-grid">
        <section className="stack">
          <button className="link" onClick={() => show(undefined)}>
            <Glyph name="arrow-left" />
            Semua transaksi
          </button>
          <div className="card">
            <h2>
              {r.status === "completed"
                ? "Pembayaran berhasil"
                : r.status === "cancelled"
                  ? "Dibatalkan"
                  : "Dikembalikan"}
            </h2>
            <b>{s.queueLabel(r.queue_number) ? "Antrian " + s.queueLabel(r.queue_number) + " · " : ""}{r.number}</b>
            <small>
              {date(r.created_at)} · {r.cashier_name}
            </small>
            <div className="row justify-between">
              Total <strong>{rp(r.total)}</strong>
            </div>
            <p>
              {r.payment_method === "cash" ? "Tunai" : "QRIS"} ·{" "}
              {r.order_type === "takeaway" ? "Bungkus" : "Di tempat"}
            </p>
          </div>
          {u.permissions.refund && h && r.status === "completed" && (
            <Form
              title="Koreksi penuh"
              submit="Catat koreksi"
              onSave={async (f) => {
                await call(s.reverse, {
                  id: r.id,
                  shift_id: h.id,
                  status: f.type === "refunded" ? "refunded" : "cancelled",
                  reason: f.reason,
                  returned: true,
                });
                show(undefined);
                refresh();
              }}
            >
              <select aria-label="Jenis koreksi transaksi" name="type">
                <option value="refunded">Pengembalian</option>
                <option value="cancelled">Pembatalan</option>
              </select>
              <Field name="reason" label="Alasan" />
              <Field
                label="Dana sudah dikembalikan penuh"
                type="checkbox"
                required
              />
            </Form>
          )}
        </section>
        <section className="card">
          <h2>Struk</h2>
          <Receipt r={r} u={u} done={() => show(undefined)} />
        </section>
      </div>
    );
  return (
    <>
      <div className="row justify-between">
        <h1>Riwayat transaksi</h1>
        <button className="primary" onClick={() => go("Kasir")}>
          <Glyph name="plus" size={16} />
          Transaksi baru
        </button>
      </div>
      <section className="card ledger">
        <div className="filters">
          <label>
            Nomor transaksi
            <input
              aria-label="Nomor struk"
              placeholder="Cari nomor"
              value={filter.q}
              onChange={(e) =>
                set({ ...filter, q: e.target.value, before: undefined })
              }
            />
          </label>
          <label>
            Tanggal
            <input
              aria-label="Tanggal transaksi"
              type="date"
              onChange={(e) =>
                set({
                  ...filter,
                  day: e.target.value || undefined,
                  before: undefined,
                })
              }
            />
          </label>
          <label>
            Pembayaran
            <select
              aria-label="Metode pembayaran"
              onChange={(e) =>
                set({
                  ...filter,
                  method: (e.target.value || undefined) as typeof filter.method,
                  before: undefined,
                })
              }
            >
              <option value="">Semua metode</option>
              <option value="cash">Tunai</option>
              <option value="qris">QRIS</option>
            </select>
          </label>
        </div>
        {error ? <LoadError error={error} retry={refresh} /> : !data && <Loading label="Memuat transaksi…" />}
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Transaksi</th>
                <th>Kasir</th>
                <th>Metode</th>
                <th>Status</th>
                <th>Nilai awal</th>
                <th aria-label="Detail" />
              </tr>
            </thead>
            <tbody>
              {data?.map((a) => (
                <tr key={a.id}>
                  <td>
                    <b>{s.queueLabel(a.queue_number) ? s.queueLabel(a.queue_number) + " · " : ""}{a.number}</b>
                    <small>{date(a.created_at)}</small>
                  </td>
                  <td>{a.cashier_name}</td>
                  <td>{a.payment_method === "cash" ? "Tunai" : "QRIS"}</td>
                  <td>
                    <span className="badge" data-status={a.status}>
                      {a.status === "completed"
                        ? "Selesai"
                        : a.status === "cancelled"
                          ? "Dibatalkan"
                          : "Dikembalikan"}
                    </span>
                  </td>
                  <td>
                    <strong>{rp(a.total)}</strong>
                  </td>
                  <td>
                    <Action
                      run={async () =>
                        show(await call(s.readSale, { id: a.id }))
                      }
                    >
                      Struk <Glyph name="chevron-right" size={16} />
                    </Action>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data && !data.length && (
          <p className="empty-state">Belum ada transaksi yang sesuai.</p>
        )}
      </section>
      {data?.length === 100 && (
        <button onClick={() => set({ ...filter, before: data.at(-1)?.id })}>
          Lebih lama
        </button>
      )}
      {filter.before && (
        <button onClick={() => set({ ...filter, before: undefined })}>
          Terbaru
        </button>
      )}
    </>
  );
}
