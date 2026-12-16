/** One thing to do with the breath. `sip` is a short second inhale on top of the first. */
export type Phase = "in" | "sip" | "hold-full" | "out" | "hold-empty" | "rest"

export interface PatternStep {
  phase: Phase
  seconds: number
  /** Extra instruction for this step, such as "left nostril". */
  note?: string
}

/** A short sequence that repeats for the whole session, such as 4 in, 4 hold, 4 out, 4 hold. */
export interface CyclePacing {
  type: "cycle"
  steps: PatternStep[]
}

/** Blocks of quick breaths. Each block ends with a hold, a rest, or both. */
export interface RoundsPacing {
  type: "rounds"
  breathsPerRound: number
  breath: PatternStep[]
  /** Hold after the last exhale of the round. The person chooses the length. */
  hold?: { defaultSeconds: number; options: number[] }
  /** Steps after the hold, before the next round. */
  after: PatternStep[]
  defaultRounds: number
  maxRounds: number
}

export type Pacing = CyclePacing | RoundsPacing

/** How long to practise. Cycle pacing uses minutes or breaths. Rounds pacing uses rounds. */
export type Plan =
  | { unit: "minutes"; value: number }
  | { unit: "breaths"; value: number }
  | { unit: "rounds"; value: number; holdSeconds: number }

export interface TimelineStep {
  phase: Phase | "ready"
  note?: string
  /** Milliseconds from the start of the timeline. */
  start: number
  end: number
  /** Steps with the same group are drawn as one turn of the ring. */
  group: number
  /** Number of the current breath, from 1. In rounds pacing it restarts in each round. */
  breath: number
  /** Number of the current round, from 1. Always 1 in cycle pacing. */
  round: number
}

export interface Timeline {
  steps: TimelineStep[]
  /** Length of the get-ready countdown in milliseconds. */
  ready: number
  /** Full length in milliseconds, with the countdown. */
  total: number
  /** Breaths in the session, or in each round for rounds pacing. */
  breaths: number
  rounds: number
}
