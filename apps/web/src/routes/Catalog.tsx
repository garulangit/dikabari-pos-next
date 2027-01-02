import { StockCount } from "./StockCount";
import { Rupiah } from "../lib/Rupiah";
import { Glyph } from "../lib/Glyph";
import { useViewMode } from "../lib/view";
import { useState } from "react";
import * as s from "@pos/shared";
import { base, call, encode, rp, date } from "../lib/api";
import { Form, Field, Action, useLoad, Loading, LoadError } from "../lib/ui";
type Product = s.Product;
type Choices = Product["variants"];
function ChoicesEditor({
  choices,
  set,
  max = 12,
}: {
  choices: Choices;
  set: (a: Choices) => void;
  max?: number;
}) {
  return (
    <>
      {choices.map((v, i) => (
        <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
          <Field
            label="Nama"
            value={v.name}
            onChange={(e) =>
              set(
                choices.map((a, j) =>
                  i === j ? { ...a, name: e.target.value } : a,
                ),
              )
            }
          />
          <Rupiah
            label="Harga ekstra"
            value={v.price}
            onValue={(raw) =>
              set(
                choices.map((a, j) =>
                  i === j ? { ...a, price: +raw } : a,
                ),
              )
            }
          />
          <button
            type="button"
            onClick={() => set(choices.filter((_, j) => i !== j))}
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        disabled={choices.length >= max}
        onClick={() => set([...choices, { name: "", price: 0 }])}
      >
        + Pilihan
      </button>
    </>
  );
}
function Edit({ p, done }: { p?: Product; done: () => void }) {
  const [variants, set] = useState(p?.variants || []),
    // modifiers produk = gabungan khusus + template; yang khusus saja
    // yang disimpan kembali, template disimpan sebagai tempelan grup.
    [groups, group] = useState(
      (p?.modifiers || []).slice(
        0,
        (p?.modifiers || []).length - (p?.option_group_ids || []).length,
      ),
    ),
    [attached, attach] = useState<number[]>(p?.option_group_ids || []);
  const templates = useLoad(() => call(s.optionGroups, {}));
  return (
    <Form
      title="Informasi katalog"
      onSave={async (f, form) => {
        await call(s.saveProduct, {
          id: p?.id,
          name: f.name,
          description: f.description || null,
          category: f.category,
          sku: f.sku || null,
          barcode: f.barcode || null,
          kind: f.kind as Product["kind"],
          usage: f.usage as Product["usage"],
          price: +f.price,
          cost: +f.cost,
          track_stock: !!f.track,
          stock: p ? undefined : +f.stock,
          low_stock_threshold: +f.low,
          active: !!f.active,
          available: !!f.available,
          flexible_price: !!f.flex,
          choose_on_click: !!f.selera,
          variants,
          modifiers: groups,
          option_group_ids: attached,
          photo: f.remove ? null : await encode(form),
        });
        done();
      }}
    >
      <Field label="Nama item" name="name" defaultValue={p?.name} />
      <label>
        Jenis
        <select name="kind" defaultValue={p?.kind}>
          <option value="product">Barang</option>
          <option value="part">Suku cadang</option>
          <option value="service">Jasa</option>
        </select>
      </label>
      <label>
        Dipakai untuk
        <select name="usage" defaultValue={p?.usage ?? "both"}>
          <option value="both">Jual di kasir + pakai di servis</option>
          <option value="sale">Jual di kasir saja</option>
          <option value="service">Pakai di servis saja</option>
        </select>
      </label>
      <Field label="Kategori" name="category" defaultValue={p?.category} />
      <Field
        label="Deskripsi"
        name="description"
        required={false}
        defaultValue={p?.description || ""}
      />
      <div className="grid grid-cols-2 gap-2">
        <Rupiah
          label="Harga jual"
          name="price"
          min={1}
          defaultValue={p?.price}
        />
        <Rupiah
          label="Modal"
          name="cost"
          defaultValue={p?.cost ?? 0}
        />
        <Field
          label="SKU"
          name="sku"
          required={false}
          defaultValue={p?.sku || ""}
        />
        <Field
          label="Kode batang"
          name="barcode"
          required={false}
          defaultValue={p?.barcode || ""}
        />
        {!p && (
          <Field
            label="Stok awal"
            type="number"
            name="stock"
            defaultValue={0}
          />
        )}
        <Field
          label="Batas menipis"
          name="low"
          type="number"
          defaultValue={p?.low_stock_threshold ?? 5}
        />
      </div>
      <section className="card product-status">
        <h2>Status penjualan</h2>
        <Field
          type="checkbox"
          name="active"
          defaultChecked={p?.active ?? true}
          label="Aktif"
        />
        <Field
          type="checkbox"
          name="available"
          defaultChecked={p?.available ?? true}
          label="Tersedia"
        />
        <Field
          type="checkbox"
          name="track"
          defaultChecked={p?.track_stock ?? true}
          label="Lacak stok"
        />
        <Field
          type="checkbox"
          name="flex"
          defaultChecked={p?.flexible_price}
          label="Harga jasa fleksibel"
        />
        <Field
          type="checkbox"
          name="selera"
          defaultChecked={p?.choose_on_click}
          label="Menu selera — ketuk di kasir langsung memilih (mis. topping). Tanpa centang, menu langsung masuk pesanan dengan bawaan dan pilihan diubah lewat pensil di pesanan."
        />
      </section>
      <section className="card product-photo">
        <h2>Foto item</h2>
        <Field
          label="Foto · maks. 2 MB"
          type="file"
          name="photo"
          accept="image/png,image/jpeg,image/webp"
          required={false}
        />
        {p?.image && <Field type="checkbox" name="remove" label="Lepas foto" />}
      </section>
      <h3>Submenu produk ini (checklist)</h3>
      <p className="muted">
        Centang submenu yang berlaku untuk menu ini saja — topping seblak
        tidak akan muncul di menu lain yang tidak mencentangnya. Grup
        dibuat sekali di tab Grup Pilihan; topping baru cukup ditambah di
        grupnya, semua menu yang mencentang ikut berubah.
      </p>
      {templates.error ? (
        <LoadError error={templates.error} retry={templates.refresh} />
      ) : !templates.data ? (
        <Loading label="Memuat grup pilihan…" />
      ) : !templates.data.length ? (
        <p className="empty-state">
          Belum ada grup. Buat dulu di tab Grup Pilihan.
        </p>
      ) : (
        templates.data.map((g) => (
          <Field
            key={g.id}
            type="checkbox"
            label={`${g.name} · ${g.required ? "wajib" : "opsional"} · ${g.multiple ? "boleh banyak" : "pilih satu"} (${g.options.map((o) => o.name).join(", ")})`}
            checked={attached.includes(g.id)}
            onChange={(e) =>
              attach(
                e.target.checked
                  ? [...attached, g.id]
                  : attached.filter((x) => x !== g.id),
              )
            }
          />
        ))
      )}
      <h3>Varian · pilih satu</h3>
      <ChoicesEditor choices={variants} set={set} />
      <h3>Tambahan khusus produk ini</h3>
      {groups.map((g, i) => {
        const update = (x: Partial<typeof g>) =>
          group(groups.map((a, j) => (j === i ? { ...a, ...x } : a)));
        return (
          <section className="notice stack" key={i}>
            <Field
              label="Nama grup"
              value={g.name}
              onChange={(e) => update({ name: e.target.value })}
            />
            <Field
              type="checkbox"
              label="Boleh pilih beberapa"
              checked={g.multiple}
              onChange={(e) => update({ multiple: e.target.checked })}
            />
            <ChoicesEditor
              max={48}
              choices={g.options}
              set={(options) => update({ options })}
            />
            <button
              type="button"
              onClick={() => group(groups.filter((_, j) => j !== i))}
            >
              Hapus grup
            </button>
          </section>
        );
      })}
      <button
        type="button"
        disabled={groups.length >= 8}
        onClick={() =>
          group([...groups, { name: "", multiple: false, required: false, options: [] }])
        }
      >
        + Grup tambahan
      </button>
    </Form>
  );
}

function GroupEdit({
  g,
  done,
}: {
  g?: s.OptionGroup;
  done: () => void;
}) {
  const [options, set] = useState(g?.options || [{ name: "", price: 0 }]),
    [multiple, setMultiple] = useState(g?.multiple ?? false),
    [required, setRequired] = useState(g?.required ?? false);
  return (
    <Form
      title={g ? "Ubah grup pilihan" : "Grup pilihan baru"}
      onSave={async (f) => {
        await call(s.saveOptionGroup, {
          id: g?.id,
          name: f.name,
          multiple,
          required,
          options,
        });
        done();
      }}
    >
      <Field label="Nama grup" name="name" defaultValue={g?.name} />
      <Field
        type="checkbox"
        label="Boleh pilih beberapa (mis. Topping)"
        checked={multiple}
        onChange={(e) => setMultiple(e.target.checked)}
      />
      <Field
        type="checkbox"
        label="Wajib dipilih kasir (mis. Ukuran, Kemanisan, Level)"
        checked={required}
        onChange={(e) => setRequired(e.target.checked)}
      />
      <p className="muted">
        Harga di bawah adalah selisih dari harga dasar produk. Pilihan
        pertama jadi bawaan kasir untuk grup wajib pilih satu.
      </p>
      <ChoicesEditor choices={options} set={set} max={48} />
    </Form>
  );
}
function Groups() {
  const { data, error, refresh } = useLoad(() => call(s.optionGroups, {}));
  const [edit, open] = useState<s.OptionGroup | null>();
  if (edit !== undefined)
    return (
      <div className="stack">
        <button className="link" onClick={() => open(undefined)}>
          <Glyph name="arrow-left" />
          Grup Pilihan
        </button>
        <GroupEdit
          g={edit || undefined}
          done={() => {
            open(undefined);
            refresh();
          }}
        />
      </div>
    );
  return (
    <section className="card ledger">
      <div className="filters">
        <div>
          <h2>Grup Pilihan</h2>
          <small>
            Ukuran, Kemanisan, Level, Topping — dibuat sekali, ditempel ke
            produk lewat centang di form produk.
          </small>
        </div>
        <button className="primary" onClick={() => open(null)}>
          <Glyph name="plus" />
          Tambah grup
        </button>
      </div>
      {error ? (
        <LoadError error={error} retry={refresh} />
      ) : !data && <Loading label="Memuat grup pilihan…" />}
      {data && !data.length && (
        <p className="empty-state">
          Belum ada grup. Contoh: Ukuran (wajib), Kemanisan (wajib),
          Topping (boleh banyak).
        </p>
      )}
      <div className="stack">
        {data?.map((g) => (
          <article className="card" key={g.id}>
            <div className="row justify-between">
              <h3>{g.name}</h3>
              <span className="badge">
                {g.required ? "Wajib" : "Opsional"} ·{" "}
                {g.multiple ? "Boleh banyak" : "Pilih satu"}
              </span>
            </div>
            <small>
              {g.options
                .map((o) => o.name + (o.price ? " +" + rp(o.price) : ""))
                .join(" · ")}
            </small>
            <small>Nempel di {g.product_count} produk</small>
            <div className="row">
              <button onClick={() => open(g)}>Edit</button>
              <Action
                run={async () => {
                  if (
                    !confirm(
                      "Hapus grup " +
                        g.name +
                        "? Grup lepas dari semua produk. Struk lama tidak berubah.",
                    )
                  )
                    return;
                  await call(s.deleteOptionGroup, { id: g.id });
                  refresh();
                }}
              >
                Hapus
              </Action>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
function Stock({ p, done }: { p: Product; done: () => void }) {
  const { data, error, refresh } = useLoad(() => call(s.movements, { id: p.id }));
  return (
    <>
      <div className="detail-grid">
        <section className="card">
          <h2>{p.name}</h2>
          <small>
            {p.category} · {p.sku}
          </small>
          <h1>{p.stock} unit</h1>
          <p>Batas stok menipis {p.low_stock_threshold}</p>
          <p>Dipesan {p.held}</p>
        </section>
        <Form
          title="Catat perubahan stok"
          submit="Simpan perubahan"
          onSave={async (f) => {
            await call(s.move, {
              id: p.id,
              expected: p.stock,
              type: f.type as "adjustment" | "restock",
              quantity: +f.qty,
              note: f.note,
            });
            done();
          }}
        >
          <select aria-label="Jenis perubahan stok" name="type">
            <option value="restock">Barang masuk</option>
            <option value="adjustment">Koreksi ke saldo baru</option>
          </select>
          <Field label="Jumlah" type="number" name="qty" />
          <Field label="Catatan" name="note" />
        </Form>
      </div>
      <section className="card ledger">
        <h2>Riwayat stok</h2>
        {error ? <LoadError error={error} retry={refresh} /> : !data && <Loading label="Memuat riwayat stok…" />}
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Catatan</th>
                <th>Perubahan</th>
                <th>Saldo</th>
              </tr>
            </thead>
            <tbody>
              {data?.map((r, i) => (
                <tr key={i}>
                  <td>{date(r.created_at)}</td>
                  <td>{r.note}</td>
                  <td>{r.quantity}</td>
                  <td>{r.balance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data && !data.length && !error && (
          <p className="empty-state">Belum ada riwayat stok.</p>
        )}
      </section>
    </>
  );
}
export function Catalog({
  inventory,
  go,
}: {
  inventory: boolean;
  go: (page: string) => void;
}) {
  const { data, error, refresh } = useLoad(() => call(s.catalog, {}));
  const [viewMode] = useViewMode();
  const [kind, setKind] = useState(""),
    [category, setCategory] = useState("");
  const [tab, setTab] = useState<"produk" | "grup">("produk");
  const [edit, open] = useState<Product | null>(),
    [stock, view] = useState<Product>(),
    [q, search] = useState(""),
    [filter, choose] = useState("");
  const done = () => {
    open(undefined);
    view(undefined);
    refresh();
  };
  const [counting, count] = useState(false);
  if (inventory && counting) return <StockCount back={()=>{count(false);refresh();}}/>;
  if (edit !== undefined || stock)
    return (
      <div className={stock ? "stack" : "stack product-editor"}>
        <button className="link" onClick={done}>
          <Glyph name="arrow-left" />
          {inventory ? "Stok produk" : "Produk"}
        </button>
        {!stock && <h1>{edit ? "Ubah item" : "Tambah produk atau jasa"}</h1>}
        {stock ? (
          <Stock p={stock} done={done} />
        ) : (
          <Edit p={edit || undefined} done={done} />
        )}
      </div>
    );
  const products = data?.filter(
    (p) =>
      (!kind || p.kind === kind) &&
      (!category || p.category === category) &&
      !!p.archived_at === (filter === "archive") &&
      (filter !== "low" ||
        (p.track_stock && p.stock <= p.low_stock_threshold)) &&
      [p.name, p.sku, p.category, p.barcode]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  if (inventory) {
    const tracked = products
      ?.filter((p) => p.track_stock)
      .sort((a, b) => a.stock - b.stock);
    const low = data?.filter(
      (p) =>
        !p.archived_at && p.track_stock && p.stock <= p.low_stock_threshold,
    ).length;
    return (
      <>
        {!!low && (
          <button className="notice warn" onClick={() => choose("low")}>
            <Glyph name="triangle-alert" />
            {low} produk menipis atau habis <Glyph name="chevron-right" />
          </button>
        )}
        <section className="card ledger">
          <div className="filters">
            <div>
              <h1>Stok produk</h1>
              <small>Diurutkan dari stok terendah.</small>
            </div>
            <button className="primary" onClick={()=>count(true)}>Stock Opname</button>
            <button onClick={() => go("Katalog")}>
              <Glyph name="package" />
              Kelola produk
            </button>
          </div>
          <div className="filters">
            <input
              type="search"
              value={q}
              aria-label="Cari produk"
              placeholder="Nama, SKU, kode batang"
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Kategori"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Semua kategori</option>
              {[...new Set(data?.map((p) => p.category))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <label className="row">
              <input
                type="checkbox"
                checked={filter === "low"}
                onChange={(e) => choose(e.target.checked ? "low" : "")}
              />
              Stok menipis
            </label>
          </div>
          {error ? <LoadError error={error} retry={refresh} /> : !data && <Loading label="Memuat stok…" />}
          <div className={"inventory-list " + viewMode.toLowerCase()}>
            {tracked?.map((p) => (
              <button key={p.id} onClick={() => view(p)}>
                {p.image ? (
                  <img
                    alt=""
                    loading="lazy"
                    crossOrigin="use-credentials"
                    src={base + "/api/file/products/" + p.id}
                  />
                ) : (
                  <Glyph name="package" />
                )}
                <span>
                  {p.name}
                  <small>
                    {p.category} {p.sku}
                  </small>
                </span>
                <span>
                  {p.stock} unit<small>Batas {p.low_stock_threshold}</small>
                  {p.held > 0 && <small>Tersedia {p.stock - p.held}</small>}
                </span>
                <b>Kelola stok</b>
                <Glyph name="chevron-right" size={16} />
              </button>
            ))}
          </div>
          {tracked && !tracked.length && (
            <p className="empty-state">Tidak ada produk yang cocok.</p>
          )}
        </section>
      </>
    );
  }
  return (
    <>
      <div className="row" role="tablist" aria-label="Produk dan grup pilihan">
        <button
          role="tab"
          aria-selected={tab === "produk"}
          className={tab === "produk" ? "primary" : ""}
          onClick={() => setTab("produk")}
        >
          Produk
        </button>
        <button
          role="tab"
          aria-selected={tab === "grup"}
          className={tab === "grup" ? "primary" : ""}
          onClick={() => setTab("grup")}
        >
          Grup Pilihan
        </button>
      </div>
      {tab === "grup" ? (
        <Groups />
      ) : (
        <>
      <div className="row justify-between">
        <div>
          <h1>Produk</h1>
          <small>{products?.length} item</small>
        </div>
        <button className="primary" onClick={() => open(null)}>
          <Glyph name="plus" />
          Tambah produk atau jasa
        </button>
      </div>
      <section className="card ledger">
        <div className="filters">
          <input
            className="grow"
            aria-label="Cari produk"
            placeholder="Nama, kategori, SKU, kode batang"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <select
            aria-label="Jenis item"
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="">Semua jenis</option>
            <option value="product">Barang</option>
            <option value="part">Suku cadang</option>
            <option value="service">Jasa</option>
          </select>
          <select
            aria-label="Kategori"
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">Semua kategori</option>
            {Array.from(new Set(data?.map((p) => p.category))).map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <select
            aria-label="Status produk"
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">Semua item</option>
            <option value="low">Stok menipis</option>
            <option value="archive">Arsip</option>
          </select>
        </div>
        {error ? <LoadError error={error} retry={refresh} /> : !data && <Loading label="Memuat katalog…" />}
        <div className={"catalog-list " + viewMode.toLowerCase()}>
          {!products?.length && data && (
            <p className="empty-state">
              {data.length ? "Item tidak ditemukan" : "Produk masih kosong"}
            </p>
          )}
          {products?.map((p) => (
            <article className="card" key={p.id}>
              <div className="row">
                {p.image && (
                  <img
                    loading="lazy"
                    crossOrigin="use-credentials"
                    alt=""
                    className="size-16 rounded-xl object-cover"
                    src={base + "/api/file/products/" + p.id}
                  />
                )}
                {!p.image && <Glyph name="package" />}
                <div>
                  <h3>{p.name}</h3>
                  <small>
                    {[p.category, p.sku].filter(Boolean).join(" · ")}
                  </small>
                </div>
              </div>
              <b>{rp(p.price)}</b>
              <span>
                {p.track_stock ? (
                  <button
                    className="link"
                    disabled={!!p.archived_at}
                    onClick={() => view(p)}
                  >
                    Stok {p.stock}
                    {p.stock <= p.low_stock_threshold && (
                      <Glyph name="triangle-alert" size={16} />
                    )}
                  </button>
                ) : (
                  "Tidak dilacak"
                )}
                {p.track_stock && p.held > 0 && <small className="block">Tersedia {p.stock - p.held}</small>}
              </span>
              <span>
                <span className="badge">
                  {p.archived_at
                    ? "Diarsipkan"
                    : !p.active
                      ? "Nonaktif"
                      : p.track_stock && p.stock <= 0
                        ? "Habis"
                        : !p.available
                          ? "Tidak tersedia"
                          : "Tersedia"}
                </span>
              </span>
              <div className="row">
                {!p.archived_at && (
                  <>
                    <button onClick={() => open(p)}>Edit</button>
                  </>
                )}
                <Action
                  run={async () => {
                    await call(s.archive, {
                      id: p.id,
                      archive: !p.archived_at,
                    });
                    refresh();
                  }}
                >
                  {p.archived_at ? "Pulihkan" : "Arsipkan"}
                </Action>
              </div>
            </article>
          ))}
        </div>
      </section>
        </>
      )}
    </>
  );
}
