import { describe, expect, it } from "vitest"
import { CUSTOM_ID } from "../src/data/custom"
import { defaultPlan } from "../src/data/plans"
import { patterns } from "../src/data/patterns"
import { sources } from "../src/data/sources"
import { buildTimeline } from "../src/engine/timeline"

it("has a unique id for each pattern", () => {
  const ids = patterns.map((pattern) => pattern.id)
  expect(new Set(ids).size).toBe(ids.length)
  expect(ids).not.toContain(CUSTOM_ID)
})

it("has an https link for each source", () => {
  for (const source of Object.values(sources)) expect(source.url).toMatch(/^https:\/\//)
})

describe.each(patterns)("$name", (pattern) => {
  const { pacing } = pattern
  const steps = pacing.type === "cycle" ? pacing.steps : [...pacing.breath, ...pacing.after]

  it("has full text and at least one source and goal", () => {
    for (const text of [pattern.summary, pattern.about, pattern.feels, pattern.avoid, pattern.evidence]) {
      expect(text.length).toBeGreaterThan(20)
    }
    expect(pattern.howTo.length).toBeGreaterThanOrEqual(3)
    expect(pattern.sourceIds.length).toBeGreaterThan(0)
    expect(pattern.goals.length).toBeGreaterThan(0)
  })

  it("has steps longer than zero, with an inhale and an exhale", () => {
    expect(steps.every((step) => step.seconds > 0)).toBe(true)
    const breath = pacing.type === "cycle" ? pacing.steps : pacing.breath
    expect(breath.some((step) => step.phase === "in")).toBe(true)
    expect(breath.some((step) => step.phase === "out")).toBe(true)
  })

  it("has a default session of 1 to 15 minutes", () => {
    const minutes = buildTimeline(pacing, defaultPlan(pattern)).total / 60_000
    expect(minutes).toBeGreaterThan(1)
    expect(minutes).toBeLessThan(15)
  })

  it("has a strong warning if it is fast or has a long hold", () => {
    const fast = pacing.type === "rounds"
    const longHold = steps.some((step) => step.phase.startsWith("hold") && step.seconds >= 15)
    if (fast || longHold) expect(pattern.strongWarning).toBeTruthy()
  })
})
