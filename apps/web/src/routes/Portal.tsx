import { Glyph } from "../lib/Glyph";
import { Mode } from "../lib/Appearance";
import { useState } from "react";
import * as s from "@pos/shared";
import { date, call, rp } from "../lib/api";
import { Form, Field, useLoad, Loading, LoadError } from "../lib/ui";
const [, , slug, path, token] = location.pathname.split("/");
export function Portal() {
  return (
    <div className="portal">
      {path === "penawaran" ? <Offer /> : <Lookup />}
    </div>
  );
}
function TrackingHeader({ shop }: { shop?: string }) {
  return (
    <header>
      <div className="row">
        <span className="shop-icon">
          <Glyph name="store" size={24} />
        </span>
        <div className="grow min-w-0">
          <p className="text-xs font-bold tracking-widest uppercase">
            Layanan servis
          </p>
          <h1>{shop || slug}</h1>
        </div>
        <Mode />
      </div>
    </header>
  );
}
function Offer() {
  const { data, error, refresh } = useLoad(() =>
    call(s.offer, { slug, token }),
  );
  const [result, set] = useState("");
  if (result)
    return (
      <>
        <TrackingHeader shop={data?.shop} />
        <article className="card">
          <Glyph name="circle-check" />
          <h1>{result}</h1>Keputusan Anda sudah tercatat.
          <a className="btn" href={"/servis/" + slug}>
            Cek status servis
          </a>
        </article>
      </>
    );
  if (!data)
    return (
      <>
        <TrackingHeader />
        {error ? (
          <LoadError error={error} retry={refresh} />
        ) : (
          <Loading label="Memuat penawaran…" />
        )}
      </>
    );
  return (
    <>
      <TrackingHeader shop={data.shop} />
      <Form
        submit="Kirim keputusan"
        onSave={async (f) => {
          const decision = f.choice === "approved" ? "approved" : "rejected";
          await call(s.decide, { slug, token, decision, confirmed: true });
          set(
            decision === "approved" ? "Biaya disetujui" : "Penawaran ditolak",
          );
        }}
      >
        <b className="row accent">
          <Glyph name="receipt-text" size={16} />
          {data.number}
        </b>
        <h1>Penawaran servis</h1>
        <b className="muted">{data.device}</b>
        <div className="p-4 rounded-xl bg-[var(--bg)]">
          <h2>Hasil pemeriksaan</h2>
          {data.diagnosis}
        </div>
        <h2>Rincian biaya</h2>
        {data.lines.map((l, i) => (
          <p key={i} className="row justify-between">
            <span>{l.name}</span> {l.quantity > 1 ? l.quantity + " × " : ""}
            {rp(l.price)}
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
    </>
  );
}
function Lookup() {
  const shop = useLoad(() => call(s.publicShop, { slug }));
  const [requestKey] = useState(() => crypto.randomUUID());
  const [sent, setSent] = useState<{ number: string; token: string }>();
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
    ["received", "queued"].includes(v)
      ? 0
      : v === "ready"
        ? 2
        : v === "completed"
          ? 3
          : v === "requested" || v === "request_rejected"
            ? -1
            : 1;
  if (sent)
    return (
      <>
        <TrackingHeader shop={shop.data?.shop} />
        <section className="card">
          <Glyph name="circle-check" />
          <h1>Pengajuan terkirim</h1>
          <p className="muted leading-relaxed">
            Toko akan memeriksa dan menerima pengajuan Anda. Simpan tautan
            pelacakan ini untuk melihat status dan nomor tiket resmi setelah
            diterima.
          </p>
          <a className="btn primary" href={"/servis/" + slug + "/t/" + sent.token}>
            Lihat status pengajuan
          </a>
        </section>
      </>
    );
  return (
    <>
      <TrackingHeader shop={t?.shop || shop.data?.shop} />
      {!token && !t && (
        <section className="card">
          <div>
            <h1>Ajukan servis</h1>
            <p className="muted mt-2 leading-relaxed">
              Isi data barang Anda, toko akan menerima pengajuan dan memberi
              nomor tiket resmi.
            </p>
          </div>
          {shop.error ? (
            <LoadError error={shop.error} retry={shop.refresh} />
          ) : (
            <Form
              submit="Kirim pengajuan"
              onSave={async (f) => {
                setSent(
                  await call(s.publicRequest, {
                    slug,
                    request_key: requestKey,
                    name: f.name,
                    phone: f.phone,
                    device: f.device,
                    complaint: f.complaint,
                  }),
                );
                return "Pengajuan terkirim.";
              }}
            >
              <Field name="name" label="Nama" />
              <Field name="phone" label="WhatsApp" inputMode="tel" placeholder="08…" />
              <Field name="device" label="Barang" list="servis-categories" />
              <datalist id="servis-categories">
                {(shop.data?.categories || []).map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </datalist>
              <Field name="complaint" label="Keluhan" />
            </Form>
          )}
        </section>
      )}
      {!token && !t && (
        <section className="card">
          <div>
            <h1>Cek status servis</h1>
            <p className="muted mt-2 leading-relaxed">
              Masukkan nomor tiket pada nota dan empat angka terakhir nomor HP
              yang terdaftar saat menyerahkan barang.
            </p>
          </div>
          <Form
            submit="Cek status servis"
            onSave={async ({ number, suffix }) => {
              set({ number, suffix });
              return "Permintaan diproses.";
            }}
          >
            <Field name="number" label="Nomor tiket" />
            <Field
              name="suffix"
              label="4 angka terakhir nomor HP"
              placeholder="8821"
              inputMode="numeric"
              pattern="[0-9]{4}"
            />
          </Form>
          <p className="scan-note">
            <Glyph name="qr-code" />
            Punya nota dengan kode QR? Pindai untuk langsung melihat rincian
            servis dan biaya.
          </p>
        </section>
      )}
      {error && (
        <p className="card" role="alert">
          {error}
        </p>
      )}
      {t && (
        <section className="card">
          <b className="row accent">
            <Glyph name="receipt-text" size={16} />
            {t.number}
          </b>
          <h1>
            {t.device} {t.brand} {t.model}
          </h1>
          <strong className="notice row accent">
            <Glyph name="wrench" />
            {s.stages[t.status]}
          </strong>
          {t.status === "requested" && (
            <p className="muted">
              Pengajuan menunggu diterima toko. Nomor tiket resmi terbit
              setelah diterima.
            </p>
          )}
          {t.status === "request_rejected" && (
            <p className="muted">
              Pengajuan ditolak toko. Hubungi toko untuk keterangan lebih
              lanjut.
            </p>
          )}
          {!["cancelled", "unrepairable", "requested", "request_rejected"].includes(t.status) &&
            t.labels.map((l, i) => {
              const time = t.times.find((x) => stage(x.status) === i);
              return (
                <div
                  key={i}
                  className={
                    i <= stage(t.status)
                      ? "progress-step accent"
                      : "progress-step muted"
                  }
                >
                  <b>
                    {i < stage(t.status) ? (
                      <Glyph name="check" size={14} />
                    ) : (
                      i + 1
                    )}
                  </b>
                  <div>
                    {l}
                    {time && (
                      <small className="block mt-1">
                        {date(time.created_at)}
                      </small>
                    )}
                  </div>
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
          {!!t.total && t.status !== "requested" && (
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
          {!token && (
            <a className="btn" href={"/servis/" + slug}>
              Cek tiket lain
            </a>
          )}
        </section>
      )}
    </>
  );
}
