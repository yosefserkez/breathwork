export type Theme = "auto" | "light" | "dark"

// index.html reads the same key before the first paint.
const KEY = "breathwork-theme"
const systemDark = () => matchMedia("(prefers-color-scheme: dark)")

export function loadTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === "light" || saved === "dark" ? saved : "auto"
  } catch {
    return "auto"
  }
}

function apply() {
  const theme = loadTheme()
  const dark = theme === "dark" || (theme === "auto" && systemDark().matches)
  show(dark ? "dark" : "light")
}

function show(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#121212" : "#ffffff")
}

export function saveTheme(theme: Theme) {
  try {
    if (theme === "auto") localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, theme)
    apply()
  } catch {
    // Storage is blocked. The choice lasts until the page closes.
    if (theme !== "auto") show(theme)
  }
}

/** Follows the device when the theme is automatic. */
export function watchTheme() {
  apply()
  systemDark().addEventListener("change", apply)
}
