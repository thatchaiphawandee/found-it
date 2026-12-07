"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { THEME_KEY, type Theme } from "@/lib/theme";

const NEXT: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" };
const LABEL: Record<Theme, string> = { system: "ตามเครื่อง", light: "โหมดสว่าง", dark: "โหมดมืด" };
const ICON = { system: Monitor, light: Sun, dark: Moon };

// The saved choice lives in localStorage; React reads it as an external store.
// On the server there is no choice yet (null), so the icon stays hidden until hydration.
const read = (): Theme => {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch { return "system"; }
};
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb); // another tab changed it
  window.addEventListener("themechange", cb);
  return () => { window.removeEventListener("storage", cb); window.removeEventListener("themechange", cb); };
};

// One button that cycles follow device → light → dark. The theme script in
// <head> does the actual work; this only stores the choice and re-runs it.
export function ThemeToggle() {
  const theme = useSyncExternalStore<Theme | null>(subscribe, read, () => null);

  const change = () => {
    const next = NEXT[theme ?? "system"];
    try {
      if (next === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {}
    (window as Window & { __applyTheme?: () => void }).__applyTheme?.();
    window.dispatchEvent(new Event("themechange"));
  };

  const current = theme ?? "system";
  const Icon = ICON[current];
  return (
    <button
      type="button"
      onClick={change}
      className="grid size-11 place-items-center rounded-lg text-slate-600 transition-colors duration-200 hover:bg-slate-100 active:scale-95 motion-reduce:active:scale-100"
      aria-label={`ธีม: ${LABEL[current]} กดเพื่อเปลี่ยนเป็น${LABEL[NEXT[current]]}`}
      title={LABEL[current]}
    >
      <Icon className={`size-5 ${theme ? "" : "opacity-0"}`} aria-hidden />
    </button>
  );
}
