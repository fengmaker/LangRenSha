const themeStorageKey = "masters-archive:theme";
export const themeColors = { dark: "#111815", light: "#f6f4ed" } as const;

export const restoreThemeScript = `try {
  if (localStorage.getItem(${JSON.stringify(themeStorageKey)}) === "light") {
    document.documentElement.dataset.theme = "light";
    document.getElementById("browser-theme")?.setAttribute("content", ${JSON.stringify(themeColors.light)});
  }
} catch {}`;

export function switchSiteTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = theme;
  document.getElementById("browser-theme")?.setAttribute("content", themeColors[theme]);
  try {
    localStorage.setItem(themeStorageKey, theme);
  } catch {
    // Keep the current page usable when the browser blocks local storage.
  }
}
