import { Rupiah } from "../lib/Rupiah";
import { Glyph } from "../lib/Glyph";
import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import * as s from "@pos/shared";
import { call, base, encode, rp, date, Failure } from "../lib/api";
import {
  Field,
  Form,
  useLoad,
  type Fields,
  Loading,
  LoadError,
} from "../lib/ui";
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
        label="Alamat /servis/ · terkunci setelah tiket pertama"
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
      <details>
        <summary>Detail (opsional)</summary>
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
          label="Empat tahap (tetap)"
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
      </details>
    </Form>
  );
}
const notes = (f: Fields, t?: s.Ticket) => ({
  technician_id: t?.technician_id ?? null,
  internal_note: f.internal || null,
  public_note: f.public || null,
  expected_date: f.day || null,
});
function Notes({ t }: { t?: s.Ticket }) {
  return (
    <>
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
      title="Terima servis"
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
          brand: f.brand || null,
          model: f.model || null,
          serial: f.serial || null,
          condition: f.condition || null,
          accessories: f.accessories || null,
          priority: !!f.priority,
          photo: await encode(form),
          warranty_days: c.repair_warranty_days,
          extra: Object.fromEntries(
            c.repair_fields.map((x, i) => [x, f["extra" + i] || ""]),
          ),
        });
        open(id);
      }}
    >
      <section className="card stack">
        {!existing && (
          <>
            <Field name="name" label="Nama pelanggan" />
            <Field name="phone" label="WhatsApp" />
          </>
        )}
        <Field label="Barang" name="device" list="categories" />
        <datalist id="categories">
          {c.repair_categories.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </datalist>
        <Field label="Keluhan" name="complaint" />
        <details>
          <summary>Detail (opsional)</summary>
          <div className="stack">
            <label>
              Pelanggan lama
              <select value={existing} onChange={(e) => set(e.target.value)}>
                <option value="">Baru</option>
                {b.customers.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name} · {x.phone}
                  </option>
                ))}
              </select>
            </label>
            {!existing && (
              <Field name="address" label="Alamat" required={false} />
            )}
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
            <Notes />
            <Field label="Prioritas" type="checkbox" name="priority" />
          </div>
        </details>
      </section>
    </Form>
  );
}
// Group the loaded tickets using RepairController's labels. No revenue or due-date estimates.
const ticketGroups = [
  ["Pengajuan", "bell", ["requested"]],
  ["Diterima", "clock-3", ["received", "queued"]],
  [
    "Dikerjakan",
    "wrench",
    [
      "inspecting",
      "approval",
      "rejected",
      "waiting_parts",
      "repairing",
      "testing",
    ],
  ],
  ["Siap diambil", "package-check", ["ready"]],
  ["Selesai", "circle-check", ["completed", "cancelled", "unrepairable", "request_rejected"]],
] as const;
function RequestQr({ slug, business }: { slug: string; business: string }) {
  const url = location.origin + "/servis/" + slug;
  const download = () => {
    const svg = document.getElementById("request-qr")?.querySelector("svg");
    if (!svg) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 1280;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#111111";
      ctx.textAlign = "center";
      ctx.font = "bold 56px sans-serif";
      ctx.fillText(business, 512, 110, 920);
      ctx.font = "44px sans-serif";
      ctx.fillText("Scan untuk ajukan servis", 512, 180, 920);
      ctx.drawImage(img, 112, 230, 800, 800);
      ctx.font = "36px sans-serif";
      ctx.fillText(url, 512, 1120, 920);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "qr-pengajuan-servis-" + slug + ".png";
        a.click();
        URL.revokeObjectURL(a.href);
      });
    };
    img.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(svg));
  };
  return (
    <section className="card row">
      <span id="request-qr">
        <QRCodeSVG size={112} level="M" marginSize={4} value={url} />
      </span>
      <div className="grow">
        <h2>QR pengajuan servis</h2>
        <p className="muted">
          Tempel di toko. Pelanggan scan, isi nama/WA/barang/keluhan, lalu
          pengajuan masuk ke kotak Pengajuan di sini.
        </p>
        <small>{url}</small>
      </div>
      <button onClick={download}>Unduh QR (PNG)</button>
    </section>
  );
}
export function Workshop({ u }: { u: s.User }) {
  const config = useLoad(() => call(s.repairConfig, {})),
    { data: b, error, refresh } = useLoad(() => call(s.workshop, {}));
  const [selected, open] = useState<number>(),
    [query, search] = useState(""),
    [group, setGroup] = useState<readonly string[]>([]),
    [keyword, findCustomer] = useState(""),
    [customers, showCustomers] = useState(false);
  const c = config.data;
  if (!b || !c)
    return error || config.error ? (
      <LoadError
        error={error || config.error}
        retry={() => {
          refresh();
          config.refresh();
        }}
      />
    ) : (
      <Loading label="Memuat servis…" />
    );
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
          ← Daftar servis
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
        ) : error ? (
          <LoadError error={error} retry={refresh} />
        ) : (
          <Loading label="Memuat tiket…" />
        )}
      </>
    );
  if (customers)
    return (
      <>
        <button
          className="justify-self-start"
          onClick={() => showCustomers(false)}
        >
          ← Daftar servis
        </button>
        <div className="row justify-between">
          <h1>Pelanggan servis</h1>
          <button className="primary" onClick={() => open(0)}>
            <Glyph name="plus" />
            Pelanggan baru
          </button>
        </div>
        <div className="card customer-directory">
          <input
            type="search"
            placeholder="Nama atau nomor WhatsApp"
            aria-label="Nama atau nomor WhatsApp"
            value={keyword}
            onChange={(e) => findCustomer(e.target.value)}
          />
          {b.customers
            .filter((r) =>
              (r.name + " " + r.phone)
                .toLowerCase()
                .includes(keyword.toLowerCase()),
            )
            .map((r) => (
              <details key={r.id}>
                <summary>
                  <span className="avatar">
                    {r.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="grow">
                    {r.name}
                    <small className="block">{r.phone}</small>
                  </span>
                  <span className="accent">Riwayat</span>
                </summary>
                <div className="row my-3">
                  {b.tickets
                    .filter((t) => t.customer_id === r.id)
                    .map((t) => (
                      <button key={t.id} onClick={() => open(t.id)}>
                        {t.number} · {t.device}
                      </button>
                    ))}
                </div>
                <Form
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
              </details>
            ))}
        </div>
      </>
    );
  const filtered = b.tickets.filter((x) => {
    const r = b.customers.find((y) => y.id === x.customer_id);
    return (
      (!group.length || group.includes(x.status)) &&
      [x.number, x.device, r?.name, r?.phone]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase())
    );
  });
  return (
    <>
      <div className="row">
        <div className="mr-auto">
          <h1>Ringkasan servis</h1>
          {c.repair_slug && (
            <a
              className="font-semibold"
              target="_blank"
              rel="noreferrer"
              href={"/servis/" + c.repair_slug}
            >
              Halaman pengajuan + pelacakan pelanggan ↗
            </a>
          )}
        </div>
        <button onClick={() => showCustomers(true)}>
          <Glyph name="users" size={16} />
          Pelanggan
        </button>
        <button className="primary" onClick={() => open(0)}>
          <Glyph name="plus" size={16} /> Terima servis
        </button>
      </div>
      {c.repair_slug && <RequestQr slug={c.repair_slug} business={u.business || "Servis"} />}
      <div className="ticket-groups">
        {ticketGroups.map(([name, icon, states]) => (
          <button
            key={name}
            aria-pressed={states === group}
            onClick={() => setGroup(states === group ? [] : states)}
          >
            <span className="row justify-between">
              <strong>
                {
                  b.tickets.filter((x) => states.some((v) => v === x.status))
                    .length
                }
              </strong>
              <Glyph name={icon} />
            </span>
            {name}
          </button>
        ))}
      </div>
      <div className="row">
        <h2 className="mr-auto">
          {ticketGroups.find((x) => x[2] === group)?.[0] || "Semua tiket"}{" "}
          <span className="badge">{filtered.length}</span>
        </h2>
        <button
          onClick={() => {
            setGroup([]);
            search("");
          }}
        >
          Semua tiket
        </button>
      </div>
      <section className="ticket-list card">
        <div className="row">
          <input
            value={query}
            className="grow"
            aria-label="Cari tiket"
            placeholder="No. tiket, pelanggan, barang…"
            onChange={(e) => search(e.target.value)}
          />
        </div>
        {!filtered.length && (
          <p className="p-4 muted">Tidak ada tiket yang sesuai.</p>
        )}
        {filtered.map((x) => {
          const r = b.customers.find((y) => y.id === x.customer_id);
          return (
            <button key={x.id} onClick={() => open(x.id)}>
              <span>
                <b className="accent">{x.number}</b>{" "}
                {x.priority && !s.terminalStates.includes(x.status) && (
                  <span className="badge">Prioritas</span>
                )}
                <br />
                {x.device} {x.brand} {x.model}
              </span>
              <span>{r?.name}</span>
              <span>
                <span className="badge">{s.stages[x.status]}</span>
                <br />
                <small>
                  {x.expected_date} {x.sale_id ? "Lunas" : rp(x.total)}
                </small>
              </span>
              <Glyph name="chevron-right" size={16} />
            </button>
          );
        })}
      </section>
    </>
  );
}
type Detail = Props & { t: s.Ticket };
// Progres servis: segmented 4 tahap, bisa diklik atau digeser (slider).
const stageSteps = ["received", "repairing", "ready", "completed"] as const;
const stageOf = (status: s.Ticket["status"]) =>
  ["received", "queued"].includes(status)
    ? "received"
    : status === "ready"
      ? "ready"
      : status === "completed"
        ? "completed"
        : "repairing";
