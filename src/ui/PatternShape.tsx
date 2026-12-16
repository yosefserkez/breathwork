import { lungRange } from "../engine/lungs"
import type { Pacing, PatternStep } from "../engine/types"

const WIDTH = 200
const HEIGHT = 40
const SAMPLE_BREATHS = 6

/** One cycle for a steady pattern, or a shortened round for a fast one. */
const sample = (pacing: Pacing): PatternStep[] =>
  pacing.type === "cycle"
    ? pacing.steps
    : [
        ...Array.from({ length: SAMPLE_BREATHS }, () => pacing.breath).flat(),
        ...(pacing.hold ? [{ phase: "hold-empty" as const, seconds: 12 }] : []),
        ...pacing.after.filter((step) => step.phase !== "rest" || !pacing.hold),
      ]

/** A line that shows how full the lungs are over time. */
export function PatternShape({ pacing }: { pacing: Pacing }) {
  const steps = sample(pacing).filter((step) => step.seconds > 0)
  const total = steps.reduce((sum, step) => sum + step.seconds, 0)
  const y = (level: number) => HEIGHT - 3 - level * (HEIGHT - 6)
  let x = 0
  let path = ""
  steps.forEach((step, i) => {
    const [from, to] = lungRange(step.phase, steps[i + 1]?.phase)
    const next = x + (step.seconds / total) * WIDTH
    const middle = (x + next) / 2
    path += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y(from).toFixed(1)}`
    path += `C${middle.toFixed(1)} ${y(from).toFixed(1)} ${middle.toFixed(1)} ${y(to).toFixed(1)} ${next.toFixed(1)} ${y(to).toFixed(1)}`
    x = next
  })
  return (
    <svg className="shape" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}
