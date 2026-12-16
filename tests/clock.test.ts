import { beforeEach, describe, expect, it } from "vitest"
import { SessionClock } from "../src/engine/clock"
import { buildTimeline } from "../src/engine/timeline"
import type { CyclePacing } from "../src/engine/types"

const box: CyclePacing = {
  type: "cycle",
  steps: (["in", "hold-full", "out", "hold-empty"] as const).map((phase) => ({ phase, seconds: 4 })),
}

let time: number
let clock: SessionClock
const phase = () => clock.timeline.steps[clock.stepIndex].phase
/** Moves time forward with ticks that are late by a different amount each time. */
const run = (milliseconds: number) => {
  const end = time + milliseconds
  for (let i = 0; time < end; i++) {
    time = Math.min(end, time + 170 + ((i * 37) % 900))
    clock.tick()
  }
}

beforeEach(() => {
  time = 1_000_000
  clock = new SessionClock(buildTimeline(box, { unit: "breaths", value: 10 }, 5), () => time)
  clock.start()
})

describe("SessionClock", () => {
  it("does not drift when ticks are late", () => {
    run(5_000 + 9 * 16_000 + 4_100)
    expect(clock.stepIndex).toBe(1 + 9 * 4 + 1)
    expect(clock.elapsed).toBe(153_100)
  })

  it("finishes at the end of the timeline and not before", () => {
    run(164_999)
    expect(clock.status).toBe("running")
    run(1)
    expect(clock.status).toBe("finished")
    expect(clock.practised).toBe(160_000)
  })

  it("resumes in the same place in the same phase", () => {
    run(5_000 + 9_000)
    expect(phase()).toBe("out")
    clock.pause()
    time += 3_600_000
    expect(clock.elapsed).toBe(14_000)
    clock.start()
    expect(phase()).toBe("out")
    run(2_999)
    expect(phase()).toBe("out")
    run(1)
    expect(phase()).toBe("hold-empty")
  })

  it("ignores a second start or pause", () => {
    run(6_000)
    clock.start()
    expect(clock.elapsed).toBe(6_000)
    clock.pause()
    time += 500
    clock.pause()
    expect(clock.elapsed).toBe(6_000)
  })

  it("does not count skipped time or the countdown as practice", () => {
    run(5_000 + 5_000)
    clock.skipStep()
    expect(phase()).toBe("out")
    expect(clock.practised).toBe(5_000)
    run(1_000)
    expect(clock.practised).toBe(6_000)
  })

  it("pauses at the last known position after the device sleeps", () => {
    run(7_000)
    time += 60_000
    expect(clock.tick()).toBe("slept")
    expect(clock.status).toBe("paused")
    expect(clock.elapsed).toBe(7_000)
  })
})
