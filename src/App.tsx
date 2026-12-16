import { useCallback, useEffect, useRef, useState } from "react"
import { CuePlayer } from "./audio/player"
import { customToExercise, sameCustom, type CustomExercise } from "./data/custom"
import { findExercise, type Exercise } from "./data/exercises"
import { exerciseLink, parseRoute, type ExerciseRoute, type Route } from "./data/links"
import { validPlan } from "./data/plans"
import { SessionClock } from "./engine/clock"
import { buildTimeline } from "./engine/timeline"
import type { Plan } from "./engine/types"
import {
  addToHistory,
  loadCustomExercises,
  loadHistory,
  loadSettings,
  saveCustomExercises,
  saveSettings,
  type Settings,
} from "./storage/store"
import { Header } from "./ui/Header"
import { navigate } from "./ui/navigation"
import { AboutView } from "./views/AboutView"
import { CustomView } from "./views/CustomView"
import { ExerciseView } from "./views/ExerciseView"
import { FinishView } from "./views/FinishView"
import { HistoryView } from "./views/HistoryView"
import { HomeView } from "./views/HomeView"
import { SessionView } from "./views/SessionView"
import { SettingsView } from "./views/SettingsView"

const MIN_HISTORY_SECONDS = 30
/** Before this much practice, people can leave a session without a question. */
const FREE_EXIT_MS = 5_000
const FIRST_EXERCISE: ExerciseRoute = { view: "exercise", exercise: findExercise("belly")! }

interface Session {
  exercise: Exercise
  link: string
  clock: SessionClock
}
interface Result {
  exercise: Exercise
  plan: Plan
  custom?: CustomExercise
  seconds: number
  finished: boolean
  saved: boolean
}

/** Adds the session to the history when it is long enough. */
function record({ exercise, link, clock }: Session) {
  const seconds = Math.round(clock.practised / 1000)
  const finished = clock.status === "finished"
  const saved =
    seconds >= MIN_HISTORY_SECONDS && addToHistory({ at: Date.now(), name: exercise.name, link, seconds, finished })
  return { seconds, finished, saved }
}

function titleFor(route: Route, session: Session | null, result: Result | null): string {
  if (session) return `${session.exercise.name}, in progress | Breathwork`
  if (result) return `${result.finished ? "Session done" : "Session ended"} | Breathwork`
  switch (route.view) {
    case "home":
      return "Breathwork: guided breathing exercises"
    case "exercise":
      return `${route.exercise.name} | Breathwork`
    case "new":
      return "Make an exercise | Breathwork"
    case "history":
      return "History | Breathwork"
    case "settings":
      return "Settings | Breathwork"
    case "about":
      return "About | Breathwork"
  }
}

