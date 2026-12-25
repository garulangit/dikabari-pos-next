import { Layout, Icon } from "../lib/Appearance";
import { Challenge } from "../lib/Challenge";
import { Configure, Workshop } from "./Workshop";
import { Reports, Plan, Renewal } from "./Reports";
import { Terminal } from "./Terminal";
import { Shifts, History, Settings } from "./Sales";
import { Catalog } from "./Catalog";
import { useEffect, useState } from "react";
import * as s from "@pos/shared";
import { call, date, Failure } from "../lib/api";
import { Form, Field, Action, useLoad } from "../lib/ui";
function Credentials({ staff = false }: { staff?: boolean }) {
  return (
    <>
      <Field name="name" label="Nama lengkap" />
      <Field
        name="username"
        label={staff ? "Username atau email" : "Username"}
        pattern={staff ? undefined : "[A-Za-z0-9_]{4,40}"}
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
  const [attempt, retry] = useState(0);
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
          const challenge = f["cf-turnstile-response"];
          try {
            if (signup) {
              if (password !== f.repeat)
                throw new Failure("Kata sandi berbeda.", 422);
              await call(
                s.register,
                {
                  username,
                  password,
                  name,
                  business,
                  phone,
                },
                challenge,
              );
              return "Pendaftaran diterima. Tunggu persetujuan superadmin sebelum masuk.";
            }
            await call(s.login, { username, password }, challenge);
            location.replace("/");
          } finally {
            retry((x) => x + 1);
          }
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
        <Challenge key={attempt} action={signup ? "register" : "login"} />
      </Form>
      {!signup && <a href="/forgot-password">Lupa kata sandi?</a>}
      <button onClick={() => set(!signup)}>
        {signup ? "Kembali ke halaman masuk" : "Daftarkan usaha baru"}
      </button>
    </div>
  );
}
export function Admin() {
  const [query, search] = useState(""),
    [filter, choose] = useState(""),
    [limit, more] = useState(20);
  const { data, error, refresh } = useLoad(() => call(s.businesses, {}));
  return (
    <div className="stack platform">
      <Plan />
      <Form title="Kirim notifikasi ke semua usaha" submit="Kirim notifikasi" onSave={async (f) => { await call(s.notify, { title: f.title, body: f.body || "", merchant_id: null }); return "Notifikasi terkirim."; }}>
        <Field name="title" label="Judul" />
        <Field name="body" label="Isi pesan" required={false} />
      </Form>
      <h2>Daftar usaha</h2>
      <div className="row">
        <input
          className="grow"
          aria-label="Cari usaha"
          placeholder="Cari nama, nomor atau username"
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Status usaha"
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">Semua</option>
          <option value="pending">Menunggu</option>
          <option value="rejected">Ditolak</option>
          <option value="suspended">Ditangguhkan</option>
          <option value="expired">Kedaluwarsa</option>
          <option value="active">Aktif</option>
        </select>
      </div>
      {error}
      {data
        ?.filter(
          (b) =>
            [b.name, b.phone, b.username]
              .join(" ")
              .toLowerCase()
              .includes(query.toLowerCase()) &&
            (!filter ||
              (b.suspended
                ? "suspended"
                : b.approval !== "approved"
                  ? b.approval
                  : b.until && Date.parse(b.until) > Date.now()
                    ? "active"
                    : "expired") === filter),
        )
        .slice(0, limit)
        .map((b) => (
          <article key={b.id} className="card">
            <h3>
              {b.name} · {b.username}
            </h3>
            <p>
              {b.phone}{" "}
              <span className="badge">
                {b.suspended
                  ? "Ditangguhkan"
                  : b.approval === "pending"
                    ? "Menunggu persetujuan"
                    : b.approval === "rejected"
                      ? "Ditolak"
                      : b.until && Date.parse(b.until) > Date.now()
                        ? "Aktif"
                        : "Kedaluwarsa"}
              </span>{" "}
              {b.until && date(b.until)}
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
      {data && data.length > limit && (
        <button onClick={() => more(limit + 20)}>Lebih banyak</button>
      )}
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
        onSave={async ({ name, username, password, repeat, current }) => {
          if (password !== repeat)
            throw new Failure("Kata sandi berbeda.", 422);
          await call(s.hire, { name, username, password, current });
          refresh();
        }}
      >
        <Credentials staff />
        <Field name="current" label="Kata sandi pemilik" type="password" />
      </Form>
      <section className="card">
        <h2>Tim kasir</h2>
        {error}
        {data?.map((r) => (
          <div className="row justify-between" key={r.id}>
            {r.name} · {r.username || r.email}
            <details>
              <summary>Ubah kasir</summary>
              <Form
                onSave={async (f) => {
                  await call(s.changeStaff, {
                    id: r.id,
                    current: f.current,
                    name: f.name,
                    password: f.password || undefined,
                  });
                  refresh();
                }}
              >
                <Field label="Nama" name="name" defaultValue={r.name} />
                <Field
                  name="password"
                  type="password"
                  label="Kata sandi baru (opsional)"
                  required={false}
                />
                <Field
                  name="current"
                  type="password"
                  label="Kata sandi pemilik"
                />
              </Form>
            </details>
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
    <>
      <Layout />
      <div className="tiles">
      <section className="card">
        <h2>{u.name}</h2>
        <p className="muted">{u.business || "Platform"} · {u.role === "owner" ? "Pemilik" : u.role === "cashier" ? "Kasir" : "Superadmin"}</p>
        <Action run={async () => { await call(s.logout, {}); location.replace("/login"); }}>
          <Icon name="Keluar" /> Keluar
        </Action>
      </section>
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
    </>
  );
}
export function Workspace({
  u,
  onPage,
}: {
  u: s.User;
  onPage?: (title: string) => void;
}) {
  const admin = u.role === "superadmin";
  const [page, go] = useState(
    admin ? "Platform" : u.enabled && u.role === "owner" ? "Dashboard" : u.enabled ? "Kasir" : "Akun",
  );
  const tabs = admin
    ? ["Platform", "Akun"]
    : u.enabled && u.role === "owner"
      ? [
          "Dashboard",
          "Kasir",
          "Sif",
          "Riwayat",
          ...(u.repairs_enabled ? ["Servis"] : []),
          "Katalog",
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
  useEffect(() => {
    onPage?.(page === "Dashboard" ? "Dasbor" : page);
  }, [page, onPage]);
  const roleLabel =
    u.role === "owner"
      ? "Pemilik"
      : u.role === "cashier"
        ? "Kasir"
        : "Superadmin";
  return (
    <div className="stack">
      <div className="rail no-print">
        <strong className="row rail-brand">
          <img className="size-9 rounded-lg" src="/icons/192.png" alt="" />
          DIKABARI <b>POS</b>
        </strong>
        <div className="identity-card">
          <Icon name={admin ? "Platform" : "toko"} />
          <span>
            <strong>{u.business || "Platform"}</strong>
            <small>{roleLabel}</small>
          </span>
        </div>
        <nav aria-label="Menu utama">
          {tabs.flatMap((t) => [
            ...(t === "Dashboard" || t === "Kasir" && u.role !== "owner" || t === "Platform" ? [<small className="nav-group" key={"g-" + t}>{admin ? "PLATFORM" : "TRANSAKSI"}</small>] : []),
            ...(t === "Katalog" ? [<small className="nav-group" key="g-usaha">PENGATURAN USAHA</small>] : []),
            (
            <button
              key={t}
              aria-current={t === page ? "page" : undefined}
              data-menu={t}
              onClick={() => {
                go(t);
                window.scrollTo(0, 0);
              }}
            >
              <Icon name={t} />
              {t}
            </button>
            ),
          ])}
        </nav>
        <span className="rail-foot">
          <Action
            run={async () => {
              await call(s.logout, {});
              location.replace("/login");
            }}
          >
            <Icon name="Keluar" /> Keluar
          </Action>
        </span>
      </div>
      <div className="page-title">
        {!admin && (
          <small className="badge">
            {u.enabled ? "Aktif hingga" : "Akses berakhir"}{" "}
            {u.until && date(u.until)}
          </small>
        )}
      </div>
      {page === "Platform" && <Admin />}
      {page === "Kasir" && <Terminal go={go} u={u} />}
      {page === "Sif" && <Shifts go={go} u={u} />}
      {page === "Riwayat" && <History u={u} />}
      {page === "Servis" && <Workshop u={u} />}
      {page === "Dashboard" && <Reports go={go} />}
      {page === "Katalog" && <Catalog />}
      {page === "Akun" && <Account u={u} />}
    </div>
  );
}
export function Recovery() {
  const reset = location.pathname === "/reset-password";
  return (
    <div className="stack max-w-md mx-auto">
      <Form
        title="Pemulihan akun email"
        submit={reset ? "Ganti kata sandi" : "Kirim tautan"}
        onSave={async (f) => {
          if (!reset) {
            await call(s.forgot, { email: f.email });
            return "Jika akun aktif terdaftar, periksa email Anda. Tautan berlaku 60 menit.";
          }
          if (f.password !== f.repeat)
            throw new Failure("Kata sandi berbeda.", 422);
          await call(s.reset, {
            email: f.email,
            password: f.password,
            token: location.hash.slice(1),
          });
          location.replace("/login");
        }}
      >
        <Field label="Email akun" name="email" type="email" />
        {reset && (
          <>
            <Field label="Kata sandi baru" name="password" type="password" />
            <Field label="Ulangi kata sandi" name="repeat" type="password" />
          </>
        )}
      </Form>
      <p>
        Akun tanpa email perlu bantuan pemilik toko atau pengelola platform.
      </p>
      <a className="btn" href="/login">
        Kembali masuk
      </a>
    </div>
  );
}
