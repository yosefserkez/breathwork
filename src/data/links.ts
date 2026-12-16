import type { Plan } from "../engine/types"
import { CUSTOM_ID, customCounts, customTiming, customToPattern, parseCustom, type CustomPattern } from "./custom"
import { findPattern, type Pattern } from "./patterns"
import { validPlan } from "./plans"

export type Route =
  | { view: "home"; badLink?: boolean }
  | { view: "history" }
  | { view: "new" }
  | { view: "pattern"; pattern: Pattern; custom?: CustomPattern; plan?: Plan }

/** Reads the address, such as "?p=box&min=5". The address can come from anyone, so every value is checked. */
export function parseRoute(search: string): Route {
  const params = new URLSearchParams(search)
  const view = params.get("view")
  if (view === "history" || view === "new") return { view }

  const id = params.get("p")
  if (id === null) return { view: "home" }

  if (id === CUSTOM_ID) {
    const numbers = (params.get("s") ?? "").split("-").map((part) => (part === "" ? NaN : Number(part)))
    if (numbers.length !== customCounts.length) return { view: "home", badLink: true }
    const counts = Object.fromEntries(customCounts.map((count, i) => [count, numbers[i]]))
    const custom = parseCustom({ ...counts, name: params.get("name") ?? "" })
    if (!custom) return { view: "home", badLink: true }
    const pattern = customToPattern(custom)
    return { view: "pattern", pattern, custom, plan: parsePlan(pattern, params) }
  }

  const pattern = findPattern(id)
  if (!pattern) return { view: "home", badLink: true }
  return { view: "pattern", pattern, plan: parsePlan(pattern, params) }
}

function parsePlan(pattern: Pattern, params: URLSearchParams): Plan | undefined {
  const read = (name: string) => Number(params.get(name))
  if (params.has("min")) return validPlan(pattern, { unit: "minutes", value: read("min") })
  if (params.has("breaths")) return validPlan(pattern, { unit: "breaths", value: read("breaths") })
  if (params.has("rounds")) return validPlan(pattern, { unit: "rounds", value: read("rounds"), holdSeconds: read("hold") })
}

/** Makes the query string for a pattern and, optionally, a length. */
export function patternLink(target: { pattern: Pattern; custom?: CustomPattern }, plan?: Plan): string {
  const params = new URLSearchParams({ p: target.pattern.id })
  if (target.custom) {
    params.set("s", customTiming(target.custom))
    params.set("name", target.custom.name)
  }
  if (plan?.unit === "minutes") params.set("min", String(plan.value))
  if (plan?.unit === "breaths") params.set("breaths", String(plan.value))
  if (plan?.unit === "rounds") {
    params.set("rounds", String(plan.value))
    if (plan.holdSeconds > 0) params.set("hold", String(plan.holdSeconds))
  }
  return `?${params}`
}
