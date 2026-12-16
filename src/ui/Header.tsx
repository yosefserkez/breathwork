import type { Route } from "../data/links"
import { AboutIcon, ExercisesIcon, HistoryIcon, SettingsIcon } from "./icons"
import { Link } from "./Link"

const sections = [
  { to: "", label: "Exercises", Icon: ExercisesIcon, views: ["home", "exercise", "new"] },
  { to: "?view=history", label: "History", Icon: HistoryIcon, views: ["history"] },
  { to: "?view=settings", label: "Settings", Icon: SettingsIcon, views: ["settings"] },
  { to: "?view=about", label: "About", Icon: AboutIcon, views: ["about"] },
]

/** Name and main menu. On a phone, the menu is a bar at the bottom of the screen. */
export function Header({ view }: { view: Route["view"] }) {
  return (
    <header className="header">
      <Link className="brand" to="">
        <img src="./icon.svg" alt="" width="28" height="28" />
        Breathwork
      </Link>
      <nav className="menu" aria-label="Main">
        {sections.map(({ to, label, Icon, views }) => (
          <Link key={label} to={to} aria-current={views.includes(view) ? "page" : undefined}>
            <Icon />
            {label}
          </Link>
        ))}
      </nav>
    </header>
  )
}
