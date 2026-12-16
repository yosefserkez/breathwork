import { describe, expect, it } from "vitest"
import { CUSTOM_ID } from "../src/data/custom"
import { defaultPlan } from "../src/data/plans"
import { exercises } from "../src/data/exercises"
import { sources } from "../src/data/sources"
import { buildTimeline } from "../src/engine/timeline"

it("has a unique id for each exercise", () => {
  const ids = exercises.map((exercise) => exercise.id)
  expect(new Set(ids).size).toBe(ids.length)
  expect(ids).not.toContain(CUSTOM_ID)
})

it("has an https link for each source", () => {
  for (const source of Object.values(sources)) expect(source.url).toMatch(/^https:\/\//)
})

describe.each(exercises)("$name", (exercise) => {
  const { pacing } = exercise
  const steps = pacing.type === "cycle" ? pacing.steps : [...pacing.breath, ...pacing.after]

  it("has full text and at least one source and goal", () => {
    for (const text of [exercise.summary, exercise.about, exercise.feels, exercise.avoid, exercise.evidence]) {
      expect(text.length).toBeGreaterThan(20)
    }
    expect(exercise.howTo.length).toBeGreaterThanOrEqual(3)
    expect(exercise.sourceIds.length).toBeGreaterThan(0)
    expect(exercise.goals.length).toBeGreaterThan(0)
  })

  it("has steps longer than zero, with an inhale and an exhale", () => {
    expect(steps.every((step) => step.seconds > 0)).toBe(true)
    const breath = pacing.type === "cycle" ? pacing.steps : pacing.breath
    expect(breath.some((step) => step.phase === "in")).toBe(true)
    expect(breath.some((step) => step.phase === "out")).toBe(true)
  })

  it("has a default session of 1 to 15 minutes", () => {
    const minutes = buildTimeline(pacing, defaultPlan(exercise)).total / 60_000
    expect(minutes).toBeGreaterThan(1)
    expect(minutes).toBeLessThan(15)
  })

  it("has a strong warning if it is fast or has a long hold", () => {
    const fast = pacing.type === "rounds"
    const longHold = steps.some((step) => step.phase.startsWith("hold") && step.seconds >= 15)
    if (fast || longHold) expect(exercise.strongWarning).toBeTruthy()
  })
})
