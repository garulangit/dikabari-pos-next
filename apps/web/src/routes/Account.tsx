import { Glyph } from "../lib/Glyph";
import { Shell } from "../lib/Shell";
import { Layout } from "../lib/Appearance";
import { Install } from "../lib/Install";
import { Challenge } from "../lib/Challenge";
import { Configure, Workshop } from "./Workshop";
import { Reports, Plan, Renewal } from "./Reports";
import { Terminal } from "./Terminal";
import { Shifts, History, Settings } from "./Sales";
import { Catalog } from "./Catalog";
import { useEffect, useState } from "react";
import * as s from "@pos/shared";
import { base, call, date, Failure, encode } from "../lib/api";
import { Form, Field, Action, useLoad, Loading, LoadError } from "../lib/ui";
function GoogleMark() {
  return (
    <svg className="google-mark" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true" focusable="false">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/>
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/>
    </svg>
  );
}
function Credentials({ staff = false }: { staff?: boolean }) {
  return (
    <>
      <Field name="name" label={staff ? "Nama lengkap" : "Nama pemilik"} />
      {!staff && <Field name="phone" label="WhatsApp" pattern="[0-9]{9,15}" />}
      <Field
        name="username"
        label={
          staff
            ? "Username atau email"
            : "Username (4–40 huruf, angka atau garis bawah)"
        }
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
export function Login({ plan }: { plan: string }) {
  const [google, setGoogle] = useState(false);
  const params = new URLSearchParams(location.search);
  const googleNew = params.get("google") === "baru";
  const googleWaiting = params.get("google") === "menunggu";
  const googleInactive = params.get("google") === "belum-aktif";
  const waitingEmail = params.get("email") || "";
  const waitingBusiness = params.get("usaha") || "";
  useEffect(() => {
    fetch(base + "/api/auth/google/config").then((r) => r.json()).then((d) => setGoogle(!!d.enabled)).catch(() => {});
  }, []);
  const [show, reveal] = useState(false);
  const [attempt, retry] = useState(0);
  const [signup, set] = useState(location.pathname === "/register" || googleNew);
  if (googleWaiting || googleInactive) {
    return (
      <section className="auth-card card approval-card" role="status">
        <span className="auth-icon"><Glyph name="clock-3" size={24} /></span>
        <div>
          <h1>{googleWaiting ? "Menunggu persetujuan" : "Akun belum aktif"}</h1>
          <p className="muted mt-1">
            {googleWaiting
              ? "Pendaftaran Anda sudah diterima dan sedang dalam proses peninjauan. Anda belum bisa masuk ke kasir sampai usaha disetujui superadmin."
              : "Akun Google Anda sudah dikenali, tetapi usaha ini belum aktif. Hubungi superadmin bila status ini tidak sesuai."}
          </p>
        </div>
        <dl className="approval-details">
          {waitingEmail && <div><dt>Email Google</dt><dd>{waitingEmail}</dd></div>}
          {waitingBusiness && <div><dt>Usaha</dt><dd>{waitingBusiness}</dd></div>}
          <div><dt>Status</dt><dd>{googleWaiting ? "Menunggu persetujuan superadmin" : "Belum aktif"}</dd></div>
        </dl>
        <p className="muted">Setelah disetujui, masuk lagi dengan akun Google yang sama.</p>
        <a className="btn approval-back" href="/login">Kembali ke halaman login</a>
      </section>
    );
  }
  return (
    <section className={signup ? "auth-card card signup" : "auth-card card"}>
      {!signup && (
        <span className="auth-icon">
          <Glyph name="store" size={24} />
        </span>
      )}
      <div>
        <h1>{signup ? "Daftarkan usaha Anda" : "Selamat datang kembali"}</h1>
        <p className="muted mt-1">
          {signup ? plan : "Masuk ke akun DIKABARI POS Anda."}
        </p>
      </div>
      {{
        gagal: "Masuk dengan Google gagal. Coba lagi.",
        "sudah-tertaut": "Akun Google itu sudah tertaut ke akun lain.",
        "login-dulu": "Sesi berakhir. Masuk dulu, lalu tautkan Google dari menu Akun.",
        off: "Login Google belum dikonfigurasi.",
      }[params.get("google") || ""] && (
        <p className="notice" role="alert">
          {{
            gagal: "Masuk dengan Google gagal. Coba lagi.",
            "sudah-tertaut": "Akun Google itu sudah tertaut ke akun lain.",
            "login-dulu": "Sesi berakhir. Masuk dulu, lalu tautkan Google dari menu Akun.",
            off: "Login Google belum dikonfigurasi.",
          }[params.get("google") || ""]}
        </p>
      )}
      <Form
        key={String(signup)}
        submit={signup ? "Kirim pendaftaran" : "Masuk"}
        onSave={async (f) => {
          const { username, password, name, business, phone } = f;
          const challenge = f["cf-turnstile-response"];
          try {
            if (signup && googleNew) {
              const registered = await call(s.googleRegister, { business, phone }, challenge);
              location.replace("/login?" + new URLSearchParams({ google: "menunggu", email: registered.email, usaha: registered.business }));
              return "Pendaftaran diterima.";
            }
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
            <Field
              name="business"
              label="Nama usaha"
              placeholder="Contoh: Kedai Pagi"
              autoComplete="organization"
            />
            {googleNew ? (
              <Field name="phone" label="WhatsApp" pattern="[0-9]{9,15}" />
            ) : (
              <Credentials />
            )}
            <small>
              Baca <a href="/ketentuan">ketentuan layanan</a> dan{" "}
              <a href="/privasi">kebijakan privasi</a> sebelum mendaftar.
            </small>
          </>
        ) : (
          <>
            <Field
              label="Username atau email"
              name="username"
              autoComplete="username"
              placeholder="Username atau email lama"
            />
            <div>
              <div className="row justify-between mb-1">
                <label htmlFor="login-password">Kata sandi</label>
                <a href="/forgot-password">Lupa kata sandi?</a>
              </div>
              <div className="password-entry">
                <input
                  id="login-password"
                  name="password"
                  required
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Kata sandi Anda"
                />
                <button
                  type="button"
                  aria-label="Tampilkan kata sandi"
                  aria-pressed={show}
                  onClick={() => reveal(!show)}
                >
                  <Glyph name="eye" />
                </button>
              </div>
            </div>
          </>
        )}
        <Challenge key={attempt} action={signup ? "register" : "login"} />
      </Form>
      {google && !googleNew && (
        <>
          <div className="auth-divider" aria-hidden="true"><span>atau</span></div>
          <a className="google-button" href={base + "/api/auth/google/start"}>
            <GoogleMark />
            <span>Masuk dengan Google</span>
          </a>
        </>
      )}
      <p className="auth-switch muted">
        {signup ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
        <button
          onClick={() => {
            reveal(false);
            set(!signup);
          }}
        >
          {signup ? "Masuk" : "Daftar sekarang"}
        </button>
      </p>
    </section>
  );
}
const businessLabels: Record<string, string> = {
  active: "Aktif",
  pending: "Menunggu",
  expired: "Kedaluwarsa",
  suspended: "Ditangguhkan",
  rejected: "Ditolak",
};
function businessState(b: s.z.output<typeof s.businesses.output>[number]) {
  return b.suspended
    ? "suspended"
    : b.approval !== "approved"
      ? b.approval
      : b.until && Date.parse(b.until) > Date.now()
        ? "active"
        : "expired";
}
export function Admin() {
  const [query, search] = useState(""),
    [filter, choose] = useState(""),
    [limit, more] = useState(20);
  const { data, error, refresh } = useLoad(() => call(s.businesses, {}));
  const matches = data?.filter(
    (b) =>
      [b.name, b.phone, b.username]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (!filter || businessState(b) === filter),
  );
  return (
    <div className="stack platform">
      <section
        className="business-totals"
        aria-label="Jumlah usaha berdasarkan status"
      >
        {["active", "pending", "expired", "suspended"].map((key) => (
          <button
            key={key}
            onClick={() => choose(key === filter ? "" : key)}
            className="card"
            aria-pressed={key === filter}
          >
            <span className="badge" data-state={key}>
              {businessLabels[key]}
            </span>
            <strong>
              {data?.filter((b) => businessState(b) === key).length ?? "…"}
            </strong>
          </button>
        ))}
      </section>
      <div className="business-grid">
        <section className="card">
          <h2>
            Daftar usaha <small>({matches?.length ?? "…"})</small>
          </h2>
          <div className="row">
            <input
              className="grow"
              aria-label="Cari usaha"
              placeholder="Cari nama, nomor atau username"
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Status usaha"
              value={filter}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">Semua status</option>
              <option value="pending">Menunggu</option>
              <option value="rejected">Ditolak</option>
              <option value="suspended">Ditangguhkan</option>
              <option value="expired">Kedaluwarsa</option>
              <option value="active">Aktif</option>
            </select>
          </div>
          {error ? <LoadError error={error} retry={refresh} /> : !data && <Loading label="Memuat usaha…" />}
          {data && !matches?.length && !error && (
            <p className="muted">Tidak ada usaha yang sesuai.</p>
          )}
          {matches?.slice(0, limit).map((b) => (
            <details key={b.id} className="merchant-row">
              <summary>
                <span className="grow">
                  <b>{b.name}</b> <small>#{b.id}</small>
                  <small className="block mt-1">
                    {b.username} · {b.phone}
                  </small>
                </span>
                <span className="badge" data-state={businessState(b)}>
                  {businessLabels[businessState(b)] || b.approval}
                </span>
                <b className="accent ml-auto">Kelola ⌄</b>
              </summary>
              <div className="stack">
                <div className="row justify-between">
                  Akhir masa aktif <b>{b.until ? date(b.until) : "—"}</b>
                </div>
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
              </div>
            </details>
          ))}
          {matches && matches.length > limit && (
            <button onClick={() => more(limit + 20)}>Lebih banyak</button>
          )}
        </section>
        <aside className="stack">
          <Plan />
          <details className="card">
            <summary>Notifikasi usaha</summary>
            <Form
              title="Kirim notifikasi ke semua usaha"
              submit="Kirim notifikasi"
              onSave={async (f) => {
                await call(s.notify, {
                  title: f.title,
                  body: f.body || "",
                  merchant_id: null,
                });
                return "Notifikasi terkirim.";
              }}
            >
              <Field name="title" label="Judul" />
              <Field name="body" label="Isi pesan" required={false} />
            </Form>
          </details>
        </aside>
      </div>
    </div>
  );
}
const permLabels: [s.PermKey, string][] = [
  ["dashboard", "Dashboard"], ["katalog", "Katalog"], ["stok", "Stok"],
  ["laporan", "Laporan"], ["servis", "Servis"], ["diskon", "Diskon kasir"],
  ["refund", "Refund / void"],
];
function PermFields({ value }: { value?: s.Permissions }) {
  return (
    <fieldset>
      <legend>Hak akses (selain Kasir, Riwayat, Sif, Akun)</legend>
      {permLabels.map(([k, label]) => (
        <label key={k} className="row">
          <input type="checkbox" name={"perm_" + k} defaultChecked={value ? value[k] : k === "diskon"} />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
const readPerms = (f: Record<string, string>) =>
  Object.fromEntries(permLabels.map(([k]) => [k, f["perm_" + k] === "on"])) as s.Permissions;
function Staff() {
  const { data, error, refresh } = useLoad(() => call(s.staff, {}));

  return (
    <>
      <Form
        title="Tambah kasir"
        onSave={async (f) => {
          const { name, username, password, repeat, current } = f;
          if (password !== repeat)
            throw new Failure("Kata sandi berbeda.", 422);
          await call(s.hire, { name, username, password, current, permissions: readPerms(f) });
          refresh();
        }}
      >
        <Credentials staff />
        <PermFields />
        <Field name="current" label="Kata sandi pemilik" type="password" />
      </Form>
      <section className="card">
        <h2>Daftar kasir</h2>
        {error ? <LoadError error={error} retry={refresh} /> : !data && <Loading label="Memuat kasir…" />}
        {data && !data.length && <p className="empty-state">Belum ada kasir. Tambahkan lewat formulir di atas.</p>}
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
                    permissions: readPerms(f),
                    password: f.password || undefined,
                  });
                  refresh();
                }}
              >
                <Field label="Nama" name="name" defaultValue={r.name} />
                <PermFields value={r.permissions} />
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
      </section>
    </>
  );
}
function Activity() {
  const logs = useLoad(() => call(s.logs, {}));
  return (
    <section className="card ledger">
      <h2>Aktivitas usaha</h2>
      {logs.error ? <LoadError error={logs.error} retry={logs.refresh} /> : !logs.data && <Loading label="Memuat aktivitas…" />}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Waktu</th>
              <th>ID pengguna</th>
              <th>Aktivitas</th>
            </tr>
          </thead>
          <tbody>
            {logs.data?.map((r, i) => (
              <tr key={i}>
                <td>{date(r.created_at)}</td>
                <td>{r.user_id}</td>
                <td>{({ "sale.create": "Penjualan dibuat", "sale.refund": "Pengembalian dana", "sale.cancel": "Transaksi dibatalkan", "shift.open": "Sif dibuka", "shift.close": "Sif ditutup", "product.create": "Produk ditambah", "product.update": "Produk diubah", "stock.move": "Stok diubah", "admin.notify": "Notifikasi dikirim pengelola", "merchant.approve": "Usaha disetujui", "merchant.reject": "Usaha ditolak", "staff.create": "Kasir ditambah", "auth.login": "Masuk ke akun" } as Record<string,string>)[r.action] || r.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
export function Account({ u, plan }: { u: s.User; plan: string }) {
  const owner = u.role === "owner";
  const active = owner && u.enabled;
  const tabs = [
    ...(active ? ["Usaha", "Kasir", "Servis", "Aktivitas"] : []),
    ...(owner ? ["Langganan"] : []),
    "Keamanan",
    "Tampilan",
  ];
  const [tab, set] = useState(tabs[0]);
  const [color, pick] = useState(u.palette);
  const [unlinkGoogle, setUnlinkGoogle] = useState(false);
  return (
    <div className="stack settings">
      {!u.enabled && u.role !== "superadmin" && (
        <p role="alert" className="notice warn">
          Akses usaha berakhir. Hubungi{" "}
          {owner ? "pengelola DIKABARI" : "pemilik usaha"} untuk mengaktifkan
          kembali akses.
        </p>
      )}
      <section className="card business-profile">
        <div className="brand-identity">
          {u.logo && u.enabled ? (
            <img
              src={base + "/api/file/logo/" + u.merchant_id}
              alt="Logo usaha"
              crossOrigin="use-credentials"
            />
          ) : (
            <strong>{(u.business || u.name).slice(0, 2).toUpperCase()}</strong>
          )}
          <div>
            <small>
              PROFIL ·{" "}
              {u.role === "owner"
                ? "Pemilik"
                : u.role === "cashier"
                  ? "Kasir"
                  : "Superadmin"}
            </small>
            <h1>{u.business || u.name}</h1>
            {u.address && <p>{u.address}</p>}
            <p>{u.username || u.google_email || u.name}</p>
          </div>
        </div>
        {active && (
          <Form
            submit="Simpan profil"
            onSave={async (_, form) => {
              await call(s.setBrand, {
                palette: color,
                logo: await encode(form, "logo"),
              });
              location.reload();
            }}
          >
            <Field
              label="Ganti logo usaha"
              type="file"
              name="logo"
              accept="image/png,image/jpeg,image/webp"
              required={false}
            />
            <fieldset>
              <legend>Warna usaha</legend>
              <div className="palette">
                {s.palette.options.map((p) => (
                  <button
                    type="button"
                    key={p}
                    data-palette={p}
                    aria-pressed={color === p}
                    onClick={() => pick(p)}
                  >
                    <i />
                    {p}
                    {color === p ? " ✓" : ""}
                  </button>
                ))}
              </div>
            </fieldset>
          </Form>
        )}
      </section>
      <h2>Pengaturan</h2>
      <nav className="subnav" aria-label="Bagian pengaturan">
        {tabs.map((t) => (
          <button
            key={t}
            aria-current={t === tab ? "page" : undefined}
            onClick={() => set(t)}
          >
            {t}
          </button>
        ))}
      </nav>
      {tab === "Tampilan" && (<div className="stack"><Layout /><section className="card"><h2>Aplikasi</h2><p className="muted">Pasang DIKABARI POS di layar utama perangkat ini.</p><Install /></section></div>)}
      {active && tab === "Usaha" && <Settings u={u} />}
      {active && tab === "Kasir" && (
        <div className="staff-grid">
          <Staff />
        </div>
      )}
      {active && tab === "Servis" && <Configure />}
      {active && tab === "Aktivitas" && <Activity />}
      {owner && tab === "Langganan" && (
        <section className="card max-w-xl">
          <div className="row justify-between">
            <h2>DIKABARI POS</h2>
            <span className="badge">{u.enabled ? "Aktif" : "Kedaluwarsa"}</span>
          </div>
          <h1>{plan}</h1>
          <div className="row justify-between">
            ID usaha <b>#{u.merchant_id}</b>
          </div>
          <div className="row justify-between">
            Akhir masa akses <b>{u.until ? date(u.until) + " WIB" : "—"}</b>
          </div>
          <p className="muted">Perpanjangan dilakukan pengelola DIKABARI setelah pembayaran terverifikasi.</p>
          <a className="btn primary" href="/#harga">Perpanjang langganan</a>
        </section>
      )}
      {tab === "Keamanan" && (
        <div className="stack max-w-xl">
          <section className="card google-link-card">
            <div className="row justify-between google-link-head">
              <h2>Login Google</h2>
              <span className={u.google_email ? "badge google-linked-badge" : "badge"}>
                {u.google_email ? "Tertaut" : "Belum tertaut"}
              </span>
            </div>
            {u.google_email ? (
              <>
                <div className="google-linked-account">
                  <GoogleMark />
                  <div>
                    <strong>{u.google_email}</strong>
                  </div>
                </div>
                <div className="google-link-actions">
                  <a className="google-button" href={base + "/api/auth/google/start?mode=link"}><GoogleMark /><span>Ganti akun Google</span></a>
                  {u.username && (
                    <button type="button" className="btn google-unlink-button" onClick={() => setUnlinkGoogle(!unlinkGoogle)}>
                      Lepas tautan
                    </button>
                  )}
                </div>
                {!u.username && (
                  <p className="muted">Tautan tidak bisa dilepas karena akun ini hanya bisa masuk dengan Google.</p>
                )}
                {u.username && unlinkGoogle && (
                  <Form
                    title="Lepas tautan Google"
                    submit="Lepas tautan"
                    onSave={async ({ current }) => {
                      if (!confirm("Lepas tautan " + u.google_email + "? Anda tetap bisa masuk dengan username dan kata sandi.")) return "Dibatalkan.";
                      await call(s.googleUnlink, { current });
                      location.reload();
                      return "Tautan Google dilepas.";
                    }}
                  >
                    <p className="muted">Masukkan kata sandi akun untuk memastikan ini Anda. Sesudah dilepas, masuk memakai username dan kata sandi.</p>
                    <Field name="current" type="password" label="Kata sandi akun" />
                  </Form>
                )}
              </>
            ) : (
              <>
                <p className="muted">Tautkan akun Google Anda agar bisa masuk tanpa kata sandi.</p>
                <a className="google-button" href={base + "/api/auth/google/start?mode=link"}><GoogleMark /><span>Tautkan Google</span></a>
              </>
            )}
          </section>
          <section className="card">
            <h2>{u.name}</h2>
            <p className="muted">
              {u.business || "Platform"} ·{" "}
              {u.role === "owner"
                ? "Pemilik"
                : u.role === "cashier"
                  ? "Kasir"
                  : "Superadmin"}
            </p>
            <Action
              run={async () => {
                await call(s.logout, {});
                location.replace("/login");
              }}
            >
              <Glyph name="log-out" /> Keluar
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
        </div>
      )}
    </div>
  );
}
export function Workspace({
  u,
  connection,
}: {
  u: s.User;
  connection: string;
}) {
  const admin = u.role === "superadmin";
  const pages: Record<string, string> = { dashboard: "Dashboard", kasir: "Kasir", riwayat: "Riwayat", sif: "Sif", katalog: "Katalog", produk: "Katalog", stok: "Stok", laporan: "Laporan", servis: "Servis", akun: "Akun", platform: "Platform" };
  const fromHash = () => pages[location.hash.replace("#/", "").toLowerCase()];
  const [page, setPage] = useState(
    fromHash() || (admin ? "Platform" : u.enabled && u.role === "owner" ? "Dashboard" : u.enabled ? "Kasir" : "Akun"),
  );
  const [query, setQuery] = useState("");
  const [receiptQuery, setReceiptQuery] = useState("");
  const go = (id: string, term = "") => {
    setQuery(id === "Kasir" ? term : "");
    setReceiptQuery(id === "Riwayat" ? term : "");
    setPage(id);
    const slug = Object.keys(pages).find((k) => pages[k] === id);
    if (slug) history.replaceState(null, "", "#/" + slug);
  };
  useEffect(() => {
    const onHash = () => { const p = fromHash(); if (p) { setQuery(""); setReceiptQuery(""); setPage(p); } };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  return (
    <Shell query={query} setQuery={setQuery} u={u} page={page} go={go} connection={connection}>
      {page === "Platform" && <Admin />}
      {page === "Kasir" && <Terminal query={query} go={go} u={u} />}
      {page === "Sif" && <Shifts go={go} u={u} />}
      {page === "Riwayat" && <History key={receiptQuery} query={receiptQuery} go={go} u={u} />}
      {page === "Servis" && <Workshop u={u} />}
      {(page === "Dashboard" || page === "Laporan") && (
        <Reports dashboard={page === "Dashboard"} go={go} />
      )}
      {(page === "Katalog" || page === "Stok") && (
        <Catalog key={page} inventory={page === "Stok"} go={go} />
      )}
      {page === "Akun" && <Account u={u} plan={connection} />}
    </Shell>
  );
}
export function Recovery() {
  const reset = location.pathname === "/reset-password";
  return (
    <section className="card auth-card">
      <h1>{reset ? "Atur ulang kata sandi" : "Lupa kata sandi?"}</h1>
      {!reset && (
        <p className="muted">
          Akun tanpa email perlu bantuan pemilik toko atau pengelola platform.
        </p>
      )}
      <Form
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
      {reset && (
        <a className="btn" href="/forgot-password">
          Minta tautan baru
        </a>
      )}
      <a className="btn" href="/login">
        Kembali masuk
      </a>
    </section>
  );
}
