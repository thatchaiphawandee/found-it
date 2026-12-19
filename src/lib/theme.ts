// Theme choice: "system" follows the device, "light"/"dark" are fixed. No saved choice means light.
// Kept in localStorage; <html data-theme> always holds the resolved light/dark.
export type Theme = "system" | "light" | "dark";
export const THEME_KEY = "theme";

// Runs inline in <head> before first paint, so a dark page never flashes white.
// Also follows the device live while the choice is "system".
export const themeScript = `(() => {
  const m = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    let t = "light";
    try { t = localStorage.getItem("${THEME_KEY}") || "light"; } catch {}
    document.documentElement.dataset.theme = t === "system" ? (m.matches ? "dark" : "light") : t;
  };
  apply();
  m.addEventListener("change", apply);
  addEventListener("storage", apply); // choice changed in another tab
  window.__applyTheme = apply;
})();`;
