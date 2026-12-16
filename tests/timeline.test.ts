import { describe, expect, it } from "vitest"
import { findExercise } from "../src/data/exercises"
import { lungLevel } from "../src/engine/lungs"
import { buildTimeline, stepIndexAt } from "../src/engine/timeline"
import type { CyclePacing } from "../src/engine/types"

const pacing = (id: string) => findExercise(id)!.pacing
const phases = (timeline: ReturnType<typeof buildTimeline>) => timeline.steps.map((step) => step.phase)

describe("cycle pacing", () => {
  it("puts the steps end to end with no gap", () => {
    const timeline = buildTimeline(pacing("box"), { unit: "minutes", value: 5 }, 5)
    expect(timeline.steps[0]).toMatchObject({ phase: "ready", start: 0, end: 5000 })
    timeline.steps.slice(1).forEach((step, i) => expect(step.start).toBe(timeline.steps[i].end))
    expect(timeline.total).toBe(timeline.steps.at(-1)!.end)
  })

  it("leaves out a hold of zero length", () => {
    const zero: CyclePacing = {
      type: "cycle",
      steps: [
        { phase: "in", seconds: 4 },
        { phase: "hold-full", seconds: 0 },
        { phase: "out", seconds: 6 },
        { phase: "hold-empty", seconds: 0 },
      ],
    }
    const timeline = buildTimeline(zero, { unit: "breaths", value: 2 })
    expect(phases(timeline)).toEqual(["in", "out", "in", "out"])
    expect(timeline.total).toBe(20_000)
  })

  it("rounds a time to the nearest full cycle, with at least one", () => {
    // 19 seconds per breath: 120 / 19 is 6.3.
    expect(buildTimeline(pacing("478"), { unit: "minutes", value: 2 }).breaths).toBe(6)
    expect(buildTimeline(pacing("box"), { unit: "minutes", value: 0 }).breaths).toBeGreaterThanOrEqual(1)
  })

  it("keeps half seconds exact", () => {
    expect(buildTimeline(pacing("coherent"), { unit: "breaths", value: 100 }).total).toBe(1_100_000)
  })

  it("counts two breaths in a cycle of alternate nostril breathing", () => {
    const timeline = buildTimeline(pacing("nostril"), { unit: "breaths", value: 3 })
    expect(timeline.breaths).toBe(4)
    expect(timeline.steps.map((step) => step.breath)).toEqual([1, 1, 2, 2, 3, 3, 4, 4])
  })
})

describe("rounds pacing", () => {
  it("ends each round with the chosen hold and skips the last rest", () => {
    const timeline = buildTimeline(pacing("rounds"), { unit: "rounds", value: 2, holdSeconds: 45 })
    const holds = timeline.steps.filter((step) => step.phase === "hold-empty")
    expect(holds.map((step) => step.end - step.start)).toEqual([45_000, 45_000])
    expect(phases(timeline).filter((phase) => phase === "rest")).toHaveLength(1)
    expect(timeline.steps.at(-1)).toMatchObject({ phase: "out", round: 2 })
    // Two rounds of 30 three-second breaths, a 45 s hold and 22 s of recovery, with one 10 s rest.
    expect(timeline.total).toBe((2 * (90 + 45 + 22) + 10) * 1000)
  })

  it("limits the number of rounds", () => {
    expect(buildTimeline(pacing("rounds"), { unit: "rounds", value: 99, holdSeconds: 15 }).rounds).toBe(4)
  })
})

it("finds the step at a time, with a step boundary in the next step", () => {
  const timeline = buildTimeline(pacing("box"), { unit: "breaths", value: 1 })
  expect([0, 3999, 4000, 15_999, 16_000, 99_000].map((time) => stepIndexAt(timeline, time))).toEqual([0, 0, 1, 3, 3, 3])
})

it("has no jump in the lung level between steps", () => {
  for (const id of ["box", "sigh", "478", "nostril"]) {
    const timeline = buildTimeline(pacing(id), { unit: "breaths", value: 2 }, 3)
    timeline.steps.slice(1).forEach((step, i) => {
      expect(lungLevel(timeline, i, step.start)).toBeCloseTo(lungLevel(timeline, i + 1, step.start))
    })
  }
})
