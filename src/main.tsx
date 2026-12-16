import { createRoot } from "react-dom/client"
import { App } from "./App"
import "./styles.css"
import { watchTheme } from "./ui/theme"

watchTheme()

createRoot(document.getElementById("root")!).render(<App />)

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  // The file sits next to the page, so it controls only this tool and not the rest of the site.
  navigator.serviceWorker.register("./sw.js", { scope: "./", updateViaCache: "none" }).catch(() => {})
}
