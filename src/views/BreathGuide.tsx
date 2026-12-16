import { useEffect, useRef } from "react"
import type { SessionClock } from "../engine/clock"
import { lungLevel, stepProgress } from "../engine/lungs"
import { phaseLabel, phaseNote } from "../engine/phases"
import type { Timeline } from "../engine/types"

const RING_RADIUS = 92
const MIN_RADIUS = 40
const MAX_RADIUS = 84
/** The ring shows one cycle. For quicker cycles it shows the whole round, so that it does not spin. */
const MIN_RING_MS = 4_000

/** Start and length of the part of the timeline that the ring shows, with the points where the phase changes. */
function ringSpan(timeline: Timeline, index: number) {
  const { steps } = timeline
  const current = steps[index]
  const within = (inSpan: (i: number) => boolean) => {
    let first = index
    let last = index
    while (first > 0 && inSpan(first - 1)) first--
    while (last < steps.length - 1 && inSpan(last + 1)) last++
    return { start: steps[first].start, end: steps[last].end, inner: steps.slice(first + 1, last + 1).map((s) => s.start) }
  }
  const cycle = within((i) => steps[i].group === current.group)
  if (cycle.end - cycle.start >= MIN_RING_MS) return cycle
  const length = (i: number) => steps[i].end - steps[i].start
  return { ...within((i) => steps[i].round === current.round && length(i) < MIN_RING_MS / 2), inner: [] }
}

interface Props {
  clock: SessionClock
  stepIndex: number
  secondsLeft: number
  paused: boolean
}

/** The circle grows with the inhale and shrinks with the exhale. The ring shows the place in the cycle. */
export function BreathGuide({ clock, stepIndex, secondsLeft, paused }: Props) {
  const lungs = useRef<SVGCircleElement>(null)
  const ring = useRef<SVGCircleElement>(null)
  const { timeline } = clock
  const step = timeline.steps[stepIndex]
  const span = ringSpan(timeline, stepIndex)
  const note = phaseNote(step)
  const quick = step.end - step.start < 1500

  // Draw on every frame straight from the clock. React renders only when a label or number changes.
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)")
    let frame = 0
    const draw = () => {
      const { elapsed, stepIndex: index } = clock
      const level = still.matches ? 1 : lungLevel(timeline, index, elapsed)
      lungs.current?.setAttribute("r", String(MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * level))
      const { start, end } = ringSpan(timeline, index)
      const turn = timeline.steps[index].phase === "ready" ? stepProgress(timeline.steps[index], elapsed) : (elapsed - start) / (end - start)
      ring.current?.setAttribute("stroke-dasharray", `${Math.min(1, Math.max(0, turn))} 2`)
      frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [clock, timeline])

  return (
    <svg className="guide" data-phase={step.phase} viewBox="-100 -100 200 200" aria-hidden="true">
      <circle className="ring-track" r={RING_RADIUS} />
      <g transform="rotate(-90)">
        <circle ref={ring} className="ring" r={RING_RADIUS} pathLength={1} strokeDasharray="0 2" />
      </g>
      {span.inner.map((time) => {
        const angle = ((time - span.start) / (span.end - span.start)) * 360
        return <line key={time} className="ring-gap" y1={-RING_RADIUS - 5} y2={-RING_RADIUS + 5} transform={`rotate(${angle})`} />
      })}
      <circle ref={lungs} className="lungs" r={MIN_RADIUS} />
      <text className="guide-label" y={quick && !note ? 4 : -4}>
        {paused ? "Paused" : phaseLabel[step.phase]}
      </text>
      {note && !paused && (
        <text className="guide-note" y={9}>
          {note}
        </text>
      )}
      {!quick && (
        <text className="guide-count" y={note && !paused ? 29 : 18}>
          {secondsLeft}
        </text>
      )}
    </svg>
  )
}