function StageSlider({ t }: { t: s.Ticket }) {
  const [sel, setSel] = useState<string>(t.status);
  const allowed = new Set<string>([t.status, ...s.next(t)]);
  const idx = stageSteps.indexOf(stageOf(sel as s.Ticket["status"]));
  const pick = (v: string) => allowed.has(v) && setSel(v);
  return (
    <div className="stage-slider">
      {t.decision !== "approved" && <p className="notice">Simpan catatan tanpa memajukan pekerjaan. Biaya perlu disetujui dahulu.</p>}
      <input type="hidden" name="status" value={sel} />
      <div className="stage-segments" role="radiogroup" aria-label="Tahap pekerjaan">
        {stageSteps.map((v, i) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={sel === v}
            disabled={!allowed.has(v)}
            className={
              (i <= idx && stageSteps.includes(sel as never) ? "done " : "") +
              (sel === v ? "active" : "")
            }
            onClick={() => pick(v)}
          >
            {s.stages[v]}
          </button>
        ))}
      </div>
      <input
        type="range"
        min={0}
        max={3}
        step={1}
        value={idx}
        aria-label="Geser tahap pekerjaan"
        onChange={(e) => pick(stageSteps[+e.target.value])}
      />
      {["cancelled", "unrepairable"]
        .filter((v) => allowed.has(v))
        .map((v) => (
          <button
            key={v}
            type="button"
            className={sel === v ? "primary" : ""}
            onClick={() => pick(v)}
          >
            {s.stages[v as s.Ticket["status"]]}
          </button>
        ))}
      {sel === "completed" && !t.sale_id && (
        <small>Selesai hanya sesudah dilunasi.</small>
      )}
    </div>
  );
}

