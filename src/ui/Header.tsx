import { useEffect, useState } from "react"
import { HistoryIcon, MoonIcon, SunIcon } from "./icons"
import { Link } from "./Link"

const currentTheme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light")

function ThemeButton() {
  const [theme, setTheme] = useState(currentTheme)
  const next = theme === "dark" ? "light" : "dark"

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#121212" : "#ffffff")
  }, [theme])

  return (
    <button
      className="icon-button"
      aria-label={`Change to ${next} mode`}
      onClick={() => {
        document.documentElement.dataset.theme = next
        try {
          localStorage.setItem("breathwork-theme", next)
        } catch {
          // Storage is blocked. The choice lasts until the page closes.
        }
        setTheme(next)
      }}
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  )
}

export function Header() {
  return (
    <header className="header">
      <nav aria-label="Site">
        <a className="owner" href="https://yosefserkez.com">
          Yosef Serkez
        </a>
        <span aria-hidden="true">|</span>
        <a href="https://tools.yosefserkez.com/">tools</a>
        <span aria-hidden="true">|</span>
        <Link to="">breathwork</Link>
      </nav>
      <div className="header-actions">
        <Link className="icon-button" to="?view=history" aria-label="History">
          <HistoryIcon />
        </Link>
        <ThemeButton />
      </div>
    </header>
  )
}
