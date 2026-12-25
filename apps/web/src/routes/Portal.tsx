import { useState } from "react";
import * as s from "@pos/shared";
import { date, call, rp } from "../lib/api";
import { Form, Field, useLoad } from "../lib/ui";
const [, , slug, path, token] = location.pathname.split("/");
export function Portal() {
  return (
    <div className="mx-auto max-w-lg stack">
      {path === "penawaran" ? <Offer /> : <Lookup />}
    </div>
  );
}
function Offer() {
  const { data, error } = useLoad(() => call(s.offer, { slug, token }));
  const [result, set] = useState("");
  if (result)
    return (
      <article className="card">
        <h2>{result}</h2>Keputusan Anda sudah tercatat.
      </article>
    );
  if (!data) return <p>{error || "Memuat penawaran…"}</p>;
  return (
    <Form
      title={"Penawaran · " + data.shop}
      submit="Kirim keputusan"
      onSave={async (f) => {
        const decision = f.choice === "approved" ? "approved" : "rejected";
        await call(s.decide, { slug, token, decision, confirmed: true });
        set(decision === "approved" ? "Biaya disetujui" : "Penawaran ditolak");
      }}
    >
      <p>
        {data.number} · {data.device}
      </p>
      <h3>{data.diagnosis}</h3>
      {data.lines.map((l, i) => (
        <p key={i}>
          {l.name} · {l.quantity} × {rp(l.price)}
        </p>
      ))}
      <b>
        Total {rp(data.total)} · DP {rp(data.deposit)}
      </b>
      <small>Berlaku sampai {date(data.approval_expires_at)} WIB</small>
      <label>
        Keputusan
        <select name="choice" required>
          <option value="">Pilih keputusan</option>
          <option value="approved">Setuju</option>
          <option value="rejected">Tolak</option>
        </select>
      </label>
      <Field
        label="Saya telah membaca dan mengonfirmasi pilihan ini"
        required
        type="checkbox"
      />
    </Form>
  );
}
function Lookup() {
  const [input, set] = useState({ number: "", suffix: "" });
  const { data: t, error } = useLoad(
    () =>
      token
        ? call(s.track, { slug, token })
        : input.number
          ? call(s.track, { slug, ...input })
          : Promise.resolve(null),
    JSON.stringify(input),
  );
  const stage = (v: string) =>
    v === "received"
      ? 0
      : v === "queued"
        ? 1
        : ["ready", "completed"].includes(v)
          ? 3
          : 2;
  return (
    <>
      {!token && (
        <Form
          title="Lacak servis"
          submit="Periksa"
          onSave={async ({ number, suffix }) => {
            set({ number, suffix });
            return "Permintaan diproses.";
          }}
        >
          <Field name="number" label="Nomor tiket" />
          <Field
            name="suffix"
            label="4 digit terakhir WhatsApp"
            inputMode="numeric"
            pattern="[0-9]{4}"
          />
        </Form>
      )}
      {error}
      {t && (
        <section className="card">
          <small>
            {t.shop} / {t.number}
          </small>
          <h1>
            {t.device} {t.brand} {t.model}
          </h1>
          <strong className="notice">{s.stages[t.status]}</strong>
          {!["cancelled", "unrepairable"].includes(t.status) &&
            t.labels.map((l, i) => {
              const time = t.times.find((x) => stage(x.status) === i);
              return (
                <div
                  key={i}
                  className={i <= stage(t.status) ? "accent" : "muted"}
                >
                  {i <= stage(t.status) ? "●" : "○"} {l}{" "}
                  {time && <small>{date(time.created_at)}</small>}
                </div>
              );
            })}
          {t.completed_at ? (
            <p>Diserahkan {date(t.completed_at)}</p>
          ) : (
            t.expected_date && <p>Estimasi {t.expected_date}</p>
          )}
          {t.public_note && <p>{t.public_note}</p>}
          {t.warranty_until && <b>Garansi hingga {t.warranty_until}</b>}
          {!!t.deposit && <p>DP {rp(t.deposit)}</p>}
          {!!t.total && (
            <p>
              Biaya {rp(t.total)} ·{" "}
              {t.paid ? "Lunas" : "Sisa " + rp(t.total - (t.deposit || 0))}
            </p>
          )}
          {t.phone && (
            <a className="btn" href={"https://wa.me/" + t.phone}>
              Hubungi toko
            </a>
          )}
        </section>
      )}
    </>
  );
}
