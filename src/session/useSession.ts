import { useCallback, useEffect, useRef, useState } from "react"
import type { CuePlayer } from "../audio/player"
import type { ClockStatus, SessionClock } from "../engine/clock"
import { formatDuration } from "../engine/format"
import { phaseLabel, phaseNote } from "../engine/phases"
import type { TimelineStep } from "../engine/types"
import type { Settings } from "../storage/store"
import { startTicker } from "./ticker"
import { keepScreenOn } from "./wakeLock"

interface Snapshot {
  status: ClockStatus
  stepIndex: number
  /** Whole seconds left in the step and in the session. */
  stepLeft: number
  left: number
  slept: boolean
  soundBlocked: boolean
}

const VIBRATION: Partial<Record<TimelineStep["phase"], number[]>> = {
  in: [200],
  sip: [80],
  out: [80, 80, 80],
  "hold-full": [40],
  "hold-empty": [40],
  rest: [400],
}

const read = (clock: SessionClock, player: CuePlayer, slept: boolean): Snapshot => {
  const { elapsed, stepIndex, timeline } = clock
  return {
    status: clock.status,
    stepIndex,
    stepLeft: Math.ceil((timeline.steps[stepIndex].end - elapsed) / 1000),
    left: Math.ceil((timeline.total - elapsed) / 1000),
    slept,
    soundBlocked: player.blocked,
  }
}

const same = (a: Snapshot, b: Snapshot) => (Object.keys(a) as (keyof Snapshot)[]).every((key) => a[key] === b[key])

/** Follows a started clock and keeps the sound, vibration, wake lock and screen reader text in step with it. */
export function useSession(clock: SessionClock, player: CuePlayer, settings: Settings, onFinish: () => void) {
  const [snapshot, setSnapshot] = useState(() => read(clock, player, false))
  const { sound, cueVolume, noiseVolume } = settings
  const latest = useRef({ settings, onFinish })
  const announcedStep = useRef(-1)

  useEffect(() => {
    latest.current = { settings, onFinish }
  })

  const refresh = useCallback(
    (slept = false) => {
      const next = read(clock, player, slept)
      setSnapshot((previous) => (same(previous, next) ? previous : next))
    },
    [clock, player],
  )

  const tick = useCallback(() => {
    if (clock.status !== "running") return
    const slept = clock.tick() === "slept"
    if (slept) player.stop()
    if ((clock.status as ClockStatus) === "finished") {
      player.finish()
      latest.current.onFinish()
      return
    }
    if (clock.status === "running") {
      const index = clock.stepIndex
      if (index !== announcedStep.current) {
        announcedStep.current = index
        const step = clock.timeline.steps[index]
        player.speak(step)
        if (latest.current.settings.vibrate) navigator.vibrate?.(VIBRATION[step.phase] ?? 0)
      }
      player.schedule(clock.timeline, index, clock.elapsed)
    }
    refresh(slept)
  }, [clock, player, refresh])

  useEffect(() => {
    player.configure({ sound, cueVolume, noiseVolume })
  }, [player, sound, cueVolume, noiseVolume])

  const running = snapshot.status === "running"
  useEffect(() => {
    if (!running) return
    const stopTicker = startTicker(tick)
    const allowSleep = keepScreenOn()
    return () => {
      stopTicker()
      allowSleep()
    }
  }, [running, tick])

  useEffect(() => {
    return () => {
      if (clock.status !== "finished") player.stop()
    }
  }, [clock, player])

  const pause = useCallback(() => {
    clock.pause()
    player.stop()
    refresh()
  }, [clock, player, refresh])

  const resume = useCallback(() => {
    player.unlock()
    clock.start()
    tick()
    refresh()
  }, [clock, player, refresh, tick])

  const skipStep = useCallback(() => {
    player.cancel()
    clock.skipStep()
    tick()
    refresh()
  }, [clock, player, refresh, tick])

  return { snapshot, pause, resume, skipStep, announcement: announcementFor(clock, snapshot) }
}

/**
 * Text for a live region. It names each step in the first cycle, then only each minute,
 * so a screen reader does not talk over the whole session.
 */
function announcementFor(clock: SessionClock, { status, stepIndex, left, slept }: Snapshot): string {
  const { steps, ready } = clock.timeline
  if (slept) return "Paused. The device was asleep or the browser stopped the timer."
  if (status === "paused") return `Paused. ${formatDuration(left)} left.`
  const step = steps[stepIndex]
  const seconds = (step.end - step.start) / 1000
  const firstGroup = ready > 0 ? steps[1]?.group : steps[0].group
  if (step.phase === "ready" || (step.group <= firstGroup && seconds >= 2) || seconds >= 10) {
    const note = phaseNote(step)
    return `${phaseLabel[step.phase]}${note ? `, ${note}` : ""}, ${formatDuration(seconds)}.`
  }
  const minutes = Math.ceil(left / 60)
  return left > 60 ? `About ${formatDuration(minutes * 60)} left.` : "Last minute."
}
