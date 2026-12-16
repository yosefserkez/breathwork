import type { PatternStep, Timeline, TimelineStep } from "./types"

/** How full the lungs are after a first inhale when a second sip follows. */
const BEFORE_SIP = 0.8
const REST_LEVEL = 0.3

/** Lung level at the start and the end of a step: 0 is empty and 1 is full. */
export function lungRange(phase: TimelineStep["phase"], next?: PatternStep["phase"] | "ready"): [number, number] {
  switch (phase) {
    case "in":
      return [0, next === "sip" ? BEFORE_SIP : 1]
    case "sip":
      return [BEFORE_SIP, 1]
    case "hold-full":
      return [1, 1]
    case "out":
      return [1, 0]
    case "hold-empty":
      return [0, 0]
    case "rest":
      return [REST_LEVEL, REST_LEVEL]
    case "ready":
      return next === "out" ? [1, 1] : [0, 0]
  }
}

/** Progress through a step, from 0 to 1. */
export const stepProgress = (step: TimelineStep, elapsed: number) =>
  Math.min(1, Math.max(0, (elapsed - step.start) / (step.end - step.start)))

/** Lung level at a point in time. It changes slowly at the start and the end of each breath. */
export function lungLevel(timeline: Timeline, index: number, elapsed: number): number {
  const step = timeline.steps[index]
  const [from, to] = lungRange(step.phase, timeline.steps[index + 1]?.phase)
  const eased = (1 - Math.cos(Math.PI * stepProgress(step, elapsed))) / 2
  return from + (to - from) * eased
}
