import {
  useState,
  useEffect,
  type ReactNode,
  type InputHTMLAttributes,
} from "react";
import { Failure } from "./api";
export const message = (e: unknown) =>
  e instanceof Failure ? e.message : "Periksa koneksi dan muat ulang.";
export function useLoad<T>(load: () => Promise<T>, key = "", { clearOnLoad = false } = {}) {
  const [data, set] = useState<T>(),
    [version, refresh] = useState(0),
    [error, fail] = useState("");
  useEffect(() => {
    let active = true;
    fail("");
    if (clearOnLoad) set(undefined);
    load()
      .then((v) => {
        if (active) set(v);
      })
      .catch((e) => {
        if (active) fail(message(e));
      });
    return () => {
      active = false;
    };
  }, [version, key, clearOnLoad]);
  return { data, refresh: () => refresh((v) => v + 1), error };
}
export function Loading({ label = "Memuat…" }: { label?: string }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <p>{label}</p>
      <div className="skeleton" aria-hidden="true"><i /><i /><i /></div>
    </div>
  );
}
export function LoadError({ error, retry }: { error: string; retry?: () => void }) {
  if (!error) return null;
  return (
    <div className="notice error load-error" role="alert">
      <p>{error}</p>
      {retry && <button onClick={retry}>Coba lagi</button>}
    </div>
  );
}
export type Fields = Record<string, string>;
export function Form({
  title,
  submit = "Simpan",
  children,
  onSave,
}: {
  title?: string;
  submit?: string;
  children?: ReactNode;
  onSave: (f: Fields, form: FormData) => Promise<unknown>;
}) {
  const [busy, set] = useState(false),
    [notice, say] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        set(true);
        say("");
        const data = new FormData(e.currentTarget);
        try {
          const value = await onSave(Object.fromEntries(data) as Fields, data);
          say(typeof value === "string" ? value : "Berhasil disimpan.");
        } catch (e) {
          say(message(e));
        } finally {
          set(false);
        }
      }}
    >
      {title && <h2>{title}</h2>}
      {children}
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <button type="submit" disabled={busy}>
        {busy ? "Memproses…" : submit}
      </button>
    </form>
  );
}
export function Field({
  label,
  ...p
}: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={p.type === "checkbox" ? "row" : ""}>
      {label}
      <input
        required={p.type !== "checkbox"}
        min={p.type === "number" ? 0 : undefined}
        {...p}
      />
    </label>
  );
}
export function Action({
  children,
  run,
}: {
  children: ReactNode;
  run: () => Promise<unknown>;
}) {
  const [busy, set] = useState(false);
  return (
    <button
      disabled={busy}
      onClick={async () => {
        set(true);
        try {
          await run();
        } catch (e) {
          alert(message(e));
        } finally {
          set(false);
        }
      }}
    >
      {children}
    </button>
  );
}