export function App() {
  const [player] = useState(() => new CuePlayer())
  const [search, setSearch] = useState(location.search)
  const [settings, setSettings] = useState(loadSettings)
  const [customExercises, setCustomExercises] = useState(loadCustomExercises)
  const [session, setSession] = useState<(Session & { plan: Plan; custom?: CustomExercise }) | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [muted, setMuted] = useState(false)
  const activeSession = useRef<Session | null>(null)
  const askedToLeave = useRef(false)

  /** Ends the session and puts the list of exercises in the current place of the browser history. */
  const leaveNow = useCallback(() => {
    if (activeSession.current) {
      activeSession.current.clock.pause()
      record(activeSession.current)
    }
    activeSession.current = null
    askedToLeave.current = false
    history.replaceState(null, "", location.pathname)
    setLeaving(false)
    setSession(null)
    setResult(null)
    setSearch("")
  }, [])

  const leave = useCallback(() => {
    if (!activeSession.current || activeSession.current.clock.practised < FREE_EXIT_MS) return leaveNow()
    askedToLeave.current = true
    setLeaving(true)
  }, [leaveNow])

  const stay = useCallback(() => {
    askedToLeave.current = false
    setLeaving(false)
  }, [])

  useEffect(() => {
    const onNavigate = () => {
      const current = activeSession.current
      if (current) {
        // The Back button asks the same question as "All exercises". A second press leaves.
        if (askedToLeave.current || current.clock.practised < FREE_EXIT_MS) return leaveNow()
        history.pushState(null, "", current.link)
        return leave()
      }
      setResult(null)
      setSearch(location.search)
    }
    const onUnload = (event: BeforeUnloadEvent) => {
      if (activeSession.current && activeSession.current.clock.practised >= FREE_EXIT_MS) event.preventDefault()
    }
    addEventListener("popstate", onNavigate)
    addEventListener("beforeunload", onUnload)
    return () => {
      removeEventListener("popstate", onNavigate)
      removeEventListener("beforeunload", onUnload)
    }
  }, [leave, leaveNow])

  const changeSettings = (change: Partial<Settings>) => {
    const next = { ...settings, ...change }
    setSettings(next)
    saveSettings(next)
  }

  const changeCustomExercises = (list: CustomExercise[]) => {
    setCustomExercises(list)
    saveCustomExercises(list)
  }

  const route = parseRoute(search)
  const planFor = ({ plan, exercise }: ExerciseRoute) => plan ?? validPlan(exercise, settings.plans[exercise.id])

  const title = titleFor(route, session, result)
  useEffect(() => {
    document.title = title
  }, [title])

  const start = ({ exercise, custom }: Pick<ExerciseRoute, "exercise" | "custom">, plan: Plan) => {
    player.cancel()
    player.unlock()
    setMuted(settings.sound === "off")
    const next = {
      exercise,
      custom,
      plan,
      link: exerciseLink({ exercise, custom }, plan),
      clock: new SessionClock(buildTimeline(exercise.pacing, plan, settings.readySeconds), () => performance.now()),
    }
    // A new entry, so that Back does not leave the site. "Do it again" uses the same entry.
    if (result) history.replaceState(null, "", next.link)
    else history.pushState(null, "", next.link)
    next.clock.start()
    activeSession.current = next
    setSearch(location.search)
    setResult(null)
    setSession(next)
    scrollTo(0, 0)
  }

  const end = useCallback(() => {
    if (!session) return
    session.clock.pause()
    activeSession.current = null
    askedToLeave.current = false
    setLeaving(false)
    setResult({ exercise: session.exercise, custom: session.custom, plan: session.plan, ...record(session) })
    setSession(null)
  }, [session])

  if (session) {
    // Sound that is off in the settings can still be turned on for one session.
    const sound = muted ? "off" : settings.sound === "off" ? "breath" : settings.sound
    return (
      <div className="app">
        <SessionView
          exercise={session.exercise}
          clock={session.clock}
          player={player}
          settings={{ ...settings, sound }}
          muted={muted}
          onMuted={setMuted}
          onEnd={end}
          leaving={leaving}
          onLeave={leave}
          onStay={stay}
          onLeaveNow={leaveNow}
        />
      </div>
    )
  }

  const view = () => {
    if (result) return <FinishView {...result} onAgain={() => start(result, result.plan)} />

    switch (route.view) {
      case "history":
        return <HistoryView />
      case "about":
        return <AboutView />
      case "settings":
        return (
          <SettingsView
            settings={settings}
            onChange={changeSettings}
            onPreview={() => player.preview(settings)}
            back={route.back}
          />
        )
      case "new":
        return (
          <CustomView
            onSave={(custom) => {
              if (!customExercises.some((other) => sameCustom(other, custom))) {
                changeCustomExercises([...customExercises, custom])
              }
              navigate(exerciseLink({ exercise: customToExercise(custom), custom }))
            }}
          />
        )
      case "home": {
        const last = parseRoute(loadHistory()[0]?.link ?? "")
        const again = last.view === "exercise"
        const quick = again ? last : FIRST_EXERCISE
        const plan = planFor(quick)
        return (
          <HomeView
            customExercises={customExercises}
            goal={route.goal}
            onGoal={(goal) => {
              history.replaceState(null, "", goal ? `?goal=${goal}` : location.pathname)
              setSearch(location.search)
            }}
            badLink={route.badLink}
            quick={{ route: quick, plan, again }}
            onStart={() => start(quick, plan)}
          />
        )
      }
      case "exercise": {
        const { custom, exercise } = route
        const plan = planFor(route)
        return (
          <ExerciseView
            key={exerciseLink(route)}
            exercise={exercise}
            plan={plan}
            settings={settings}
            link={exerciseLink(route, plan)}
            onPlan={(next) => {
              changeSettings({ plans: { ...settings.plans, [exercise.id]: next } })
              history.replaceState(null, "", exerciseLink(route, next))
              setSearch(location.search)
            }}
            onStart={() => start(route, plan)}
            saved={custom && customExercises.some((other) => sameCustom(other, custom))}
            onSave={custom && (() => changeCustomExercises([...customExercises, custom]))}
            onDelete={
              custom &&
              (() => {
                changeCustomExercises(customExercises.filter((other) => !sameCustom(other, custom)))
                navigate("")
              })
            }
          />
        )
      }
    }
  }

  return (
    <div className="app">
      <Header view={route.view} />
      {view()}
    </div>
  )
}
