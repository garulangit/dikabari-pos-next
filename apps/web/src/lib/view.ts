import { useSyncExternalStore } from "react";

export type ViewMode = "Kotak" | "Baris";
export type RegisterLayout = "bottom" | "columns";
const VIEW = "pos-view";
const LAYOUT = "pos-register-layout";
const changed = "pos-display-change";
const wide = "(min-width: 640px)";
const landscape = wide + " and (orientation: landscape)";

function watch(onChange: () => void) {
  const media = [matchMedia(wide), matchMedia(landscape)];
  media.forEach((query) => query.addEventListener("change", onChange));
  addEventListener(changed, onChange);
  addEventListener("storage", onChange);
  return () => {
    media.forEach((query) => query.removeEventListener("change", onChange));
    removeEventListener(changed, onChange);
    removeEventListener("storage", onChange);
  };
}

function save(key: string, value: string) {
  localStorage.setItem(key, value);
  dispatchEvent(new Event(changed));
}

export function useViewMode() {
  const view = useSyncExternalStore<ViewMode>(watch, () =>
    localStorage.getItem(VIEW) === "Baris" ? "Baris" : "Kotak",
  );
  return [view, (mode: ViewMode) => save(VIEW, mode)] as const;
}

export function useRegisterLayout() {
  const preference = useSyncExternalStore<RegisterLayout>(watch, () => {
    const saved = localStorage.getItem(LAYOUT);
    if (saved === "bottom" || saved === "columns") return saved;
    return matchMedia(landscape).matches ? "columns" : "bottom";
  });
  const fits = useSyncExternalStore(watch, () => matchMedia(wide).matches);
  return {
    preference,
    layout: fits ? preference : "bottom",
    setLayout: (mode: RegisterLayout) => save(LAYOUT, mode),
  };
}

export type HistoryEntry = { page: string; label: string; at: number };
const HKEY = "pos-history";
export const readHistory = (): HistoryEntry[] => {
  try {
    return JSON.parse(localStorage.getItem(HKEY) || "[]");
  } catch {
    return [];
  }
};
export function recordHistory(page: string, label: string) {
  const list = readHistory().filter((x) => x.page !== page);
  list.unshift({ page, label, at: Date.now() });
  localStorage.setItem(HKEY, JSON.stringify(list.slice(0, 12)));
  dispatchEvent(new Event("pos-history"));
}
