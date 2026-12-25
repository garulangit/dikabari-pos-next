import { Glyph } from "../lib/Glyph";
import { useState, useEffect, useRef } from "react";
import * as s from "@pos/shared";
import { base, call, Failure, rp } from "../lib/api";
import { Field, Form, useLoad, Loading, LoadError } from "../lib/ui";
import { openDraftStore } from "../lib/drafts";
import { Receipt, QR, OpenShift } from "./Sales";
type Cart = {
  items: s.Line[];
  discount: number;
  order_type: s.Payment["order_type"];
};
type Draft = { active: Cart; held: Cart[]; pending?: s.Payment };
const blank: Cart = { items: [], discount: 0, order_type: "takeaway" };
function Options({
  p,
  add,
  cancel,
}: {
  p: s.Product;
  add: (l: s.Line) => void;
  cancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="options-title"
      className="product-options"
      onCancel={cancel}
    >
      <Form
        submit="Tambah ke pesanan"
        onSave={async (f, data) => {
          add({
            product_id: p.id,
            catalog_key: p.catalog_key,
            quantity: +f.qty,
            variant: f.variant ? +f.variant : undefined,
            service_price: f.price ? +f.price : undefined,
            note: f.note,
            modifiers: p.modifiers.flatMap((_, group) =>
              data
                .getAll("g" + group)
                .filter((v) => v !== "")
                .map((v) => ({ group, option: Number(v) })),
            ),
          });
        }}
      >
        <div className="row justify-between">
          <h2 id="options-title">
            {p.name} · {rp(p.price)}
          </h2>
          <button type="button" aria-label="Tutup" onClick={cancel}>
            <Glyph name="x" />
          </button>
        </div>
        {p.description && <p className="muted">{p.description}</p>}
        {p.track_stock && <p className="muted">Stok tersedia {p.stock} unit. Harga varian di bawah adalah harga akhir per item.</p>}
        {p.variants.length > 0 && (
          <fieldset>
            <legend>Varian</legend>
            {p.variants.map((v, i) => (
              <label key={i} className="row">
                <input name="variant" type="radio" value={i} required />
                {v.name}
                {" · " + rp(p.price + v.price)}
              </label>
            ))}
          </fieldset>
        )}
        {p.modifiers.map((g, i) => (
          <fieldset key={i}>
            <legend>{g.name}</legend>
            {!g.multiple && (
              <label className="row">
                <input type="radio" name={"g" + i} defaultChecked value="" />
                Tanpa tambahan
              </label>
            )}
            {g.options.map((o, j) => (
              <label key={j} className="row">
                <input
                  name={"g" + i}
                  type={g.multiple ? "checkbox" : "radio"}
                  value={j}
                />
                {o.name}
                {o.price ? " · tambah " + rp(o.price) : ""}
              </label>
            ))}
          </fieldset>
        ))}
        {p.flexible_price && (
          <Field
            type="number"
            label="Harga jasa"
            name="price"
            min={1}
            defaultValue={p.price}
          />
        )}
        <Field
          label="Jumlah"
          name="qty"
          type="number"
          defaultValue={1}
          min={1}
          max={999}
        />
        <Field label="Catatan" name="note" required={false} maxLength={150} />
      </Form>
    </dialog>
  );
}
export function Terminal({ u, go }: { u: s.User; go: (s: string) => void }) {
  const { data, error, refresh } = useLoad(() => call(s.terminal, {}));
  if (!data && error === "Buka sif dahulu.")
    return (
      <section className="card shift-prompt">
        <span className="auth-icon">
          <Glyph name="store" size={32} />
        </span>
        <div>
          <h1>Siap berjualan?</h1>
          <p className="muted mt-2">
            Hitung uang di laci dan buka sif untuk mencatat penjualan.
          </p>
        </div>
        <OpenShift onOpened={refresh} />
      </section>
    );
  if (!data)
    return (
      <section className="card">
        {error ? <LoadError error={error} retry={refresh} /> : <Loading label="Memuat kasir…" />}
        <button onClick={() => go("Sif")}>Lihat sif</button>
      </section>
    );
  return (
    <Register go={go} key={data.scope} u={u} data={data} refresh={refresh} />
  );
}
function Register({
  go,
  u,
  data,
  refresh,
}: {
  go: (page: string) => void;
  u: s.User;
  data: s.z.output<typeof s.terminal.output>;
  refresh: () => void;
}) {
  const store = useRef<Awaited<
    ReturnType<typeof openDraftStore<Draft>>
  > | null>(null);
  const displayDialog = useRef<HTMLDialogElement>(null);
  const paymentDialog = useRef<HTMLDialogElement>(null);
  const [cartOpen, openCart] = useState(false);
  const [draft, set] = useState<Draft>(),
    [failed, block] = useState(false),
    [notice, say] = useState(""),
    [busy, lock] = useState(false);
  const [r, show] = useState<s.Receipt>(),
    [p, select] = useState<s.Product>(),
    [q, search] = useState(""),
    [category, filter] = useState(""),
    [mode, view] = useState("Foto"),
    [limit, more] = useState(48);
  const favKey = "fav:" + u.merchant_id + ":" + u.id;
  const [fav, star] = useState<number[]>(() =>
    JSON.parse(localStorage.getItem(favKey) || "[]"),
  );
  const [method, choose] = useState<"cash" | "qris">("cash"),
    [cash, tender] = useState(""),
    [verified, confirmQR] = useState(false),
    [qrisRef, setQrisRef] = useState(""),
    [stage, setStage] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let active = true;
    openDraftStore<Draft>(data.scope)
      .then((db) => {
        if (!active) return db.close();
        store.current = db;
        set(db.saved || { active: blank, held: [] });
      })
      .catch(() => block(true));
    const key = (e: KeyboardEvent) => {
      if (e.key === "F2") {
        e.preventDefault();
        input.current?.focus();
      }
    };
    addEventListener("keydown", key);
    return () => {
      active = false;
      store.current?.close();
      removeEventListener("keydown", key);
    };
  }, [data.scope]);
  if (failed)
    return (
      <p role="alert">
        Draf terkunci atau penyimpanan gagal. Tutup tab kasir lain, periksa
        koneksi aman dan muat ulang sebelum membayar.
      </p>
    );
  if (!draft) return <p>Memeriksa draf…</p>;
  const { active, held, pending } = draft;
  const write = async (next: Draft) => {
    set(next);
    confirmQR(false);
    tender("");
    try {
      await store.current!.write(next);
      return true;
    } catch {
      block(true);
      return false;
    }
  };
  const change = (patch: Partial<Cart>) =>
    write({ held, active: { ...active, ...patch } });
  const add = (l: s.Line) => {
    select(undefined);
    const same = active.items.findIndex(
      (x) =>
        x.product_id === l.product_id &&
        x.variant === l.variant &&
        x.service_price === l.service_price &&
        (x.note || "") === (l.note || "") &&
        JSON.stringify(x.modifiers) === JSON.stringify(l.modifiers),
    );
    void change({
      items:
        same >= 0
          ? active.items.map((x, i) =>
              i === same
                ? { ...x, quantity: Math.min(999, x.quantity + l.quantity) }
                : x,
            )
          : [...active.items, l],
    });
  };
  // Klik menu = langsung masuk pesanan dengan kombinasi default
  // (varian pertama, tanpa tambahan). Kombinasi lain diatur dari
  // panel pesanan lewat tombol Kombinasi, bukan popup saat memilih.
  const pick = (p: s.Product) =>
    add({
      product_id: p.id,
      catalog_key: p.catalog_key,
      quantity: 1,
      variant: p.variants.length ? 0 : undefined,
      modifiers: [],
    });
  const unpick = (p: s.Product) => {
    const i = active.items.map((x, n) => [x, n] as const).filter(([x]) => x.product_id === p.id).pop()?.[1];
    if (i === undefined) return;
    void change({ items: active.items.flatMap((x, n) => n !== i ? [x] : x.quantity > 1 ? [{ ...x, quantity: x.quantity - 1 }] : []) });
  };
  const lines = active.items.map((l) => {
    const product = data.products.find((x) => x.id === l.product_id);
    const value = product && s.price(product, l);
    return {
      l,
      product,
      value,
      stale: !value || product?.catalog_key !== l.catalog_key,
    };
  });
  const count = active.items.reduce((n, l) => n + l.quantity, 0);
  const total =
    lines.reduce((n, x) => n + (x.value?.price || 0) * x.l.quantity, 0) -
    active.discount;
  async function process(payment: s.Payment, lookup = false) {
    if (busy) return;
    if (!navigator.onLine) {
      say("Sambungkan internet untuk memeriksa atau mengirim pembayaran.");
      return;
    }
    lock(true);
    setStage(lookup ? "Memeriksa status pembayaran…" : "Mengirim pembayaran… jangan tutup halaman ini.");
    say("");
    try {
      if (!lookup && !(await write({ active, held, pending: payment }))) return;
      const result = lookup
        ? await call(s.status, { key: payment.idempotency_key })
        : await call(s.pay, payment);
      if (!result) {
        say("Belum ditemukan. Coba lagi dengan kunci yang sama.");
        return;
      }
      if (await write({ active: blank, held })) {
        setStage("Pembayaran berhasil tercatat.");
        show(result);
        tender("");
        choose("cash");
        confirmQR(false);
        setQrisRef("");
        paymentDialog.current?.close();
        refresh();
      }
    } catch (e) {
      if (!lookup && e instanceof Failure && e.status === 422) {
        await write({ active, held });
        say(e.message);
      } else
        say(
          "Pembayaran belum pasti. Periksa status sebelum menerima uang lagi.",
        );
    } finally {
      lock(false);
      setStage("");
    }
  }
  if (r)
    return (
      <div
        className="fixed inset-0 overlay z-40 overflow-auto p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Nota pembayaran"
      >
        <div className="receipt-pop">
          <Receipt r={r} u={u} done={() => show(undefined)} />
        </div>
      </div>
    );
  if (pending)
    return (
      <section className="card">
        <h2>Pembayaran belum pasti</h2>
        <p>Metode {pending.payment_method === "cash" ? "Tunai" : "QRIS manual"}. Jangan terima uang lagi sebelum statusnya jelas — periksa di bawah ini.</p>
        {notice}
        {stage && <p role="status" className="notice">{stage}</p>}
        <details><summary>Detail teknis</summary><small>{pending.idempotency_key}</small></details>
        <button
          className="primary"
          disabled={busy}
          onClick={() => process(pending, true)}
        >
          {busy ? "Memeriksa…" : "Periksa status pembayaran"}
        </button>
        <button disabled={busy} onClick={() => process(pending)}>
          Kirim ulang permintaan yang sama
        </button>
        <p>Periksa riwayat sebelum melanjutkan.</p>
      </section>
    );
  const toggleScreen = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.();
  const filtered = data.products.filter(
    (x) =>
      [x.name, x.sku, x.barcode]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()) &&
      (!category ||
        (category === "*"
          ? fav.includes(x.id)
          : category === "+"
            ? data.frequent.includes(x.id)
            : x.category === category)),
  );
  return (
    <div
      className="terminal"
      data-cart={cartOpen}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !p && !paymentDialog.current?.open)
          openCart(false);
      }}
    >
      <div className="stack">
        <div className="pos-toolbar">
          <div className="row tools">
            <button aria-label="Kembali ke Dashboard" onClick={() => go("Dashboard")}><Glyph name="arrow-left" /><span>Kembali</span></button>
            <Glyph name="search" />
            <input
              aria-label="Cari produk"
              className="grow"
              ref={input}
              placeholder="Cari"
              title="Cari produk atau barcode (F2)"
              value={q}
              onChange={(e) => {
                search(e.target.value);
                more(48);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const match = filtered.find(
                    (x) => x.sku === q.toUpperCase() || x.barcode === q,
                  );
                  if (match) {
                    pick(match);
                    search("");
                  }
                }
              }}
            />
            <button aria-label="Sif kasir aktif" onClick={() => go("Sif")}>
              <Glyph name="clock-3" />
              <span>Sif</span>
            </button>
            <button
              aria-label="Pesanan tersimpan"
              onClick={() => {
                openCart(true);
                document
                  .querySelector<HTMLDetailsElement>(".held")
                  ?.setAttribute("open", "");
              }}
            >
              <Glyph name="history" />
              <span>Tersimpan</span>
              {held.length || null}
            </button>
            <button
              aria-label="Tampilan kasir"
              onClick={() => displayDialog.current?.showModal()}
            >
              <Glyph name="layout-grid" />
            </button>
            <button
              aria-label="Layar penuh"
              className="screen-toggle"
              onClick={toggleScreen}
            >
              <Glyph name="maximize" />
            </button>
            <dialog
              ref={displayDialog}
              aria-labelledby="display-title"
              className="display-dialog"
            >
              <div className="card">
                <div className="row justify-between">
                  <h2 id="display-title">Tampilan kasir</h2>
                  <button
                    aria-label="Tutup"
                    onClick={() => displayDialog.current?.close()}
                  >
                    <Glyph name="x" />
                  </button>
                </div>
                {(
                  [
                    ["Foto", "layout-grid"],
                    ["Ringkas", "rows-3"],
                    ["Daftar", "list"],
                  ] as const
                ).map(([label, icon]) => (
                  <button
                    key={label}
                    aria-pressed={mode === label}
                    onClick={() => {
                      view(label);
                      displayDialog.current?.close();
                    }}
                  >
                    <Glyph name={icon} />
                    {label}
                    {mode === label && <Glyph name="check" />}
                  </button>
                ))}
                <button
                  onClick={() => {
                    displayDialog.current?.close();
                    void toggleScreen();
                  }}
                >
                  <Glyph name="maximize" />
                  Layar penuh
                </button>
              </div>
            </dialog>
          </div>
          <div className="row chips">
            {[
              "",
              "*",
              "+",
              ...new Set(data.products.map((x) => x.category)),
            ].map((x) => (
              <button
                aria-pressed={category === x}
                className={category === x ? "primary" : ""}
                onClick={() => {
                  filter(x);
                  more(48);
                }}
                key={x}
              >
                <Glyph
                  size={16}
                  name={
                    x === "*"
                      ? "star"
                      : x === "+"
                        ? "chart-column"
                        : x
                          ? "tag"
                          : "layout-grid"
                  }
                />
                {x === "*"
                  ? "Favorit"
                  : x === "+"
                    ? "Sering dijual"
                    : x || "Semua"}
              </button>
            ))}
          </div>
        </div>
        <div className={"shelf " + (mode === "Daftar" ? "list" : "")}>
          {filtered.slice(0, limit).map((x) => (
            <article
              key={x.id}
              className={
                active.items.some((i) => i.product_id === x.id) ? "in-cart" : ""
              }
            >
              <button onClick={() => pick(x)}>
                {mode === "Foto" ? (
                  x.image ? (
                    <img
                      loading="lazy"
                      alt=""
                      crossOrigin="use-credentials"
                      src={base + "/api/file/products/" + x.id}
                    />
                  ) : (
                    <div className="photo-placeholder">
                      {x.name.slice(0, 2)}
                    </div>
                  )
                ) : (
                  <div className="h-12" />
                )}
                <span>
                  {x.name}
                  {active.items
                    .filter((i) => i.product_id === x.id)
                    .reduce((n, i) => n + i.quantity, 0) > 0 && (
                    <b className="cart-badge">
                      {active.items
                        .filter((i) => i.product_id === x.id)
                        .reduce((n, i) => n + i.quantity, 0)}
                    </b>
                  )}
                </span>
                <span className="accent product-price">
                  {rp(x.price)}
                  <Glyph name="plus" size={16} />
                </span>
                {x.track_stock && (
                  <span className="muted">Stok {x.stock - x.held}</span>
                )}
              </button>
              {active.items.some((i) => i.product_id === x.id) && (
                <button aria-label={"Kurangi " + x.name} className="unpick" onClick={() => unpick(x)}>×</button>
              )}
              <button
                aria-label={"Favorit " + x.name}
                aria-pressed={fav.includes(x.id)}
                className="star"
                onClick={() => {
                  const a = fav.includes(x.id)
                    ? fav.filter((id) => id !== x.id)
                    : [...fav, x.id];
                  star(a);
                  localStorage.setItem(favKey, JSON.stringify(a));
                }}
              >
                <Glyph name="star" size={18} />
              </button>
            </article>
          ))}
        </div>
        {!filtered.length && (
          <section className="card empty">
            <Glyph name="package" />
            {data.products.length ? (
              "Produk tidak ditemukan. Coba kata kunci atau kategori lain."
            ) : u.role === "owner" ? (
              <button onClick={() => go("Katalog")}>
                Belum ada produk — tambah di menu Produk
              </button>
            ) : (
              "Belum ada produk. Minta pemilik menambahkan produk di menu Produk."
            )}
          </section>
        )}
        {limit < filtered.length && (
          <button onClick={() => more(limit + 48)}>Tampilkan lagi</button>
        )}
        <button className="primary jump" onClick={() => openCart(true)}>
          Pesanan · {count} item <strong>{rp(total)}</strong>
        </button>
      </div>
      {p && <Options p={p} add={add} cancel={() => select(undefined)} />}
      <aside className="basket card" id="pesanan">
        <div className="row justify-between">
          <h2 className="row">
            <Glyph name="shopping-bag" />
            <span>Pesanan</span>
            <b className="badge">{count}</b>
          </h2>
          <button
            className="return-menu"
            aria-label="Kembali ke menu"
            onClick={() => openCart(false)}
          >
            <Glyph name="x" />
          </button>
        </div>
        {held.length > 0 && (
          <details className="held">
            <summary>Tertahan ({held.length}/20)</summary>
            {held.map((cart, i) => (
              <button
                key={i}
                onClick={() =>
                  write({
                    held: [
                      ...held.filter((_, j) => i !== j),
                      ...(lines.length ? [active] : []),
                    ],
                    active: cart,
                  })
                }
              >
                Lanjut {i + 1} · {cart.items.length} baris
              </button>
            ))}
          </details>
        )}
        {!lines.length && (
          <p className="muted">Pilih produk untuk memulai pesanan.</p>
        )}
        <div className="order-lines">
          {lines.map(({ product, value, stale, l }, i) => {
            const update = (quantity: number) =>
              change({
                items: active.items
                  .map((x, j) => (i === j ? { ...x, quantity } : x))
                  .filter((x) => x.quantity > 0),
              });
            return (
              <div key={i} className="stack">
                <strong className="row justify-between">
                  <span>{product?.name || "Item tidak tersedia"}</span>
                  <span>{rp((value?.price || 0) * l.quantity)}</span>
                </strong>
                <small>
                  {value?.options.join(", ")} {l.note}
                </small>
                {stale && (
                  <p className="notice">
                    Harga atau opsi berubah. Hapus dan pilih ulang.
                  </p>
                )}
                <div className="row">
                  <button
                    className="edit-line"
                    onClick={() => product && select(product)}
                  >
                    <Glyph name="pencil" size={14} />
                    Kombinasi
                  </button>
                  <button
                    aria-label="Kurangi jumlah"
                    onClick={() => update(l.quantity - 1)}
                  >
                    −
                  </button>
                  {l.quantity}
                  <button
                    aria-label="Tambah jumlah"
                    disabled={l.quantity === 999}
                    onClick={() => update(l.quantity + 1)}
                  >
                    <Glyph name="plus" size={16} />
                  </button>
                  <button aria-label="Hapus item" onClick={() => update(0)}>
                    ×
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="cart-actions">
          <button
            disabled={!lines.length || held.length >= 20}
            onClick={() => write({ held: [...held, active], active: blank })}
          >
            <Glyph name="history" size={16} /> Tahan
          </button>
          <details>
            <summary>Lainnya</summary>
            <select
              aria-label="Jenis pesanan"
              value={active.order_type}
              onChange={(e) =>
                change({ order_type: e.target.value as Cart["order_type"] })
              }
            >
              <option value="takeaway">Bungkus</option>
              <option value="dine_in">Di tempat</option>
            </select>
          </details>
        </div>
        <Field
          type="number"
          label="Diskon rupiah"
          value={active.discount}
          onChange={(e) => change({ discount: +e.target.value })}
        />
        <h2 className="total">
          {active.order_type === "takeaway" ? "Bawa pulang" : "Makan di tempat"}{" "}
          <span>{rp(total)}</span>
        </h2>
        <button
          aria-label="Buka pembayaran"
          className="primary checkout"
          disabled={
            !lines.length || total < 1 || busy || lines.some((x) => x.stale)
          }
          onClick={() => paymentDialog.current?.showModal()}
        >
          Bayar <span>{rp(total)}</span>
        </button>
        {notice && (
          <p role="alert" className="notice">
            {notice}
          </p>
        )}
        <dialog
          ref={paymentDialog}
          className="pay-dialog"
          aria-label="Pembayaran"
          onCancel={(e) => {
            if (busy) e.preventDefault();
          }}
        >
          <div className="stack">
            <div className="pay-title">
              Total pembayaran · {count} item<h2>{rp(total)}</h2>
              <button
                disabled={busy}
                aria-label="Tutup pembayaran"
                onClick={() => paymentDialog.current?.close()}
              >
                <Glyph name="x" />
              </button>
            </div>
            <div className="row methods">
              {(["cash", "qris"] as const).map((x) => (
                <button
                  aria-pressed={x === method}
                  className={x === method ? "primary" : ""}
                  key={x}
                  onClick={() => {
                    choose(x);
                    confirmQR(false);
                  }}
                >
                  {x === "cash" ? "Tunai" : "QRIS manual"}
                </button>
              ))}
            </div>
            {method === "cash" ? (
              <>
                <Field
                  type="number"
                  label="Uang diterima"
                  value={cash}
                  onChange={(e) => tender(e.target.value)}
                />
                <div className="row">
                  {[total, 20000, 50000, 100000]
                    .filter((x, i) => !i || x > total)
                    .map((x, i) => (
                      <button key={i} onClick={() => tender(String(x))}>
                        {i ? rp(x) : "Pas"}
                      </button>
                    ))}
                </div>
                <p>Kembali {rp(Math.max(0, +cash - total))}</p>
              </>
            ) : (
              <>
                <QR u={u} />
                <p className="notice">QRIS manual — periksa mutasi di aplikasi QRIS toko, pastikan nominalnya {rp(total)}, lalu centang diterima.</p>
                <Field label="Referensi / nama pengirim di mutasi" value={qrisRef} onChange={(e) => setQrisRef(e.target.value)} placeholder="Wajib diisi" />
                <Field
                  type="checkbox"
                  label="Dana sudah masuk di aplikasi QRIS toko"
                  checked={verified}
                  onChange={(e) => confirmQR(e.target.checked)}
                />
              </>
            )}
            {notice && (
              <p role="alert" className="notice">
                {notice}
              </p>
            )}
            {busy && <p role="status" className="notice">{stage || "Memproses pembayaran…"} Tombol terkunci agar tidak dobel.</p>}
            <button
              className="primary pay"
              disabled={
                busy ||
                total < 1 ||
                lines.some((x) => x.stale) ||
                (method === "cash" ? +cash < total : !verified || !qrisRef.trim())
              }
              onClick={() =>
                process({
                  ...active,
                  payment_method: method,
                  paid: method === "cash" ? +cash : 0,
                  qris_confirmed: verified,
                  shift_id: data.shift,
                  idempotency_key: crypto.randomUUID(),
                })
              }
            >
              {busy ? "Memproses… jangan tekan lagi" : "Bayar " + rp(total)}
            </button>
          </div>
        </dialog>
        <button className="refresh" onClick={refresh}>
          Perbarui katalog
        </button>
      </aside>
    </div>
  );
}
