import type { Plan } from "../engine/types"
import { CUSTOM_ID, customCounts, customTiming, customToExercise, parseCustom, type CustomExercise } from "./custom"
import { findExercise, goals, type Exercise, type Goal } from "./exercises"
import { validPlan } from "./plans"

export interface ExerciseRoute {
  view: "exercise"
  exercise: Exercise
  custom?: CustomExercise
  plan?: Plan
}

export type Route =
  | { view: "home"; goal?: Goal; badLink?: boolean }
  | { view: "history" | "about" | "new" }
  /** `back` is the exercise that the person came from. */
  | { view: "settings"; back?: ExerciseRoute }
  | ExerciseRoute

/** Reads the address, such as "?exercise=box&min=5". The address can come from anyone, so every value is checked. */
export function parseRoute(search: string): Route {
  const params = new URLSearchParams(search)
  const view = params.get("view")
  if (view === "history" || view === "about" || view === "new") return { view }
  if (view === "settings") {
    const back = parseRoute(params.get("back") ?? "")
    return back.view === "exercise" ? { view, back } : { view }
  }

  const id = params.get("exercise")
  if (id === null) {
    const goal = goals.find((value) => value === params.get("goal"))
    return goal ? { view: "home", goal } : { view: "home" }
  }

  if (id === CUSTOM_ID) {
    const numbers = (params.get("s") ?? "").split("-").map((part) => (part === "" ? NaN : Number(part)))
    if (numbers.length !== customCounts.length) return { view: "home", badLink: true }
    const counts = Object.fromEntries(customCounts.map((count, i) => [count, numbers[i]]))
    const custom = parseCustom({ ...counts, name: params.get("name") ?? "" })
    if (!custom) return { view: "home", badLink: true }
    const exercise = customToExercise(custom)
    return { view: "exercise", exercise, custom, plan: parsePlan(exercise, params) }
  }

  const exercise = findExercise(id)
  if (!exercise) return { view: "home", badLink: true }
  return { view: "exercise", exercise, plan: parsePlan(exercise, params) }
}

function parsePlan(exercise: Exercise, params: URLSearchParams): Plan | undefined {
  const read = (name: string) => Number(params.get(name))
  if (params.has("min")) return validPlan(exercise, { unit: "minutes", value: read("min") })
  if (params.has("breaths")) return validPlan(exercise, { unit: "breaths", value: read("breaths") })
  if (params.has("rounds")) return validPlan(exercise, { unit: "rounds", value: read("rounds"), holdSeconds: read("hold") })
}

/** Address of the settings, with a way back to an exercise. */
export const settingsLink = (back: string) => `?${new URLSearchParams({ view: "settings", back })}`

/** Makes the query string for an exercise and, optionally, a length. */
export function exerciseLink(target: { exercise: Exercise; custom?: CustomExercise }, plan?: Plan): string {
  const params = new URLSearchParams({ exercise: target.exercise.id })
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
