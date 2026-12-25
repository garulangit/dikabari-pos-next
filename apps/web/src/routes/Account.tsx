import { Configure, Workshop } from "./Workshop";
import { Reports, Plan, Renewal } from "./Reports";
import { Terminal } from "./Terminal";
import { Shifts, History, Settings } from "./Sales";
import { Catalog } from "./Catalog";
import { useState } from "react";
import * as s from "@pos/shared";
import { call, date, Failure } from "../lib/api";
import { Form, Field, Action, useLoad } from "../lib/ui";
function Credentials() {
  return (
    <>
      <Field name="name" label="Nama lengkap" />
      <Field
        name="username"
        label="Username"
        pattern="[A-Za-z0-9_]&#123;4,40&#125;"
      />
      <Field
        name="password"
        label="Kata sandi · minimal 10 karakter dengan huruf dan angka"
        type="password"
        minLength={10}
      />
      <Field name="repeat" label="Ulangi kata sandi" type="password" />
    </>
  );
}
export function Login() {
  const [signup, set] = useState(location.pathname === "/register");
  return (
    <div className="mx-auto max-w-md py-6 stack">
      <div>
        <p className="accent font-bold">DIKABARI / KASIR</p>
        <h1>{signup ? "Daftarkan usaha" : "Selamat datang"}</h1>
      </div>
      <Form
        key={String(signup)}
        submit={signup ? "Kirim pendaftaran" : "Masuk"}
        onSave={async (f) => {
          const { username, password, name, business, phone } = f;
          if (signup) {
            if (password !== f.repeat)
              throw new Failure("Kata sandi berbeda.", 422);
            await call(s.register, {
              username,
              password,
              name,
              business,
              phone,
            });
            return "Pendaftaran diterima. Tunggu persetujuan superadmin sebelum masuk.";
          }
          await call(s.login, { username, password });
          location.replace("/");
        }}
      >
        {signup ? (
          <>
            <Field name="business" label="Nama usaha" />
            <Field name="phone" label="WhatsApp" pattern="[0-9]{9,15}" />
            <Credentials />
          </>
        ) : (
          <>
            <Field
              label="Username atau email"
              name="username"
              autoComplete="username"
            />
            <Field
              label="Kata sandi"
              type="password"
              name="password"
              autoComplete="current-password"
            />
          </>
        )}
      </Form>
      <button onClick={() => set(!signup)}>
        {signup ? "Kembali ke halaman masuk" : "Daftarkan usaha baru"}
      </button>
    </div>
  );
}
export function Admin() {
  const { data, error, refresh } = useLoad(() => call(s.businesses, {}));
  return (
    <div className="stack">
      <Plan />
      <h2>Daftar usaha</h2>
      {error}
      {data?.map((b) => (
        <article key={b.id} className="card">
          <h3>
            {b.name} · {b.username}
          </h3>
          <p>
            {b.phone} · {b.approval} {b.until && date(b.until)}
          </p>
          <Renewal b={b} refresh={refresh} />
          {b.approval === "pending" && (
            <div className="row">
              {(["trial", "reject"] as const).map((action) => (
                <Action
                  key={action}
                  run={async () => {
                    if (confirm("Proses pendaftaran " + b.name + "?")) {
                      await call(s.approve, {
                        id: b.id,
                        revision: b.revision,
                        action,
                      });
                      refresh();
                    }
                  }}
                >
                  {action === "trial" ? "Setujui uji coba" : "Tolak"}
                </Action>
              ))}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
function Staff() {
  const { data, error, refresh } = useLoad(() => call(s.staff, {}));
  const logs = useLoad(() => call(s.logs, {}));
  return (
    <>
      <Form
        title="Tambah kasir"
        onSave={async ({ name, username, password, repeat }) => {
          if (password !== repeat)
            throw new Failure("Kata sandi berbeda.", 422);
          await call(s.hire, { name, username, password });
          refresh();
        }}
      >
        <Credentials />
      </Form>
      <section className="card">
        <h2>Tim kasir</h2>
        {error}
        {data?.map((r) => (
          <div className="row justify-between" key={r.id}>
            {r.name} · {r.username}
            <Action
              run={async () => {
                await call(s.toggle, { id: r.id, active: !r.active });
                refresh();
              }}
            >
              {r.active ? "Nonaktifkan" : "Aktifkan"}
            </Action>
          </div>
        ))}
        <details>
          <summary>Aktivitas terakhir</summary>
          {logs.error}
          {logs.data?.map((r, i) => (
            <p key={i}>
              {date(r.created_at)} · ID {r.user_id} {r.action}
            </p>
          ))}
        </details>
      </section>
    </>
  );
}
export function Account({ u }: { u: s.User }) {
  return (
    <div className="tiles">
      <Form
        title="Ganti kata sandi"
        onSave={async ({ current, password }) => {
          await call(s.change, { current, password });
          location.reload();
        }}
      >
        <Field name="current" type="password" label="Kata sandi lama" />
        <Field
          name="password"
          type="password"
          label="Kata sandi baru · minimal 10 karakter dengan huruf dan angka"
        />
      </Form>
      {u.enabled && u.role === "owner" && (
        <>
          <Settings u={u} />
          <Configure />
          <Staff />
        </>
      )}
    </div>
  );
}
export function Workspace({ u }: { u: s.User }) {
  const admin = u.role === "superadmin";
  const [page, go] = useState(
    admin ? "Platform" : u.enabled ? "Kasir" : "Akun",
  );
  const tabs = admin
    ? ["Platform", "Akun"]
    : u.enabled && u.role === "owner"
      ? [
          "Kasir",
          "Sif",
          "Riwayat",
          ...(u.repairs_enabled ? ["Servis"] : []),
          "Katalog",
          "Laporan",
          "Akun",
        ]
      : u.enabled
        ? [
            "Kasir",
            "Sif",
            "Riwayat",
            ...(u.repairs_enabled ? ["Servis"] : []),
            "Akun",
          ]
        : ["Akun"];
  return (
    <div className="stack">
      <nav>
        <strong className="mr-auto">
          {u.business || "Platform"} / {u.name}
        </strong>
        {tabs.map((t) => (
          <button
            key={t}
            className={t === page ? "primary" : ""}
            onClick={() => go(t)}
          >
            {t}
          </button>
        ))}
        <Action
          run={async () => {
            await call(s.logout, {});
            location.replace("/login");
          }}
        >
          Keluar
        </Action>
      </nav>
      {!admin && (
        <small>
          {u.enabled ? "Aktif hingga" : "Akses berakhir"}{" "}
          {u.until && date(u.until)}
        </small>
      )}
      {page === "Platform" && <Admin />}
      {page === "Kasir" && <Terminal go={go} u={u} />}
      {page === "Sif" && <Shifts go={go} u={u} />}
      {page === "Riwayat" && <History u={u} />}
      {page === "Servis" && <Workshop u={u} />}
      {page === "Laporan" && <Reports />}
      {page === "Katalog" && <Catalog />}
      {page === "Akun" && <Account u={u} />}
    </div>
  );
}
