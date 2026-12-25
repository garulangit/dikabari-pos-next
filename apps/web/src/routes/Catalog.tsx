import { Glyph } from "../lib/Glyph";
import { useState } from "react";
import * as s from "@pos/shared";
import { base, call, encode, rp, date } from "../lib/api";
import { Form, Field, Action, useLoad } from "../lib/ui";
type Product = s.Product;
type Choices = Product["variants"];
function ChoicesEditor({
  choices,
  set,
}: {
  choices: Choices;
  set: (a: Choices) => void;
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
          <Field
            label="Harga ekstra"
            type="number"
            value={v.price}
            onChange={(e) =>
              set(
                choices.map((a, j) =>
                  i === j ? { ...a, price: +e.target.value } : a,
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
        disabled={choices.length >= 12}
        onClick={() => set([...choices, { name: "", price: 0 }])}
      >
        + Pilihan
      </button>
    </>
  );
}
function Edit({ p, done }: { p?: Product; done: () => void }) {
  const [variants, set] = useState(p?.variants || []),
    [groups, group] = useState(p?.modifiers || []);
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
          price: +f.price,
          cost: +f.cost,
          track_stock: !!f.track,
          stock: p ? undefined : +f.stock,
          low_stock_threshold: +f.low,
          active: !!f.active,
          available: !!f.available,
          flexible_price: !!f.flex,
          variants,
          modifiers: groups,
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
      <Field label="Kategori" name="category" defaultValue={p?.category} />
      <Field
        label="Deskripsi"
        name="description"
        required={false}
        defaultValue={p?.description || ""}
      />
      <div className="grid grid-cols-2 gap-2">
        <Field
          label="Harga jual"
          name="price"
          type="number"
          min={1}
          defaultValue={p?.price}
        />
        <Field
          label="Modal"
          name="cost"
          type="number"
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
          defaultChecked={p?.track_stock}
          label="Lacak stok"
        />
        <Field
          type="checkbox"
          name="flex"
          defaultChecked={p?.flexible_price}
          label="Harga jasa fleksibel"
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
      <h3>Varian · pilih satu</h3>
      <ChoicesEditor choices={variants} set={set} />
      <h3>Tambahan</h3>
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
          group([...groups, { name: "", multiple: false, options: [] }])
        }
      >
        + Grup tambahan
      </button>
    </Form>
  );
}
function Stock({ p, done }: { p: Product; done: () => void }) {
  const { data, error } = useLoad(() => call(s.movements, { id: p.id }));
  return (
    <>
      <Form
        title={p.name + " · saldo " + p.stock}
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
      <section className="card">
        <h2>Riwayat stok</h2>
        {error}
        {data?.map((r, i) => (
          <div key={i}>
            {date(r.created_at)} · {r.note} · {r.quantity} → {r.balance}
          </div>
        ))}
      </section>
    </>
  );
}
export function Catalog() {
  const { data, error, refresh } = useLoad(() => call(s.catalog, {}));
  const [kind, setKind] = useState(""),
    [category, setCategory] = useState("");
  const [edit, open] = useState<Product | null>(),
    [stock, view] = useState<Product>(),
    [q, search] = useState(""),
    [filter, choose] = useState("");
  const done = () => {
    open(undefined);
    view(undefined);
    refresh();
  };
  if (edit !== undefined || stock)
    return (
      <div className="stack product-editor">
        <button className="link" onClick={done}>
          <Glyph name="arrow-left" />
          Katalog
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
  return (
    <>
      <div className="row justify-between">
        <div>
          <h1>Katalog</h1>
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
        {error}
        <div className="catalog-list">
          {!products?.length && data && (
            <p className="empty-state">
              {data.length ? "Item tidak ditemukan" : "Katalog masih kosong"}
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
  );
}
