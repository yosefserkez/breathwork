import type { TimelineStep } from "./types"

export const phaseLabel: Record<TimelineStep["phase"], string> = {
  ready: "Get ready",
  in: "Breathe in",
  sip: "Sip more in",
  "hold-full": "Hold",
  out: "Breathe out",
  "hold-empty": "Hold",
  rest: "Rest",
}

/** The small line under the label. */
export const phaseNote = (step: TimelineStep) =>
  step.note ?? (step.phase === "hold-empty" ? "Lungs empty" : undefined)
