import { useEffect, useRef } from "react"
import type { CuePlayer } from "../audio/player"
import type { Exercise } from "../data/exercises"
import type { SessionClock } from "../engine/clock"
import { formatClock } from "../engine/format"
import { phaseLabel, phaseNote } from "../engine/phases"
import type { TimelineStep } from "../engine/types"
import { useSession } from "../session/useSession"
import type { Settings } from "../storage/store"
import { SoundOffIcon, SoundOnIcon } from "../ui/icons"
import { BreathGuide } from "./BreathGuide"

/** Steps of this length or more get a button to end them early. */
const LONG_STEP_MS = 10_000
const skipLabels: Partial<Record<TimelineStep["phase"], string>> = {
  "hold-empty": "Breathe in now",
  "hold-full": "Breathe out now",
  rest: "Skip the rest",
}

interface Props {
  exercise: Exercise
  clock: SessionClock
  player: CuePlayer
  settings: Settings
  muted: boolean
  onMuted: (muted: boolean) => void
  /** Ends the session and shows what was done. */
  onEnd: () => void
  /** True while the person decides if they want to leave. */
  leaving: boolean
  /** Asks to go to the list of exercises. Near the start of a session it goes there at once. */
  onLeave: () => void
  onStay: () => void
  onLeaveNow: () => void
}

export function SessionView(props: Props) {
  const { exercise, clock, player, settings, muted, onMuted, onEnd, leaving, onLeave, onStay, onLeaveNow } = props
  const { snapshot, pause, resume, skipStep, announcement } = useSession(clock, player, settings, onEnd)
  const { timeline } = clock
  const { status, stepIndex, stepLeft, left, slept, soundBlocked } = snapshot
  const step = timeline.steps[stepIndex]
  const next = timeline.steps[stepIndex + 1]
  const paused = status === "paused"
  const toggle = paused ? resume : pause
  const pauseButton = useRef<HTMLButtonElement>(null)
  const stayButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (leaving) pause()
    const button = leaving ? stayButton : pauseButton
    button.current?.focus({ preventScroll: true })
  }, [leaving, pause])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      const onControl = event.target instanceof Element && event.target.closest("button, a, input")
      if (event.key === "Escape") {
        if (leaving) onStay()
        else onLeave()
      } else if (event.key === " " && !onControl && !leaving) {
        event.preventDefault()
        toggle()
      } else if (event.key.toLowerCase() === "m") onMuted(!muted)
    }
    addEventListener("keydown", onKeyDown)
    return () => removeEventListener("keydown", onKeyDown)
  }, [toggle, muted, onMuted, leaving, onLeave, onStay])

  const length = step.end - step.start
  const skipLabel = length >= LONG_STEP_MS && !paused ? skipLabels[step.phase] : undefined
  const count = `Breath ${step.breath} of ${timeline.breaths}`
  const nextText = () => {
    if (slept) return "Paused, because the device slept or the browser stopped the timer."
    if (!next) return "Last step"
    if (length < 1500) return "Follow the circle"
    return `Next: ${[phaseLabel[next.phase], phaseNote(next)].filter(Boolean).join(", ")}`
  }

  return (
    <>
      <header className="header session-bar">
        <button className="back" onClick={onLeave}>
          <span aria-hidden="true">← </span>All exercises
        </button>
        <h1>{exercise.name}</h1>
      </header>
      <main className="session">
        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
        <BreathGuide clock={clock} stepIndex={stepIndex} secondsLeft={stepLeft} paused={paused} />
        {leaving ? (
          <div className="session-side leaving" role="group" aria-labelledby="leave-title">
            <p id="leave-title">The session is paused, with {formatClock(left)} left. Do you want to leave it?</p>
            <button
              ref={stayButton}
              className="button primary"
              onClick={() => {
                onStay()
                resume()
              }}
            >
              Keep going
            </button>
            <button className="button" onClick={onLeaveNow}>
              End and go to all exercises
            </button>
          </div>
        ) : (
          <div className="session-side">
            <div className="next">
              {skipLabel ? (
                <button className="button" onClick={skipStep}>
                  {skipLabel}
                </button>
              ) : (
                <p>{nextText()}</p>
              )}
            </div>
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
                End session
              </button>
              <button
                className="button square"
                aria-label={muted ? "Turn the sound on" : "Turn the sound off"}
                onClick={() => onMuted(!muted)}
              >
                {muted ? <SoundOffIcon /> : <SoundOnIcon />}
              </button>
            </div>
            {soundBlocked && !muted && !paused && (
              <p className="help">
                The browser has blocked the sound.{" "}
                <button className="text-button" onClick={() => player.unlock()}>
                  Turn it on
                </button>
              </p>
            )}
            <p className="help keys">Space: pause. M: sound. Esc: all exercises.</p>
          </div>
        )}
      </main>
    </>
  )
}
