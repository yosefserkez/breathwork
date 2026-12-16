import type { Exercise } from "./exercises"

/** An exercise that the person made. All times are in seconds. */
export interface CustomExercise {
  name: string
  in: number
  holdFull: number
  out: number
  holdEmpty: number
}

export const CUSTOM_ID = "custom"
export const customLimits = {
  in: { min: 1, max: 15 },
  holdFull: { min: 0, max: 30 },
  out: { min: 1, max: 30 },
  holdEmpty: { min: 0, max: 30 },
} as const
export const MAX_NAME_LENGTH = 40

type Count = keyof typeof customLimits
export const customCounts = Object.keys(customLimits) as Count[]

/** Checks data from a link, a form or storage. Returns null when a value is missing or out of range. */
export function parseCustom(input: unknown): CustomExercise | null {
  if (typeof input !== "object" || input === null) return null
  const record = input as Record<string, unknown>
  const name = typeof record.name === "string" ? record.name.trim().slice(0, MAX_NAME_LENGTH) : ""
  const result: CustomExercise = { name: name || "My exercise", in: 0, holdFull: 0, out: 0, holdEmpty: 0 }
  for (const count of customCounts) {
    const value = record[count]
    if (typeof value !== "number" || !Number.isFinite(value)) return null
    const rounded = Math.round(value * 2) / 2
    if (rounded < customLimits[count].min || rounded > customLimits[count].max) return null
    result[count] = rounded
  }
  return result
}

export const customTiming = (custom: CustomExercise) =>
  [custom.in, custom.holdFull, custom.out, custom.holdEmpty].join("-")

export const sameCustom = (a: CustomExercise, b: CustomExercise) => a.name === b.name && customTiming(a) === customTiming(b)

function warningFor(custom: CustomExercise): string | undefined {
  const safety = "You can faint. Sit or lie down. Never do this in or near water or while you drive."
  if (custom.holdFull >= 15 || custom.holdEmpty >= 15) return `This exercise has a long hold. ${safety}`
  if (custom.in + custom.holdFull + custom.out + custom.holdEmpty < 4) return `This exercise is fast. ${safety}`
}

export function customToExercise(custom: CustomExercise): Exercise {
  return {
    id: CUSTOM_ID,
    name: custom.name,
    goals: [],
    timing: customTiming(custom),
    summary: "A custom exercise.",
    pacing: {
      type: "cycle",
      steps: [
        { phase: "in", seconds: custom.in },
        { phase: "hold-full", seconds: custom.holdFull },
        { phase: "out", seconds: custom.out },
        { phase: "hold-empty", seconds: custom.holdEmpty },
      ],
    },
    defaultMinutes: 5,
    about: "A custom exercise. Make the counts shorter if you have to strain.",
    howTo: [],
    feels: "",
    avoid:
      "Ask a doctor first if you are pregnant, or if you have a heart, lung or seizure condition or high blood pressure.",
    evidence: "",
    sourceIds: [],
    strongWarning: warningFor(custom),
  }
}
