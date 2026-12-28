import { useSyncExternalStore } from "react";

export type ViewMode = "Kotak" | "Baris";
export type RegisterLayout = "bottom" | "columns";
const VIEW = "pos-view";
export type ShellTheme = "classic" | "modern";
type ColorMode = "light" | "dark";
const SHELL = "pos-shell-theme";
const COLOR = "theme";
const changed = "pos-display-change";
const landscape = "(min-width: 640px) and (orientation: landscape)";
const systemDark = "(prefers-color-scheme: dark)";

function watch(onChange: () => void) {
  const media = [matchMedia(landscape), matchMedia(systemDark)];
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

function useChoice<T extends string>(key: string, initial: T, alternative: T) {
  const value = useSyncExternalStore<T>(watch, () =>
    localStorage.getItem(key) === alternative ? alternative : initial,
  );
  return [value, (next: T) => save(key, next)] as const;
}

export function useViewMode() {
  return useChoice<ViewMode>(VIEW, "Kotak", "Baris");
}

export function useShellTheme() {
  return useChoice<ShellTheme>(SHELL, "classic", "modern");
}

export function useColorMode() {
  const color = useSyncExternalStore<ColorMode>(watch, () => {
    const stored = localStorage.getItem(COLOR);
    if (stored === "light" || stored === "dark") return stored;
    return matchMedia(systemDark).matches ? "dark" : "light";
  });
  return [color, (value: ColorMode) => save(COLOR, value)] as const;
}

export function useRegisterLayout() {
  const layout = useSyncExternalStore<RegisterLayout>(watch, () =>
    matchMedia(landscape).matches ? "columns" : "bottom",
  );
  return { layout };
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
