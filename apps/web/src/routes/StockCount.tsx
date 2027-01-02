import { useState } from "react";
import * as s from "@pos/shared";
import { call, date, rp } from "../lib/api";
import { Action, LoadError, Loading, useLoad, message } from "../lib/ui";

export function StockCount({ back }: { back: () => void }) {
  const list = useLoad(() => call(s.counts, {}));
  const [session, set] = useState<s.Count>();
  const [key, renew] = useState(() => crypto.randomUUID());
  const [busy, lock] = useState(false);
  const [notice, say] = useState("");
  const current = list.data?.find((x) => x.state === "open");
  function leave() {
    set(undefined);
    say("");
    list.refresh();
    renew(crypto.randomUUID());
  }
  if (!session)
    return (
      <div className="stack">
        <button className="link" onClick={back}>
          ← Stok produk
        </button>
        <section className="card count-head">
          <small>PERSEDIAAN</small>
          <h1>Stock Opname</h1>
          <p>
            Hitung saat tidak ada mutasi. Saldo awal menjadi pembanding. Stok
            berubah hanya saat sesi ditutup.
          </p>
          {list.error ? (
            <LoadError error={list.error} retry={list.refresh} />
          ) : !list.data ? (
            <Loading />
          ) : (
            <Action
              run={async () =>
                set(
                  current
                    ? await call(s.readCount, { id: current.id })
                    : await call(s.openCount, { key }),
                )
              }
            >
              {current ? "Lanjutkan sesi #" + current.id : "Buka sesi opname"}
            </Action>
          )}
        </section>
        <h2>Riwayat sesi</h2>
        {list.data?.length === 0 && <p>Belum ada sesi.</p>}
        {list.data?.map((x) => (
          <div className="card" key={x.id}>
            <b>
              #{x.id} · {date(x.opened_at)} WIB
            </b>
            <span>
              {x.state === "open"
                ? "Sedang dihitung"
                : x.state === "cancelled"
                  ? "Dibatalkan"
                  : x.matched +
                    " cocok · Selisih " +
                    x.delta +
                    " unit · " +
                    rp(x.value!)}
            </span>
            <Action
              run={async () => set(await call(s.readCount, { id: x.id }))}
            >
              Lihat sesi #{x.id}
            </Action>
          </div>
        ))}
      </div>
    );
  const { items, id, revision, state } = session;
  const open = state === "open";
  const filled = items.filter((x) => x.actual !== null);
  const diff = filled.filter((x) => x.expected !== x.actual);
  function change(i: number, patch: Partial<s.Count["items"][number]>) {
    set(
      (prev) =>
        prev && {
          ...prev,
          items: prev.items.map((x, j) => (i === j ? { ...x, ...patch } : x)),
        },
    );
    say("");
  }
  async function submit(action: "save" | "close" | "cancel") {
    if (!session || busy) return;
    if (action === "cancel" && !confirm("Batalkan sesi tanpa mengubah stok?"))
      return;
    if (
      action === "close" &&
      !confirm("Tutup sesi dan catat penyesuaian " + diff.length + " produk?")
    )
      return;
    lock(true);
    try {
      if (action === "cancel") {
        await call(s.cancelCount, { id, revision });
        leave();
        return;
      }
      set(
        await call(action === "close" ? s.closeCount : s.saveCount, {
          id,
          revision,
          items: items.map(({ id, actual, reason }) => ({
            id,
            actual,
            reason,
          })),
        }),
      );
      say(
        action === "close"
          ? "Stok diperbarui dan mutasi tercatat."
          : "Hitungan tersimpan.",
      );
    } catch (e) {
      say(message(e));
    } finally {
      lock(false);
    }
  }
  return (
    <div className="stack">
      <button
        className="link"
        disabled={busy}
        onClick={() => {
          if (
            !open ||
            confirm("Kembali? Hitungan yang belum disimpan akan hilang.")
          )
            leave();
        }}
      >
        ← Semua sesi
      </button>
      <header className="card count-head">
        <small>
          {date(session.opened_at)} WIB · Petugas #{session.opened_by}
        </small>
        <h1>Stock Opname #{id}</h1>
        <progress value={filled.length} max={items.length} />
        <strong>
          {filled.length}/{items.length} dihitung ·{" "}
          {filled.length - diff.length} cocok
        </strong>
        {state === "closed" && (
          <p>
            Selisih {session.delta} unit · {rp(session.value!)} berdasarkan
            modal · Ditutup #{session.closed_by} pada {date(session.closed_at!)}
          </p>
        )}
        {state === "cancelled" && <p>Dibatalkan tanpa penyesuaian.</p>}
      </header>
      {items.map((x, i) => {
        const delta = x.actual === null ? null : x.actual - x.expected;
        return (
          <section key={x.id} className="card count-row">
            <div>
              <b>{x.name}</b>
              <small>Stok awal {x.expected}</small>
            </div>
            <label>
              Fisik
              <input
                type="number"
                inputMode="numeric"
                min="0"
                max="999999999"
                disabled={!open || busy}
                value={x.actual ?? ""}
                onChange={(e) => {
                  const v = e.target.value;
                  if (/^\d{0,9}$/.test(v))
                    change(i, { actual: v ? Number(v) : null });
                }}
              />
            </label>
            <strong>
              {delta === null
                ? "Belum dihitung"
                : delta === 0
                  ? "Cocok"
                  : delta > 0
                    ? "Lebih " + delta
                    : "Kurang " + -delta}
            </strong>
            {!!delta && (
              <label>
                Alasan
                <select
                  disabled={!open || busy}
                  value={x.reason ?? ""}
                  onChange={(e) =>
                    change(i, {
                      reason: s.reason
                        .optional()
                        .parse(e.target.value || undefined),
                    })
                  }
                >
                  <option value="">Pilih alasan</option>
                  {s.reason.options.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
            )}
          </section>
        );
      })}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      {open && (
        <div className="row">
          <button disabled={busy} onClick={() => submit("save")}>
            Simpan hitungan
          </button>
          <button
            className="primary"
            disabled={
              busy ||
              filled.length !== items.length ||
              diff.some((x) => !x.reason)
            }
            onClick={() => submit("close")}
          >
            Tutup sesi
          </button>
          <button disabled={busy} onClick={() => submit("cancel")}>
            Batalkan sesi
          </button>
        </div>
      )}
    </div>
  );
}