function Ticket(props: Detail) {
  const { t, c, b, u, refresh } = props;
  const customer = b.customers.find((r) => r.id === t.customer_id)!;
  const url = location.origin + "/cek/" + c.repair_slug + "/",
    link = url + "t/" + t.token;
  const wa = "https://wa.me/" + customer.phone + "?text=";
  const closed = s.terminalStates.includes(t.status);
  const [label, showLabel] = useState(false);
  const { data, error } = useLoad(() => call(s.events, { id: t.id }));
  return (
    <>
      <div className="repair-grid">
        <div className="stack">
          <article className="card">
            <div className="row">
              <b className="accent">{t.number}</b>
              <span className="badge">{s.stages[t.status]}</span>
            </div>
            <h1>
              {t.device} {t.brand} {t.model}
            </h1>
            <small>{t.status === "requested" ? "Diajukan" : "Diterima"} {date(t.created_at)}</small>
            <p>
              <small>Keluhan</small>
              <br />
              {t.complaint}
            </p>
            <div className="repair-fields">
              <p>
                <small>Pemilik barang</small>
                <br />
                {customer.name} · {customer.phone}
              </p>
              <p>
                <small>Garansi</small>
                <br />
                {t.warranty_days} hari
              </p>
            </div>
          </article>
          {t.status === "requested" && (
            <article className="card stack">
              <h2>Pengajuan dari pelanggan</h2>
              <p className="muted">
                Terima untuk menerbitkan nomor tiket resmi, atau tolak
                pengajuan ini.
              </p>
              <div className="row">
                <button
                  className="primary"
                  onClick={async () => {
                    await call(s.requestDecision, {
                      id: t.id,
                      revision: t.revision,
                      accept: true,
                    });
                    refresh();
                  }}
                >
                  Terima pengajuan
                </button>
                <button
                  onClick={async () => {
                    await call(s.requestDecision, {
                      id: t.id,
                      revision: t.revision,
                      accept: false,
                    });
                    refresh();
                  }}
                >
                  Tolak
                </button>
              </div>
            </article>
          )}
          {!closed && t.status !== "requested" && (
            <Form
              title="Progres pekerjaan"
              onSave={async (f) => {
                await call(s.progress, {
                  id: t.id,
                  revision: t.revision,
                  status: f.status as s.Ticket["status"],
                  ...notes(f, t),
                });
                refresh();
              }}
            >
              <StageSlider key={t.id + ":" + t.revision} t={t} />
              <details>
                <summary>Detail (opsional)</summary>
                <Notes t={t} />
              </details>
            </Form>
          )}
          <article className="card">
            <h2>Tagihan {rp(t.total)}</h2>
            <p>{t.diagnosis}</p>
            {t.lines?.map((l, i) => (
              <div key={i}>
                {l.name} · {l.product_id ? l.quantity + " × " : ""}
                {rp(l.price)}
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
                {v.snapshot.lines?.map((l, i) => (
                  <p key={i}>
                    {l.name}
                    {l.product_id ? " × " + l.quantity : ""} · {rp(l.price)}
                  </p>
                ))}
              </details>
            ))}
          </article>
          {!closed && !t.sale_id && t.status !== "requested" && <Quote {...props} />}
        </div>
        <aside className="stack">
          {!closed && t.status !== "requested" && <Payments {...props} />}
          <div className="card">
            <h2>Pelacakan pelanggan</h2>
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
            {t.status !== "requested" && (
              <button
                onClick={() => {
                  showLabel(true);
                  setTimeout(() => {
                    print();
                    showLabel(false);
                  }, 50);
                }}
              >
                Cetak label 58mm
              </button>
            )}
            {label && (
              <section className="paper label58" style={{ width: "58mm" }}>
                <b style={{ fontSize: 16 }}>{t.number}</b>
                <br />
                {customer.name} · {customer.phone}
                <br />
                {t.device} {t.brand} {t.model}
                <br />
                {t.complaint}
                <br />
                <QRCodeSVG size={96} level="M" marginSize={2} value={link} />
              </section>
            )}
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
          </div>
          <article className="card">
            <h2>Riwayat tiket</h2>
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
        </aside>
      </div>
    </>
  );
}
function Quote({ t, refresh }: Detail) {
  const { data, error } = useLoad(() => call(s.catalog, {}));
  type Line =
    | { product_id: number; price: number; quantity: number }
    | { name: string; price: number };
  const [lines, set] = useState<Line[]>(
    (t.lines || []).map((l) =>
      l.product_id
        ? { product_id: l.product_id, price: l.price, quantity: l.quantity }
        : { name: l.name, price: l.price },
    ),
  );
  return (
    <Form
      title="Penawaran baru"
      submit="Simpan penawaran"
      onSave={async (f) => {
        await call(s.quote, {
          id: t.id,
          revision: t.revision,
          diagnosis: f.diagnosis,
          approval: !!t.approval_expires_at || !!f.approval,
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
      <button
        type="button"
        onClick={() => set([...lines, { name: "", price: 0 }])}
      >
        + Tambah baris bebas
      </button>
      <select
        value=""
        onChange={(e) => {
          const p = data?.find((p) => p.id === +e.target.value);
          if (p)
            set([...lines, { product_id: p.id, quantity: 1, price: p.price }]);
        }}
      >
        <option value="">+ Tambah dari katalog (opsional)</option>
        {data
          ?.filter(
            (p) =>
              p.usage !== "sale" &&
              p.available &&
              p.active &&
              !p.archived_at &&
              !p.variants.length &&
              !p.modifiers.length &&
              !lines.some((l) => "product_id" in l && l.product_id === p.id),
          )
          .map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {rp(p.price)}
            </option>
          ))}
      </select>
      {lines.map((l, i) => {
        if (!("product_id" in l))
          return (
            <div key={i}>
              <Field
                label="Nama"
                value={l.name}
                onChange={(e) =>
                  set(
                    lines.map((x) =>
                      x === l ? { ...l, name: e.target.value } : x,
                    ),
                  )
                }
              />
              <Rupiah
                label="Harga"
                min={0}
                value={l.price}
                onValue={(raw) =>
                  set(
                    lines.map((x) =>
                      x === l ? { ...l, price: +raw } : x,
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
            <Rupiah
              label="Harga"
              readOnly={!p?.flexible_price}
              value={l.price}
              onValue={(raw) =>
                set(
                  lines.map((x) =>
                    x === l ? { ...l, price: +raw } : x,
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
      <Field
        label="Minta persetujuan pelanggan via tautan (opsional)"
        type="checkbox"
        name="approval"
        disabled={!!t.approval_expires_at}
        defaultChecked={!!t.approval_expires_at}
      />
      <b>
        Total{" "}
        {rp(
          lines.reduce(
            (n, l) => n + l.price * ("quantity" in l ? l.quantity : 1),
            0,
          ),
        )}
      </b>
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
          <Rupiah label="DP (Rp)" name="amount" min={1} />
          {choice}
        </Form>
      )}
      {t.deposit_id && u.permissions.refund && (
        <details>
          <summary>Kembalikan DP</summary>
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
        </details>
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
            window.dispatchEvent(new Event("pos-notifications"));
          }}
        >
          {remaining > 0 && choice}
          {method === "cash" && remaining > 0 && (
            <Rupiah
              label="Diterima"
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
