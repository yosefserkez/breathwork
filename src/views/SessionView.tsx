import { useEffect, useRef } from "react"
import type { CuePlayer } from "../audio/player"
import type { Pattern } from "../data/patterns"
import type { SessionClock } from "../engine/clock"
import { formatClock } from "../engine/format"
import { phaseLabel, phaseNote } from "../engine/phases"
import { useSession } from "../session/useSession"
import type { Settings } from "../storage/store"
import { SoundOffIcon, SoundOnIcon } from "../ui/icons"
import { BreathGuide } from "./BreathGuide"

/** Steps of this length or more get a button to end them early. */
const LONG_STEP_MS = 10_000

interface Props {
  pattern: Pattern
  clock: SessionClock
  player: CuePlayer
  settings: Settings
  muted: boolean
  onMuted: (muted: boolean) => void
  onEnd: () => void
}

export function SessionView({ pattern, clock, player, settings, muted, onMuted, onEnd }: Props) {
  const { snapshot, pause, resume, skipStep, announcement } = useSession(clock, player, settings, onEnd)
  const { timeline } = clock
  const { status, stepIndex, stepLeft, left, slept, soundBlocked } = snapshot
  const step = timeline.steps[stepIndex]
  const next = timeline.steps[stepIndex + 1]
  const paused = status === "paused"
  const toggle = paused ? resume : pause
  const pauseButton = useRef<HTMLButtonElement>(null)

  useEffect(() => pauseButton.current?.focus({ preventScroll: true }), [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      const onControl = (event.target as HTMLElement).closest?.("button, a, input")
      if (event.key === " " && !onControl) {
        event.preventDefault()
        toggle()
      } else if (event.key === "Escape" && !paused) pause()
      else if (event.key.toLowerCase() === "m") onMuted(!muted)
    }
    addEventListener("keydown", onKeyDown)
    return () => removeEventListener("keydown", onKeyDown)
  }, [toggle, pause, paused, muted, onMuted])

  const length = step.end - step.start
  const skipLabel =
    length < LONG_STEP_MS || step.phase === "ready"
      ? undefined
      : step.phase === "hold-empty"
        ? "Breathe in now"
        : step.phase === "hold-full"
          ? "Breathe out now"
          : step.phase === "rest"
            ? "Skip the rest"
            : undefined
  const count = `Breath ${step.breath} of ${timeline.breaths}`

  return (
    <main className="session">
      <h1 className="sr-only">{pattern.name}</h1>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <BreathGuide clock={clock} stepIndex={stepIndex} secondsLeft={stepLeft} paused={paused} />
      <div className="session-side">
        <p className="next">
          {slept
            ? "Paused, because the device slept or the browser stopped the timer."
            : next && length >= 1500
              ? `Next: ${[phaseLabel[next.phase], phaseNote(next)].filter(Boolean).join(", ")}`
              : next
                ? "Follow the circle"
                : "Last step"}
        </p>
        <progress value={timeline.total - left * 1000} max={timeline.total} aria-label="Session" />
        <p className="session-count">
          <span>{timeline.rounds > 1 ? `Round ${step.round} of ${timeline.rounds}, ${count.toLowerCase()}` : count}</span>
          <span>{formatClock(left)} left</span>
        </p>
        <div className="row">
          <button ref={pauseButton} className="button primary" onClick={toggle}>
            {paused ? "Resume" : "Pause"}
          </button>
          <button className="button" onClick={onEnd}>
            End
          </button>
          <button
            className="button square"
            aria-label={muted ? "Turn the sound on" : "Turn the sound off"}
            onClick={() => onMuted(!muted)}
          >
            {muted ? <SoundOffIcon /> : <SoundOnIcon />}
          </button>
          {skipLabel && !paused && (
            <button className="button" onClick={skipStep}>
              {skipLabel}
            </button>
          )}
        </div>
        {soundBlocked && !muted && !paused && (
          <p className="help">
            The browser has blocked the sound.{" "}
            <button className="text-button" onClick={() => player.unlock()}>
              Turn it on
            </button>
          </p>
        )}
        <p className="help keys">Space: pause. M: sound.</p>
      </div>
    </main>
  )
}
