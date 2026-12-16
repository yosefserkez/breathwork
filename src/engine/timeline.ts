import type { CyclePacing, Pacing, BreathStep, Plan, Timeline, TimelineStep } from "./types"

export const MAX_MINUTES = 60
export const MAX_BREATHS = 500

const ms = (seconds: number) => Math.round(seconds * 1000)
const sum = (steps: BreathStep[]) => steps.reduce((total, step) => total + ms(step.seconds), 0)
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Number of breaths in one cycle. Alternate nostril breathing has two. */
export const breathsPerCycle = (pacing: CyclePacing) =>
  Math.max(1, pacing.steps.filter((step) => step.phase === "in").length)

/** Number of full cycles for a plan. A session always ends after a full cycle. */
export function cycleCount(pacing: CyclePacing, plan: Plan): number {
  if (plan.unit === "minutes") {
    const minutes = clamp(plan.value, 0.5, MAX_MINUTES)
    return Math.max(1, Math.round((minutes * 60_000) / sum(pacing.steps)))
  }
  return Math.max(1, Math.ceil(clamp(plan.value, 1, MAX_BREATHS) / breathsPerCycle(pacing)))
}

/**
 * Turns an exercise and a plan into a flat list of steps with exact start and end times.
 * Everything else in the app reads this list, so it is the only place that knows the rules of an exercise.
 * Steps of zero length are left out.
 */
export function buildTimeline(pacing: Pacing, plan: Plan, readySeconds = 0): Timeline {
  const steps: TimelineStep[] = []
  let time = 0
  let group = 0

  const add = (phase: TimelineStep["phase"], seconds: number, breath: number, round: number, note?: string) => {
    const length = ms(seconds)
    if (length <= 0) return
    steps.push({ phase, note, start: time, end: time + length, group, breath, round })
    time += length
  }

  add("ready", readySeconds, 1, 1)
  const ready = time

  if (pacing.type === "cycle") {
    const cycles = cycleCount(pacing, plan)
    const perCycle = breathsPerCycle(pacing)
    for (let cycle = 0; cycle < cycles; cycle++) {
      group++
      let breath = cycle * perCycle
      for (const step of pacing.steps) {
        if (step.phase === "in") breath++
        add(step.phase, step.seconds, Math.max(1, breath), 1, step.note)
      }
    }
    return { steps, ready, total: time, breaths: cycles * perCycle, rounds: 1 }
  }

  const rounds = clamp(Math.round(plan.unit === "rounds" ? plan.value : pacing.defaultRounds), 1, pacing.maxRounds)
  const holdSeconds = pacing.hold ? (plan.unit === "rounds" ? plan.holdSeconds : pacing.hold.defaultSeconds) : 0
  const breaths = pacing.breathsPerRound
  for (let round = 1; round <= rounds; round++) {
    for (let breath = 1; breath <= breaths; breath++) {
      group++
      for (const step of pacing.breath) add(step.phase, step.seconds, breath, round, step.note)
    }
    group++
    add("hold-empty", holdSeconds, breaths, round)
    group++
    for (const step of pacing.after) {
      // There is nothing to rest for after the last round.
      if (step.phase === "rest" && round === rounds) continue
      add(step.phase, step.seconds, breaths, round, step.note)
    }
  }
  return { steps, ready, total: time, breaths, rounds }
}

/** Index of the step at a point in time. Times past the end give the last step. */
export function stepIndexAt(timeline: Timeline, elapsed: number): number {
  let low = 0
  let high = timeline.steps.length - 1
  while (low < high) {
    const middle = (low + high) >> 1
    if (elapsed < timeline.steps[middle].end) high = middle
    else low = middle + 1
  }
  return low
}
