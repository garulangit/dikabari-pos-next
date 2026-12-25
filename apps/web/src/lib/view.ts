import { useEffect, useState } from "react";
export type ViewMode = "Kotak" | "Baris";
const KEY = "pos-view";
export const getView = (): ViewMode =>
  localStorage.getItem(KEY) === "Baris" ? "Baris" : "Kotak";
export function setView(mode: ViewMode) {
  localStorage.setItem(KEY, mode);
  dispatchEvent(new CustomEvent("pos-view", { detail: mode }));
}
export function useViewMode(): [ViewMode, (m: ViewMode) => void] {
  const [mode, set] = useState<ViewMode>(getView);
  useEffect(() => {
    const on = (e: Event) => set((e as CustomEvent<ViewMode>).detail);
    addEventListener("pos-view", on);
    return () => removeEventListener("pos-view", on);
  }, []);
  return [mode, setView];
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
