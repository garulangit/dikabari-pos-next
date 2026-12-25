import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import * as s from "@pos/shared";
import { call, base, encode, rp, date, Failure } from "../lib/api";
import { Action, Field, Form, useLoad, type Fields } from "../lib/ui";
import { Receipt, QR } from "./Sales";
type Board = s.z.output<typeof s.workshop.output>;
type Config = s.z.output<typeof s.repairConfig.output>;
type Props = { u: s.User; c: Config; b: Board; refresh: () => void };
const split = (v: string) =>
  v
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
export function Configure() {
  const { data: c, error } = useLoad(() => call(s.repairConfig, {}));
  if (!c) return <p>{error}</p>;
  return (
    <Form
      title="Pengaturan servis"
      onSave={async (f) => {
        await call(s.configure, {
          repairs_enabled: !!f.on,
          repair_slug: f.slug || null,
          repair_prefix: f.prefix.toUpperCase(),
          repair_warranty_days: +f.days,
          repair_phone: f.phone.replace(/^(\+62|0)/, "62") || null,
          repair_terms: f.terms,
          repair_message: f.message,
          repair_labels: split(f.labels),
          repair_categories: split(f.categories),
          repair_fields: split(f.fields),
          repair_show_logo: !!f.logo,
        });
        location.reload();
      }}
    >
      <Field
        label="Aktifkan servis"
        type="checkbox"
        name="on"
        defaultChecked={c.repairs_enabled}
      />
      <Field
        label="Alamat /cek/ · terkunci setelah tiket pertama"
        name="slug"
        defaultValue={c.repair_slug || ""}
        placeholder="nama-toko"
      />
      <Field
        label="Awalan tiket"
        name="prefix"
        defaultValue={c.repair_prefix}
      />
      <Field
        label="WhatsApp toko"
        name="phone"
        required={false}
        defaultValue={c.repair_phone || ""}
      />
      <Field
        label="Garansi (hari)"
        name="days"
        type="number"
        defaultValue={c.repair_warranty_days}
      />
      <Field
        label="Tampilkan logo"
        name="logo"
        type="checkbox"
        defaultChecked={c.repair_show_logo}
      />
      <Field
        label="Ketentuan servis"
        name="terms"
        required={false}
        defaultValue={c.repair_terms || ""}
      />
      <Field
        label="Pesan WhatsApp"
        name="message"
        required={false}
        defaultValue={c.repair_message || ""}
      />
      <Field
        label="Empat tahap, pisahkan dengan koma"
        name="labels"
        defaultValue={c.repair_labels.join(", ")}
      />
      <Field
        label="Jenis perangkat, pisahkan dengan koma"
        name="categories"
        required={false}
        defaultValue={c.repair_categories.join(", ")}
      />
      <Field
        label="Kolom tambahan, pisahkan dengan koma"
        name="fields"
        required={false}
        defaultValue={c.repair_fields.join(", ")}
      />
    </Form>
  );
}
const notes = (f: Fields) => ({
  technician_id: +f.tech || null,
  internal_note: f.internal || null,
  public_note: f.public || null,
  expected_date: f.day || null,
});
function Notes({ b, t }: { b: Board; t?: s.Ticket }) {
  return (
    <>
      <label>
        Teknisi
        <select name="tech" defaultValue={t?.technician_id || ""}>
          <option value="">Belum ditugaskan</option>
          {b.techs
            .filter((x) => x.active || x.id === t?.technician_id)
            .map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
        </select>
      </label>
      <Field
        label="Estimasi selesai"
        type="date"
        required={false}
        name="day"
        defaultValue={t?.expected_date || ""}
      />
      <Field
        label="Catatan internal"
        required={false}
        name="internal"
        defaultValue={t?.internal_note || ""}
      />
      <Field
        label="Catatan pelanggan"
        required={false}
        name="public"
        defaultValue={t?.public_note || ""}
      />
    </>
  );
}
function Customer({ r }: { r?: Board["customers"][number] }) {
  return (
    <>
      <Field name="name" label="Nama pelanggan" defaultValue={r?.name} />
      <Field name="phone" label="WhatsApp" defaultValue={r?.phone} />
      <Field
        name="address"
        label="Alamat"
        required={false}
        defaultValue={r?.address || ""}
      />
    </>
  );
}
function Intake({
  b,
  c,
  open,
}: {
  b: Board;
  c: Config;
  open: (id: number) => void;
}) {
  const [key] = useState(() => crypto.randomUUID()),
    [existing, set] = useState("");
  return (
    <Form
      title="Penerimaan perangkat"
      submit="Terbitkan tiket"
      onSave={async (f, form) => {
        const { id } = await call(s.intake, {
          intake_key: key,
          ...(existing
            ? { customer_id: +existing }
            : { name: f.name, phone: f.phone, address: f.address }),
          ...notes(f),
          device: f.device,
          complaint: f.complaint,
          brand: f.brand,
          model: f.model,
          serial: f.serial,
          condition: f.condition,
          accessories: f.accessories,
          priority: !!f.priority,
          photo: await encode(form),
          warranty_days: +f.warranty,
          extra: Object.fromEntries(
            c.repair_fields.map((x, i) => [x, f["extra" + i]]),
          ),
        });
        open(id);
      }}
    >
      <label>
        Pelanggan
        <select value={existing} onChange={(e) => set(e.target.value)}>
          <option value="">Baru</option>
          {b.customers.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} · {x.phone}
            </option>
          ))}
        </select>
      </label>
      {!existing && <Customer />}
      <Field label="Perangkat" name="device" list="categories" />
      <datalist id="categories">
        {c.repair_categories.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </datalist>
      <Field label="Keluhan" name="complaint" />
      {Object.entries({
        brand: "Merek",
        model: "Model",
        serial: "Nomor seri",
        condition: "Kondisi",
        accessories: "Kelengkapan",
      }).map(([k, v]) => (
        <Field key={k} label={v} name={k} required={false} />
      ))}
      {c.repair_fields.map((x, i) => (
        <Field key={x} label={x} name={"extra" + i} required={false} />
      ))}
      <Field
        label="Foto penerimaan privat"
        name="photo"
        type="file"
        required={false}
      />
      <Field
        label="Garansi (hari)"
        type="number"
        name="warranty"
        defaultValue={c.repair_warranty_days}
      />
      <Field label="Prioritas" type="checkbox" name="priority" />
      <Notes b={b} />
    </Form>
  );
}
export function Workshop({ u }: { u: s.User }) {
  const config = useLoad(() => call(s.repairConfig, {})),
    { data: b, error, refresh } = useLoad(() => call(s.workshop, {}));
  const [selected, open] = useState<number>(),
    [query, search] = useState(""),
    [status, set] = useState("");
  const c = config.data;
  if (!b || !c) return <p>{error || config.error || "Memuat servis…"}</p>;
  const t = b.tickets.find((x) => x.id === selected);
  const props = { b, c, u, refresh };
  if (selected !== undefined)
    return (
      <>
        <button
          onClick={() => {
            open(undefined);
            refresh();
          }}
        >
          ← Antrean
        </button>
        {selected === 0 ? (
          <Intake
            c={c}
            b={b}
            open={(id) => {
              refresh();
              open(id);
            }}
          />
        ) : t ? (
          <Ticket
            key={[t.id, t.revision, t.deposit, t.sale_id].join("/")}
            t={t}
            {...props}
          />
        ) : (
          error || "Memuat tiket…"
        )}
      </>
    );
  return (
    <>
      <div className="row">
        <h1 className="mr-auto">
          Servis ·{" "}
          {b.tickets.filter((t) => !s.terminalStates.includes(t.status)).length}{" "}
          aktif
        </h1>
        <button className="primary" onClick={() => open(0)}>
          + Terima barang
        </button>
      </div>
      <div className="row">
        <input
          className="grow"
          aria-label="Cari tiket"
          placeholder="Tiket, perangkat, pelanggan, teknisi"
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Status servis"
          onChange={(e) => set(e.target.value)}
        >
          <option value="">Semua status</option>
          {Object.entries(s.stages).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <div className="tiles">
        {b.tickets.map((x) => {
          const r = b.customers.find((y) => y.id === x.customer_id),
            tech = b.techs.find((y) => y.id === x.technician_id);
          return (
            (!status || x.status === status) &&
            [x.number, x.device, r?.name, r?.phone, tech?.name]
              .join(" ")
              .toLowerCase()
              .includes(query.toLowerCase()) && (
              <article key={x.id} className="card">
                <small>
                  {x.priority ? "★ Prioritas · " : ""}
                  {x.number}
                </small>
                <h3>
                  {r?.name} · {x.device}
                </h3>
                <p>
                  {tech?.name} {x.expected_date} ·{" "}
                  {x.sale_id ? "Lunas" : rp(x.total)}
                </p>
                <button onClick={() => open(x.id)}>
                  {s.stages[x.status]} →
                </button>
              </article>
            )
          );
        })}
      </div>
      {u.role === "owner" && (
        <details>
          <summary>Teknisi</summary>
          <Form
            title="Tambah teknisi"
            onSave={async (f) => {
              await call(s.tech, { name: f.name, active: true });
              refresh();
            }}
          >
            <Field label="Nama" name="name" />
          </Form>
          {b.techs.map((x) => (
            <Action
              key={x.id}
              run={async () => {
                await call(s.tech, { ...x, active: !x.active });
                refresh();
              }}
            >
              {x.name} · {x.active ? "Nonaktifkan" : "Aktifkan"}
            </Action>
          ))}
        </details>
      )}
      <details>
        <summary>Pelanggan</summary>
        <div className="tiles">
          {b.customers.map((r) => (
            <Form
              key={r.id}
              onSave={async (f) => {
                await call(s.updateCustomer, {
                  id: r.id,
                  name: f.name,
                  phone: f.phone,
                  address: f.address,
                });
                refresh();
              }}
            >
              <Customer r={r} />
            </Form>
          ))}
        </div>
      </details>
    </>
  );
}
type Detail = Props & { t: s.Ticket };
function Ticket(props: Detail) {
  const { t, c, b, u, refresh } = props;
  const customer = b.customers.find((r) => r.id === t.customer_id)!;
  const url = location.origin + "/cek/" + c.repair_slug + "/",
    link = url + "t/" + t.token;
  const wa = "https://wa.me/" + customer.phone + "?text=";
  const closed = s.terminalStates.includes(t.status);
  const { data, error } = useLoad(() => call(s.events, { id: t.id }));
  return (
    <>
      <div className="tiles">
        <div className="stack">
          <section className="paper" style={{ width: u.paper_width + "mm" }}>
            {c.repair_show_logo && u.logo && (
              <img
                alt=""
                className="size-14"
                crossOrigin="use-credentials"
                src={base + "/api/file/logo/" + u.merchant_id}
              />
            )}
            <h3>{u.business}</h3>
            {t.number} · {date(t.created_at)}
            <br />
            {customer.name} · {customer.phone}
            <br />
            {t.device} {t.brand} {t.model}
            <br />
            {t.serial} {t.condition} {t.accessories}
            <p>{t.complaint}</p>
            <p>
              DP {rp(t.deposit)} ·{" "}
              {t.sale_id ? "Lunas" : "Estimasi " + rp(t.total)}
            </p>
            {c.repair_terms}
            <QRCodeSVG size={144} level="M" marginSize={4} value={link} />
            {url}
          </section>
          <button onClick={() => print()}>Cetak nota QR</button>
          <a
            className="btn"
            href={
              wa +
              encodeURIComponent(
                [c.repair_message, t.number, s.stages[t.status], link].join(
                  " ",
                ),
              )
            }
            target="_blank"
            rel="noreferrer"
          >
            Bagikan pelacakan
          </a>
          <article className="card">
            <h3 className="badge">{s.stages[t.status]}</h3>
            {t.internal_note}
            {Object.entries(t.extra || {}).map(([k, v]) => (
              <p key={k}>
                {k} · {v}
              </p>
            ))}
            {t.photo && (
              <img
                alt="Penerimaan"
                crossOrigin="use-credentials"
                src={base + "/api/file/repairs/" + t.id}
              />
            )}
            {t.warranty_until && <p>Garansi hingga {t.warranty_until}</p>}
            {error}
            {data?.events.map((e, i) => (
              <small key={i}>
                {date(e.created_at)} · {s.stages[e.status]} {e.message}
              </small>
            ))}
          </article>
        </div>
        <div className="stack">
          {!closed && (
            <Form
              title="Progres"
              onSave={async (f) => {
                await call(s.progress, {
                  id: t.id,
                  revision: t.revision,
                  status: f.status as s.Ticket["status"],
                  ...notes(f),
                });
                refresh();
              }}
            >
              <select name="status">
                {[t.status, ...s.next(t)].map((v) => (
                  <option key={v} value={v}>
                    {s.stages[v as s.Ticket["status"]]}
                  </option>
                ))}
              </select>
              <Notes b={b} t={t} />
            </Form>
          )}
          <article className="card">
            <h2>Tagihan {rp(t.total)}</h2>
            <p>{t.diagnosis}</p>
            {t.lines?.map((l) => (
              <div key={l.product_id}>
                {l.name} · {l.quantity} × {rp(l.price)}
              </div>
            ))}
            {t.approval_token && (
              <>
                <a
                  href={
                    wa +
                    encodeURIComponent(
                      "Persetujuan biaya " +
                        t.number +
                        " " +
                        url +
                        "penawaran/" +
                        t.approval_token,
                    )
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="btn primary"
                >
                  Kirim penawaran
                </a>
                <small>Berlaku hingga {date(t.approval_expires_at!)}</small>
              </>
            )}
            {data?.versions.map((v) => (
              <details key={v.version}>
                <summary>
                  Versi {v.version} · {rp(v.snapshot.total)}
                </summary>
                {v.snapshot.diagnosis} {v.snapshot.decision}
                {v.snapshot.lines?.map((l) => (
                  <p key={l.product_id}>
                    {l.name} × {l.quantity} · {rp(l.price)}
                  </p>
                ))}
              </details>
            ))}
          </article>
          {!closed && !t.sale_id && <Quote {...props} />}
        </div>
        {!closed && <Payments {...props} />}
      </div>
    </>
  );
}
function Quote({ t, refresh }: Detail) {
  const { data, error } = useLoad(() => call(s.catalog, {}));
  const [lines, set] = useState(
    (t.lines || []).map(({ product_id, price, quantity }) => ({
      product_id,
      price,
      quantity,
    })),
  );
  return (
    <Form
      title="Penawaran baru"
      submit="Buat tautan persetujuan"
      onSave={async (f) => {
        await call(s.quote, {
          id: t.id,
          revision: t.revision,
          diagnosis: f.diagnosis,
          lines,
        });
        refresh();
      }}
    >
      <Field
        label="Diagnosis"
        name="diagnosis"
        defaultValue={t.diagnosis || ""}
      />
      {error}
      <select
        value=""
        onChange={(e) => {
          const p = data?.find((p) => p.id === +e.target.value);
          if (p)
            set([...lines, { product_id: p.id, quantity: 1, price: p.price }]);
        }}
      >
        <option value="">+ Tambah item tanpa opsi</option>
        {data
          ?.filter(
            (p) =>
              p.available &&
              p.active &&
              !p.archived_at &&
              !p.variants.length &&
              !p.modifiers.length &&
              !lines.some((l) => l.product_id === p.id),
          )
          .map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {rp(p.price)}
            </option>
          ))}
      </select>
      {lines.map((l, i) => {
        const p = data?.find((p) => p.id === l.product_id);
        return (
          <div key={i}>
            <b>{p?.name}</b>
            <Field
              label="Jumlah"
              type="number"
              min={1}
              value={l.quantity}
              onChange={(e) =>
                set(
                  lines.map((x) =>
                    x === l ? { ...l, quantity: +e.target.value } : x,
                  ),
                )
              }
            />
            <Field
              label="Harga"
              type="number"
              readOnly={!p?.flexible_price}
              value={l.price}
              onChange={(e) =>
                set(
                  lines.map((x) =>
                    x === l ? { ...l, price: +e.target.value } : x,
                  ),
                )
              }
            />
            <button
              type="button"
              onClick={() => set(lines.filter((x) => x !== l))}
            >
              Hapus
            </button>
          </div>
        );
      })}
      <b>Total {rp(lines.reduce((n, l) => n + l.price * l.quantity, 0))}</b>
    </Form>
  );
}
function Payments({ t, u, refresh }: Detail) {
  const { data } = useLoad(() => call(s.shifts, {}));
  const shift = data?.find((h) => h.user_id === u.id && !h.closed_at);
  const [key] = useState(() => crypto.randomUUID()),
    [method, set] = useState<"cash" | "qris">("cash"),
    [r, show] = useState<s.Receipt>();
  const remaining = t.total - t.deposit;
  if (r)
    return (
      <div className="fixed inset-0 overlay overflow-auto p-6 z-40">
        <Receipt r={r} u={u} done={refresh} />
      </div>
    );
  if (!shift || t.sale_id)
    return (
      <p>
        {t.sale_id
          ? "Sudah lunas. Lanjutkan serah terima."
          : "Buka sif Anda untuk pembayaran."}
      </p>
    );
  const request = {
    id: t.id,
    shift_id: shift.id,
    idempotency_key: key,
    payment_method: method,
    quote_version: t.quote_version,
  };
  const choice = (
    <>
      <select
        value={method}
        onChange={(e) => set(e.target.value as typeof method)}
      >
        <option value="cash">Tunai</option>
        <option value="qris">QRIS</option>
      </select>
      {method === "qris" && (
        <>
          <QR u={u} />
          <Field
            name="confirmed"
            label="Dana masuk sudah diverifikasi"
            type="checkbox"
            required
          />
        </>
      )}
    </>
  );
  return (
    <div className="stack">
      <h3>Uang muka {rp(t.deposit)}</h3>
      {!t.deposit && t.decision !== "rejected" && (
        <Form
          title="Terima DP"
          onSave={async (f) => {
            await call(s.deposit, {
              ...request,
              amount: +f.amount,
              qris_confirmed: !!f.confirmed,
            });
            refresh();
          }}
        >
          <Field label="Jumlah DP" name="amount" type="number" min={1} />
          {choice}
        </Form>
      )}
      {t.deposit_id && u.role === "owner" && (
        <Form
          title="Kembalikan DP"
          onSave={async (f) => {
            if (!t.deposit_id) throw new Failure("DP berubah", 422);
            await call(s.refund, {
              id: t.id,
              shift_id: shift.id,
              deposit_id: t.deposit_id,
              reason: f.reason,
              confirmed: true,
            });
            refresh();
          }}
        >
          <Field label="Alasan" name="reason" />
          <Field label="Sudah dikembalikan" type="checkbox" required />
        </Form>
      )}
      {t.status === "ready" && (
        <Form
          title={"Sisa " + rp(remaining)}
          submit="Lunasi"
          onSave={async (f) => {
            show(
              await call(s.settle, {
                ...request,
                deposit_id: t.deposit_id,
                paid: +f.paid || 0,
                qris_confirmed: !!f.confirmed,
              }),
            );
          }}
        >
          {remaining > 0 && choice}
          {method === "cash" && remaining > 0 && (
            <Field
              label="Diterima"
              type="number"
              name="paid"
              min={remaining}
              defaultValue={remaining}
            />
          )}
        </Form>
      )}
    </div>
  );
}
