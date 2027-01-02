import { Rupiah } from "../lib/Rupiah";
import { Glyph } from "../lib/Glyph";
import { useState, useEffect, useRef } from "react";
import * as s from "@pos/shared";
import { base, call, Failure, rp } from "../lib/api";
import { Field, useLoad, Loading, LoadError } from "../lib/ui";
import { openDraftStore } from "../lib/drafts";
import { useRegisterLayout, useShellTheme, useViewMode } from "../lib/view";
import { Receipt, QR, OpenShift } from "./Sales";
type Cart = {
  items: s.Line[];
  discount: number;
  order_type: s.Payment["order_type"];
};
type Draft = { active: Cart; held: Cart[]; pending?: s.Payment };
const blank: Cart = { items: [], discount: 0, order_type: "dine_in" };
function Options({
  p,
  add,
  cancel,
  initial,
}: {
  p: s.Product;
  add: (l: s.Line) => void;
  cancel: () => void;
  // Baris pesanan yang sedang diubah lewat pensil; kosong = tambah baru.
  initial?: s.Line;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [variant, setVariant] = useState<number | undefined>(
    p.variants.length ? (initial?.variant ?? 0) : undefined,
  );
  const [picked, setPicked] = useState<Set<string>>(
    () =>
      new Set(
        initial
          ? initial.modifiers.map((m) => m.group + ":" + m.option)
          : s.defaultModifiers(p).map((m) => m.group + ":" + m.option),
      ),
  );
  const [qty, setQty] = useState(initial?.quantity ?? 1);
  const validQty = Number.isInteger(qty) && qty >= 1 && qty <= 999;
  const [servicePrice, setServicePrice] = useState(initial?.service_price ?? p.price);
  const [note, setNote] = useState(initial?.note || "");
  const [showRecap, setShowRecap] = useState(false);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const toggle = (group: number, option: number, multiple: boolean) =>
    setPicked((prev) => {
      const next = new Set(prev);
      const key = group + ":" + option;
      if (multiple) {
        if (next.has(key)) next.delete(key);
        else next.add(key);
      } else {
        for (const k of [...next]) if (k.startsWith(group + ":")) next.delete(k);
        next.add(key);
      }
      return next;
    });
  const clearGroup = (group: number) =>
    setPicked((prev) => {
      const next = new Set(prev);
      for (const k of [...next]) if (k.startsWith(group + ":")) next.delete(k);
      return next;
    });
  const basePrice = p.flexible_price ? servicePrice || 0 : p.price;
  const variantDiff = variant !== undefined ? (p.variants[variant]?.price ?? 0) : 0;
  const recap = p.modifiers.flatMap((g, i) =>
    g.options.flatMap((o, j) =>
      picked.has(i + ":" + j) ? [{ group: g.name, name: o.name, price: o.price }] : [],
    ),
  );
  const unit = basePrice + variantDiff + recap.reduce((n, r) => n + r.price, 0);
  const total = unit * Math.max(1, qty || 1);
  const missing = p.modifiers.filter(
    (g, i) => g.required && ![...picked].some((k) => k.startsWith(i + ":")),
  );
  return (
    <dialog
      ref={dialog}
      aria-labelledby="options-title"
      className="product-options"
      onCancel={cancel}
    >
      <form
        className="options-layout"
        onSubmit={(e) => {
          e.preventDefault();
          if (missing.length || !validQty) return;
          add({
            product_id: p.id,
            catalog_key: p.catalog_key,
            quantity: qty,
            variant,
            service_price: p.flexible_price ? servicePrice : undefined,
            note: note || undefined,
            modifiers: [...picked]
              .map((k) => {
                const [group, option] = k.split(":").map(Number);
                return { group, option };
              })
              .sort((a, b) => a.group - b.group || a.option - b.option),
          });
        }}
      >
        <div className="options-main">
          <div className="row justify-between">
            <h2 id="options-title">{p.name}</h2>
            <button type="button" aria-label="Tutup" onClick={cancel}>
              <Glyph name="x" />
            </button>
          </div>
          {p.description && <p className="muted">{p.description}</p>}
          {p.track_stock && (
            <p className="muted">
              Stok tersedia {p.stock - p.held} unit.
              {p.variants.length > 0 && " Harga varian adalah harga akhir per item."}
            </p>
          )}
          {p.variants.length > 0 && (
            <fieldset>
              <legend>Varian</legend>
              {p.variants.map((v, i) => (
                <label key={i} className="row">
                  <input
                    name="variant"
                    type="radio"
                    value={i}
                    checked={variant === i}
                    onChange={() => setVariant(i)}
                  />
                  {v.name}
                  {" · " + rp(p.price + v.price)}
                </label>
              ))}
            </fieldset>
          )}
          {p.modifiers.map((g, i) => (
            <fieldset key={i}>
              <legend>
                {g.name}
                {g.required ? " · wajib" : ""}
              </legend>
              {!g.multiple && !g.required && (
                <label className="row">
                  <input
                    type="radio"
                    name={"g" + i}
                    checked={![...picked].some((k) => k.startsWith(i + ":"))}
                    onChange={() => clearGroup(i)}
                  />
                  Tanpa tambahan
                </label>
              )}
              <div
                className={
                  g.options.some((o) => o.image_product_id) ? "option-tiles" : "option-pills"
                }
              >
                {g.options.map((o, j) =>
                  o.image_product_id ? (
                    <label key={j} className="option-tile">
                      <input
                        name={"g" + i}
                        type={g.multiple ? "checkbox" : "radio"}
                        value={j}
                        checked={picked.has(i + ":" + j)}
                        onChange={() => toggle(i, j, g.multiple)}
                      />
                      <img
                        loading="lazy"
                        alt=""
                        crossOrigin="use-credentials"
                        src={base + "/api/file/products/" + o.image_product_id}
                      />
                      <span>{o.name}</span>
                      <small>{o.price ? "+ " + rp(o.price) : "Gratis"}</small>
                    </label>
                  ) : (
                    <label key={j} className="row">
                      <input
                        name={"g" + i}
                        type={g.multiple ? "checkbox" : "radio"}
                        value={j}
                        checked={picked.has(i + ":" + j)}
                        onChange={() => toggle(i, j, g.multiple)}
                      />
                      {o.name}
                      {o.price > 0 && <small>+{rp(o.price)}</small>}
                    </label>
                  ),
                )}
              </div>
            </fieldset>
          ))}
          {p.flexible_price && (
            <Rupiah
              label="Harga jasa"
              name="price"
              min={1}
              value={servicePrice}
              onValue={(raw) => setServicePrice(+raw)}
            />
          )}
          <Field
            label="Catatan"
            name="note"
            required={false}
            maxLength={150}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <aside className="options-recap" aria-label="Rekap harga">
          <div className="recap-head">
            <h3>Rekap</h3>
            <button
              type="button"
              className="recap-toggle"
              aria-expanded={showRecap}
              onClick={() => setShowRecap(!showRecap)}
            >
              {showRecap ? "Tutup rincian" : "Lihat rincian"}
            </button>
          </div>
          <div className={"recap-details" + (showRecap ? " open" : "")}>
            <div className="recap-line">
              <span>{p.name}</span>
              <b>{rp(basePrice)}</b>
            </div>
            {variant !== undefined && p.variants[variant] && (
              <div className="recap-line">
                <span>Varian · {p.variants[variant].name}</span>
                <b>{variantDiff ? "+ " + rp(variantDiff) : rp(0)}</b>
              </div>
            )}
            {recap.map((r, i) => (
              <div className="recap-line" key={i}>
                <span>
                  {r.group} · {r.name}
                </span>
                <b>{r.price ? "+ " + rp(r.price) : "Gratis"}</b>
              </div>
            ))}
            {!recap.length && <p className="muted recap-empty">Belum ada pilihan tambahan.</p>}
            <div className="recap-line recap-unit">
              <span>Harga per item</span>
              <b>{rp(unit)}</b>
            </div>
          </div>
          <div className="recap-qty">
            <span>Jumlah</span>
            <div className="row">
              <button
                type="button"
                aria-label="Kurangi jumlah"
                onClick={() => setQty(Math.max(1, qty - 1))}
              >
                −
              </button>
              <input
                aria-label="Jumlah"
                name="qty"
                type="number"
                min={1}
                max={999}
                value={qty || ""}
                aria-invalid={!validQty}
                onChange={(e) => setQty(+e.target.value)}
              />
              <button
                type="button"
                aria-label="Tambah jumlah"
                disabled={qty >= 999}
                onClick={() => setQty(Math.min(999, qty + 1))}
              >
                <Glyph name="plus" size={14} />
              </button>
            </div>
          </div>
          {!validQty && (
            <p role="alert" className="notice">
              Masukkan jumlah bulat 1–999.
            </p>
          )}
          {missing.length > 0 && (
            <p role="alert" className="notice">
              Pilih dulu: {missing.map((g) => g.name).join(", ")}
            </p>
          )}
          <button
            type="submit"
            className="primary options-add"
            disabled={missing.length > 0 || !validQty}
          >
            {initial ? "Simpan pilihan" : "Tambahkan"}
            {validQty && " · " + rp(total)}
          </button>
        </aside>
      </form>
    </dialog>
  );
}
export function Terminal({ u, go, query }: { query: string; u: s.User; go: (s: string) => void }) {
  const { data, error, refresh } = useLoad(() => call(s.terminal, {}));
  if (!data && error === "Buka sif dahulu.")
    return (
      <section className="card shift-prompt">
        <span className="auth-icon">
          <Glyph name="store" size={32} />
        </span>
        <div>
          <h1>Siap berjualan?</h1>
          <p className="muted mt-2">Hitung uang di laci dan buka sif untuk mencatat penjualan.</p>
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
    <Register
      query={query}
      error={error}
      go={go}
      key={data.scope}
      u={u}
      data={data}
      refresh={refresh}
    />
  );
}
function Register({
  query,
  error,
  go,
  u,
  data,
  refresh,
}: {
  go: (page: string) => void;
  u: s.User;
  data: s.z.output<typeof s.terminal.output>;
  query: string;
  error: string;
  refresh: () => void;
}) {
  const store = useRef<Awaited<ReturnType<typeof openDraftStore<Draft>>> | null>(null);
  const paymentDialog = useRef<HTMLDialogElement>(null);
  const [cartOpen, openCart] = useState(false);
  const [tab, setTab] = useState<"pesanan" | "hold">("pesanan");
  const [writes, setWrites] = useState(0);
  const [draft, set] = useState<Draft>(),
    [failed, block] = useState(false),
    [notice, say] = useState(""),
    [quantityWarning, warnQuantity] = useState(""),
    [busy, lock] = useState(false);
  const [r, show] = useState<s.Receipt>(),
    [p, select] = useState<s.Product>(),
    [editing, editLine] = useState<number>(),
    [category, filter] = useState(""),
    [limit, more] = useState(48);
  const favKey = "fav:" + u.merchant_id + ":" + u.id;
  const [fav, star] = useState<number[]>(() => JSON.parse(localStorage.getItem(favKey) || "[]"));
  const [method, choose] = useState<"cash" | "qris">("cash"),
    [cash, tender] = useState(""),
    [verified, confirmQR] = useState(false),
    [stage, setStage] = useState("");
  const [mode] = useViewMode();
  const [theme] = useShellTheme();
  const { layout } = useRegisterLayout();
  const docked = layout === "bottom" && !cartOpen;
  const compact = docked && theme === "modern";
  const [adjusting, adjust] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    more(48);
    filter("");
    if (query) openCart(false);
  }, [query]);
  useEffect(() => {
    if (docked && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [docked, draft?.active.items.length]);
  useEffect(() => {
    if (!docked && list.current) list.current.scrollTop = 0;
  }, [docked]);
  useEffect(() => {
    let active = true;
    openDraftStore<Draft>(data.scope)
      .then((db) => {
        if (!active) return db.close();
        store.current = db;
        set(db.saved || { active: blank, held: [] });
      })
      .catch(() => block(true));
    return () => {
      active = false;
      store.current?.close();
    };
  }, [data.scope]);
  if (failed)
    return (
      <p role="alert">
        Draf terkunci atau penyimpanan gagal. Tutup tab kasir lain, periksa koneksi aman dan muat
        ulang sebelum membayar.
      </p>
    );
  if (!draft) return <p>Memeriksa draf…</p>;
  const { active, held, pending } = draft;
  const write = async (next: Draft) => {
    warnQuantity("");
    set(next);
    confirmQR(false);
    tender("");
    try {
      setWrites(n => n + 1);
      await store.current!.write(next);
      return true;
    } catch {
      block(true);
      return false;
    } finally {
      setWrites(n => n - 1);
    }
  };
  const change = (patch: Partial<Cart>) => write({ held, active: { ...active, ...patch } });
  const add = (line: s.Line) => {
    const rest = active.items.filter((_, i) => i !== editing);
    const same = rest.findIndex(
      (item) =>
        item.product_id === line.product_id &&
        item.variant === line.variant &&
        item.service_price === line.service_price &&
        (item.note || "") === (line.note || "") &&
        JSON.stringify(item.modifiers) === JSON.stringify(line.modifiers),
    );
    const quantity = line.quantity + (rest[same]?.quantity ?? 0);
    const items =
      same >= 0
        ? rest.map((item, i) =>
            i === same ? { ...item, quantity: Math.min(999, quantity) } : item,
          )
        : editing === undefined
          ? [...rest, line]
          : active.items.map((item, i) => (i === editing ? line : item));
    select(undefined);
    editLine(undefined);
    void change({ items });
    if (quantity > 999)
      warnQuantity(
        "Batas 999 item per kombinasi tercapai. " + (quantity - 999) + " item tidak ditambahkan.",
      );
  };
  // Grup wajib tanpa pilihan bawaan harus dilengkapi sebelum masuk pesanan.
  const pick = (p: s.Product) =>
    p.choose_on_click || p.flexible_price || p.modifiers.some((g) => g.required && g.multiple)
      ? (editLine(undefined), select(p))
      : add({
          product_id: p.id,
          catalog_key: p.catalog_key,
          quantity: 1,
          variant: p.variants.length ? 0 : undefined,
          modifiers: s.defaultModifiers(p),
        });
  const unpick = (p: s.Product) => {
    const i = active.items
      .map((x, n) => [x, n] as const)
      .filter(([x]) => x.product_id === p.id)
      .pop()?.[1];
    if (i === undefined) return;
    void change({
      items: active.items.flatMap((x, n) =>
        n !== i ? [x] : x.quantity > 1 ? [{ ...x, quantity: x.quantity - 1 }] : [],
      ),
    });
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
  const quantities = new Map<number, number>();
  for (const { product_id, quantity } of active.items) {
    quantities.set(product_id, (quantities.get(product_id) ?? 0) + quantity);
  }
  const total =
    lines.reduce((n, x) => n + (x.value?.price || 0) * x.l.quantity, 0) - active.discount;
  const staleItems = lines.some((x) => x.stale);
  const checkoutDisabled = !lines.length || total < 1 || busy || staleItems;
  const openPayment = () => paymentDialog.current?.showModal();
  const summary = "Lihat pesanan, " + count + " item, " + rp(total);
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
      if (!lookup) {
        await call(s.preparePay, payment);
        if (!(await write({ active, held, pending: payment }))) return;
      }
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
        paymentDialog.current?.close();
        // A failed acknowledgement leaves the server warning for manual review.
        await call(s.acknowledge, {key:payment.idempotency_key}).catch(() =>
          say("Struk tercatat. Konfirmasi penerimaan belum terkirim, periksa Sif."));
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
  const filtered = data.products.filter(
    (x) =>
      [x.name, x.sku, x.barcode, x.category]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()) &&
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
      data-layout-mode={layout}
      data-saving={writes > 0}
      data-cart={cartOpen}
      data-docked={docked}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !p && !paymentDialog.current?.open && cartOpen) {
          openCart(false);
          setTab("pesanan");
        }
      }}
    >
      <div className="catalog-col">
        {data.unresolved > 0 && <button className="notice" role="alert" onClick={()=>go("Sif")}>
          {data.unresolved} pembayaran belum pasti · Periksa di Sif sebelum menagih
        </button>}
        <LoadError error={error} retry={refresh} />
        <div className="catalog-bar">
          <div className="row chips">
            {["", "*", "+", ...new Set(data.products.map((x) => x.category))].map((x) => (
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
                  name={x === "*" ? "star" : x === "+" ? "chart-column" : x ? "tag" : "layout-grid"}
                />
                {x === "*" ? "Favorit" : x === "+" ? "Sering dijual" : x || "Semua"}
              </button>
            ))}
          </div>
        </div>
        <div className="catalog-scroll">
          <div className={"shelf " + (mode === "Baris" ? "list" : "")}>
            {filtered.slice(0, limit).map((x) => (
              <article key={x.id} className={quantities.has(x.id) ? "in-cart" : ""}>
                <button onClick={() => pick(x)}>
                  {mode === "Kotak" || x.image ? (
                    x.image ? (
                      <img
                        loading="lazy"
                        alt=""
                        crossOrigin="use-credentials"
                        src={base + "/api/file/products/" + x.id}
                      />
                    ) : (
                      <div className="photo-placeholder">{x.name.slice(0, 2)}</div>
                    )
                  ) : (
                    <div className="h-12" />
                  )}
                  <span className="product-name">
                    {x.name}
                    {mode === "Baris" && quantities.has(x.id) && (
                      <b className="cart-badge">{quantities.get(x.id)}</b>
                    )}
                  </span>
                  <span className="accent product-price">
                    {rp(x.price)}
                    {quantities.has(x.id) ? (
                      mode === "Kotak" && <b className="cart-badge">{quantities.get(x.id)}</b>
                    ) : (
                      <Glyph name="plus" size={16} />
                    )}
                  </span>
                  {x.track_stock && <span className="muted">Stok {x.stock - x.held}</span>}
                </button>
                {quantities.has(x.id) && (
                  <button
                    aria-label={"Kurangi " + x.name}
                    className="unpick"
                    onClick={() => unpick(x)}
                  >
                    <span>−</span>
                  </button>
                )}
                <button
                  aria-label={"Favorit " + x.name}
                  aria-pressed={fav.includes(x.id)}
                  className="star"
                  onClick={() => {
                    const a = fav.includes(x.id) ? fav.filter((id) => id !== x.id) : [...fav, x.id];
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
            <button className="show-more" onClick={() => more(limit + 48)}>
              Tampilkan lagi
            </button>
          )}
        </div>
      </div>
      {p && (
        <Options
          p={p}
          add={add}
          initial={editing !== undefined ? active.items[editing] : undefined}
          cancel={() => {
            select(undefined);
            editLine(undefined);
          }}
        />
      )}
      <aside className="basket card" id="pesanan">
        {compact && (
          <div className="order-bar">
            <button
              type="button"
              className="jump"
              aria-label={summary}
              aria-expanded="false"
              onClick={() => {
                setTab("pesanan");
                openCart(true);
              }}
            >
              <Glyph name="shopping-bag" />
                <span>
                  Pesanan · {count} item
                <strong>{rp(total)}</strong>
              </span>
              <Glyph name="chevron-right" size={18} />
            </button>
            <button
              type="button"
              className="primary"
              aria-haspopup="dialog"
              disabled={checkoutDisabled}
              onClick={openPayment}
            >
              Bayar <Glyph name="arrow-right" size={18} />
            </button>
          </div>
        )}
        {docked && !compact && (
          <button
            className="primary jump"
            aria-label={summary}
            aria-expanded="false"
            onClick={() => openCart(true)}
          >
            <Glyph name="shopping-bag" size={18} />
            <span>Pesanan · {count} item</span> <strong>{rp(total)}</strong>
            <Glyph name="chevron-right" size={18} />
          </button>
        )}
        <div className="basket-tabs" role="tablist" aria-label="Panel pesanan">
          <button
            role="tab"
            aria-selected={tab === "pesanan"}
            className={tab === "pesanan" ? "primary" : ""}
            onClick={() => setTab("pesanan")}
          >
            <Glyph name="shopping-bag" size={16} /> Pesanan <b className="badge">{count}</b>
          </button>
          <button
            role="tab"
            aria-selected={tab === "hold"}
            className={tab === "hold" ? "primary" : ""}
            onClick={() => setTab("hold")}
          >
            <Glyph name="history" size={16} /> Hold <b className="badge">{held.length}</b>
          </button>
          <button
            className="compact-queue"
            onClick={refresh}
            aria-label={"Perbarui katalog, antrean berikutnya " + s.queueLabel(data.next_queue)}
            title="Perbarui katalog"
          >
            <span aria-hidden="true">↻</span> {s.queueLabel(data.next_queue)}
          </button>
          <button
            className="return-menu"
            aria-label="Kembali ke menu"
            onClick={() => {
              setTab("pesanan");
              openCart(false);
            }}
          >
            <Glyph name="x" size={18} />
          </button>
        </div>
        {tab === "hold" && !docked ? (
          <div className="held-list">
            {!held.length && (
              <p className="muted">
                Belum ada pesanan yang ditahan. Tekan Hold di tab Pesanan untuk menahan pesanan ini.
              </p>
            )}
            {held.map((cart, i) => {
              const n = cart.items.reduce((a, l) => a + l.quantity, 0);
              const sum =
                cart.items.reduce((a, l) => {
                  const pr = data.products.find((x) => x.id === l.product_id);
                  return a + (pr ? (s.price(pr, l)?.price || 0) * l.quantity : 0);
                }, 0) - cart.discount;
              return (
                <div key={i} className="held-item">
                  <div>
                    <strong>Hold {i + 1}</strong>
                    <small>
                      {n} item ·{" "}
                      {cart.items
                        .map(
                          (l) => data.products.find((x) => x.id === l.product_id)?.name || "Item",
                        )
                        .slice(0, 3)
                        .join(", ")}
                      {cart.items.length > 3 ? "…" : ""}
                    </small>
                    <b>{rp(sum)}</b>
                  </div>
                  <div className="row">
                    <button
                      className="primary"
                      onClick={() => {
                        write({
                          held: [
                            ...held.filter((_, j) => i !== j),
                            ...(lines.length ? [active] : []),
                          ],
                          active: cart,
                        });
                        setTab("pesanan");
                      }}
                    >
                      Lanjutkan
                    </button>
                    <button
                      aria-label={"Hapus Hold " + (i + 1)}
                      onClick={() => write({ held: held.filter((_, j) => i !== j), active })}
                    >
                      ×
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <>
            <div className="queue-chip">
              <span>
                Antrean berikutnya <b>{s.queueLabel(data.next_queue)}</b>
              </span>
              <button className="refresh" onClick={refresh}>
                Perbarui katalog
              </button>
            </div>
            {compact && staleItems && <p role="alert">Harga/opsi berubah. Periksa pesanan.</p>}
            <div className="order-lines" hidden={compact} ref={list} aria-label="Item pesanan">
              {!lines.length && <p className="muted">Pilih produk untuk memulai pesanan.</p>}
              {(compact ? [] : lines).map(({ product, value, stale, l }, i) => {
                const update = (quantity: number) =>
                  change({
                    items: active.items
                      .map((x, j) => (i === j ? { ...x, quantity } : x))
                      .filter((x) => x.quantity > 0),
                  });
                const detail = [
                  value?.options.join(", "),
                  l.note,
                  stale ? "Harga/opsi berubah" : "",
                ]
                  .filter(Boolean)
                  .join(" · ");
                const edit = () => {
                  if (product) {
                    editLine(i);
                    select(product);
                  }
                };
                const label = product?.name || "Item tidak tersedia";
                const price = rp((value?.price || 0) * l.quantity);
                if (docked)
                  return (
                    <button
                      type="button"
                      key={i}
                      className="dock-item"
                      onClick={edit}
                      title={detail || label}
                    >
                      <span>{l.quantity}×</span>
                      <span>
                        {label}
                        {detail && <small>{detail}</small>}
                      </span>
                      <strong>{price}</strong>
                    </button>
                  );
                return (
                  <div key={i} className="order-line" title={detail || undefined}>
                    <button
                      className="edit-line"
                      aria-label="Ubah pilihan"
                      title="Ubah pilihan (ukuran, kemanisan, topping)"
                      onClick={edit}
                    >
                      <span className="order-line-name">
                        {label}
                        {detail && <small>{detail}</small>}
                      </span>
                      <Glyph name="pencil" size={14} />
                    </button>
                    <strong className="order-line-price">{price}</strong>
                    <button aria-label="Kurangi jumlah" onClick={() => update(l.quantity - 1)}>
                      −
                    </button>
                    <b className="order-line-qty">{l.quantity}</b>
                    <button
                      aria-label="Tambah jumlah"
                      disabled={l.quantity === 999}
                      onClick={() => update(l.quantity + 1)}
                    >
                      <Glyph name="plus" size={14} />
                    </button>
                    <button
                      className="order-line-x"
                      aria-label="Hapus item"
                      onClick={() => update(0)}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
            {quantityWarning && (
              <p role="alert" className="notice">
                {quantityWarning}
              </p>
            )}
            {notice && (
              <p role="alert" className="notice">
                {notice}
              </p>
            )}
            <div className="basket-controls">
              <div className="cart-actions">
                <button
                  className="hold-btn"
                  aria-label="Hold pesanan ini"
                  title="Hold pesanan ini"
                  disabled={!lines.length || held.length >= 20}
                  onClick={() => {
                    write({ held: [...held, active], active: blank });
                    setTab("hold");
                  }}
                >
                  <Glyph name="history" size={16} />
                </button>
                <div className="order-type-toggle" role="tablist" aria-label="Jenis pesanan">
                  <button
                    role="tab"
                    aria-selected={active.order_type === "dine_in"}
                    className={active.order_type === "dine_in" ? "active" : ""}
                    onClick={() => change({ order_type: "dine_in" })}
                  >
                    Dine In
                  </button>
                  <button
                    role="tab"
                    aria-selected={active.order_type === "takeaway"}
                    className={active.order_type === "takeaway" ? "active" : ""}
                    onClick={() => change({ order_type: "takeaway" })}
                  >
                    Bungkus
                  </button>
                </div>
                {u.permissions.diskon && (
                  <button
                    className="discount-toggle"
                    data-active={active.discount > 0}
                    aria-expanded={adjusting}
                    onClick={() => adjust(!adjusting)}
                  >
                    Diskon
                  </button>
                )}
              </div>
              <div className="row justify-between muted basket-subtotal">
                <span>Subtotal{active.discount > 0 && " − " + rp(active.discount)}</span>
                <span>{rp(total + active.discount)}</span>
              </div>
              {u.permissions.diskon && adjusting && (
                <Rupiah
                  label="Diskon rupiah"
                  value={active.discount}
                  onValue={(raw) => change({ discount: +raw })}
                />
              )}

              <button
                aria-label="Buka pembayaran"
                className="primary checkout"
                disabled={checkoutDisabled}
                onClick={openPayment}
              >
                Bayar <span>{rp(total)}</span>
              </button>
            </div>
          </>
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
                <Rupiah
                  label="Uang diterima"
                  value={cash}
                  onValue={(raw) => tender(raw)}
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
                (method === "cash" ? +cash < total : !verified)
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
      </aside>
    </div>
  );
}
