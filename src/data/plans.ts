import { MAX_BREATHS, MAX_MINUTES } from "../engine/timeline"
import type { Plan } from "../engine/types"
import type { Pattern } from "./patterns"

export function defaultPlan(pattern: Pattern): Plan {
  const { pacing } = pattern
  return pacing.type === "rounds"
    ? { unit: "rounds", value: pacing.defaultRounds, holdSeconds: pacing.hold?.defaultSeconds ?? 0 }
    : { unit: "minutes", value: pattern.defaultMinutes }
}

/** Returns the plan when it fits the pattern. Otherwise it returns the default plan. */
export function validPlan(pattern: Pattern, input: unknown): Plan {
  const fallback = defaultPlan(pattern)
  if (typeof input !== "object" || input === null) return fallback
  const { unit, value, holdSeconds } = input as Record<string, unknown>
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback

  const { pacing } = pattern
  if (pacing.type === "rounds") {
    if (unit !== "rounds" || !Number.isInteger(value) || value < 1 || value > pacing.maxRounds) return fallback
    const hold = pacing.hold?.options.find((option) => option === holdSeconds) ?? pacing.hold?.defaultSeconds ?? 0
    return { unit, value, holdSeconds: hold }
  }
  if (unit === "minutes" && value >= 0.5 && value <= MAX_MINUTES) return { unit, value }
  if (unit === "breaths" && Number.isInteger(value) && value >= 1 && value <= MAX_BREATHS) return { unit, value }
  return fallback
}
