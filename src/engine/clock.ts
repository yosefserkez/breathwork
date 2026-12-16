import { stepIndexAt } from "./timeline"
import type { Timeline } from "./types"

export type ClockStatus = "idle" | "running" | "paused" | "finished"

/** A gap this long between ticks means that the browser or the computer was asleep. */
export const SLEEP_GAP_MS = 10_000

/**
 * Tracks the position in a timeline.
 *
 * The position is always "now minus the start time", never a sum of ticks. Late or missed ticks
 * change how often the screen updates, but they do not change the length of the session.
 */
export class SessionClock {
  status: ClockStatus = "idle"
  readonly timeline: Timeline
  private readonly now: () => number
  private origin = 0
  private position = 0
  private skipped = 0
  private lastTick = 0

  constructor(timeline: Timeline, now: () => number) {
    this.timeline = timeline
    this.now = now
  }

  /** Milliseconds from the start of the timeline. It stops during a pause. */
  get elapsed(): number {
    if (this.status !== "running") return this.position
    return Math.min(this.timeline.total, Math.max(0, this.now() - this.origin))
  }

  get stepIndex(): number {
    return stepIndexAt(this.timeline, this.elapsed)
  }

  /** Milliseconds of practice. This leaves out the countdown, pauses and skipped time. */
  get practised(): number {
    return Math.max(0, this.elapsed - this.timeline.ready - this.skipped)
  }

  /** Starts or resumes the session at the current position. */
  start() {
    if (this.status === "running" || this.status === "finished") return
    this.lastTick = this.now()
    this.origin = this.lastTick - this.position
    this.status = "running"
  }

  pause() {
    if (this.status !== "running") return
    this.position = this.elapsed
    this.status = "paused"
  }

  /** Jumps to the end of the current step, for example to breathe in before a long hold ends. */
  skipStep() {
    if (this.status !== "running" && this.status !== "paused") return
    const step = this.timeline.steps[this.stepIndex]
    const left = step.end - this.elapsed
    if (step.phase !== "ready") this.skipped += left
    this.position = step.end
    this.origin = this.now() - this.position
  }

  /**
   * Call this often while the session runs. It finishes the session at the end of the timeline.
   * After a long gap it pauses at the last known position and returns "slept".
   */
  tick(): "slept" | undefined {
    if (this.status !== "running") return
    const now = this.now()
    if (now - this.lastTick > SLEEP_GAP_MS) {
      this.position = Math.max(0, this.lastTick - this.origin)
      this.status = "paused"
      return "slept"
    }
    this.lastTick = now
    if (now - this.origin >= this.timeline.total) {
      this.position = this.timeline.total
      this.status = "finished"
    }
  }
}
