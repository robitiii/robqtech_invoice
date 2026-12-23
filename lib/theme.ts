export type AppTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "robqtech_dashboard_theme";

export function getActiveTheme(): AppTheme {
  if (typeof document === "undefined") return "light";
  if (document.documentElement.dataset.theme === "dark") return "dark";
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // ignore storage access issues
  }
  return "light";
}

/**
 * Switches theme atomically in a single frame with zero CSS transition ripple
 * and zero parent React tree reconciliation.
 */
export function applyAtomicTheme(next: AppTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.add("theme-switching");
  root.dataset.theme = next;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // ignore storage access issues
  }
  // Force one synchronous style/layout flush while transitions are frozen
  void root.offsetHeight;
  requestAnimationFrame(() => {
    root.classList.remove("theme-switching");
  });
  window.dispatchEvent(new CustomEvent("robqtech:theme-change", { detail: next }));
}
