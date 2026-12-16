import { useCallback, useEffect, useRef, useState } from "react"
import { CuePlayer } from "./audio/player"
import { customToPattern, sameCustom, type CustomPattern } from "./data/custom"
import { parseRoute, patternLink } from "./data/links"
import type { Pattern } from "./data/patterns"
import { validPlan } from "./data/plans"
import { SessionClock } from "./engine/clock"
import { buildTimeline } from "./engine/timeline"
import type { Plan } from "./engine/types"
import {
  addToHistory,
  loadCustomPatterns,
  loadHistory,
  loadSettings,
  saveCustomPatterns,
  saveSettings,
  type Settings,
} from "./storage/store"
import { Header } from "./ui/Header"
import { navigate } from "./ui/navigation"
import { CustomView } from "./views/CustomView"
import { FinishView } from "./views/FinishView"
import { HistoryView } from "./views/HistoryView"
import { HomeView } from "./views/HomeView"
import { PatternView } from "./views/PatternView"
import { SessionView } from "./views/SessionView"

const MIN_HISTORY_SECONDS = 30

interface Session {
  pattern: Pattern
  link: string
  clock: SessionClock
}
interface Result {
  pattern: Pattern
  seconds: number
  finished: boolean
  saved: boolean
}

/** Adds the session to the history when it is long enough. */
function record({ pattern, link, clock }: Session): Result {
  const seconds = Math.round(clock.practised / 1000)
  const finished = clock.status === "finished"
  const saved =
    seconds >= MIN_HISTORY_SECONDS && addToHistory({ at: Date.now(), name: pattern.name, link, seconds, finished })
  return { pattern, seconds, finished, saved }
}

export function App() {
  const [player] = useState(() => new CuePlayer())
  const [search, setSearch] = useState(location.search)
  const [settings, setSettings] = useState(loadSettings)
  const [customPatterns, setCustomPatterns] = useState(loadCustomPatterns)
  const [session, setSession] = useState<Session | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [muted, setMuted] = useState(false)
  const activeSession = useRef<Session | null>(null)

  useEffect(() => {
    // A link inside the app and the Back button both arrive here. Both close an open session.
    const onNavigate = () => {
      if (activeSession.current) {
        activeSession.current.clock.pause()
        record(activeSession.current)
        activeSession.current = null
      }
      setSession(null)
      setResult(null)
      setSearch(location.search)
    }
    addEventListener("popstate", onNavigate)
    return () => removeEventListener("popstate", onNavigate)
  }, [])

  const changeSettings = (change: Partial<Settings>) => {
    const next = { ...settings, ...change }
    setSettings(next)
    saveSettings(next)
  }

  const changeCustomPatterns = (list: CustomPattern[]) => {
    setCustomPatterns(list)
    saveCustomPatterns(list)
  }

  const route = parseRoute(search)
  const plan = route.view === "pattern" ? (route.plan ?? validPlan(route.pattern, settings.plans[route.pattern.id])) : undefined

  useEffect(() => {
    document.title = route.view === "pattern" ? `${route.pattern.name} | Breathwork` : "Breathwork | Yosef Serkez"
  })

  const start = (target: Parameters<typeof patternLink>[0], chosen: Plan) => {
    player.unlock()
    setMuted(settings.sound === "off")
    const timeline = buildTimeline(target.pattern.pacing, chosen, settings.readySeconds)
    const next = {
      pattern: target.pattern,
      link: patternLink(target, chosen),
      clock: new SessionClock(timeline, () => performance.now()),
    }
    // A new entry, so that Back goes to the pattern and not out of it.
    if (!result) history.pushState(null, "", next.link)
    next.clock.start()
    activeSession.current = next
    setResult(null)
    setSession(next)
    scrollTo(0, 0)
  }

  const end = useCallback(() => {
    const current = activeSession.current
    if (!current) return
    activeSession.current = null
    current.clock.pause()
    setResult(record(current))
    setSession(null)
  }, [])

  const toggleMuted = useCallback((next: boolean) => setMuted(next), [])

  const view = () => {
    if (session) {
      // Sound that is off in the settings can still be turned on for one session.
      const sound = muted ? "off" : settings.sound === "off" ? "tones" : settings.sound
      return (
        <SessionView
          pattern={session.pattern}
          clock={session.clock}
          player={player}
          settings={{ ...settings, sound }}
          muted={muted}
          onMuted={toggleMuted}
          onEnd={end}
        />
      )
    }
    if (route.view === "history") return <HistoryView />
    if (route.view === "new") {
      return (
        <CustomView
          onSave={(custom) => {
            if (!customPatterns.some((other) => sameCustom(other, custom))) changeCustomPatterns([...customPatterns, custom])
            navigate(patternLink({ pattern: customToPattern(custom), custom }))
          }}
        />
      )
    }
    if (route.view === "home" || !plan) {
      return (
        <HomeView
          customPatterns={customPatterns}
          last={loadHistory()[0]}
          badLink={route.view === "home" && route.badLink}
        />
      )
    }
    if (result) return <FinishView {...result} onAgain={() => start(route, plan)} />

    const { custom, pattern } = route
    return (
      <PatternView
        key={patternLink(route)}
        pattern={pattern}
        plan={plan}
        settings={settings}
        onSettings={changeSettings}
        onPlan={(next) => {
          changeSettings({ plans: { ...settings.plans, [pattern.id]: next } })
          history.replaceState(null, "", patternLink(route, next))
          setSearch(location.search)
        }}
        onStart={() => start(route, plan)}
        saved={custom && customPatterns.some((other) => sameCustom(other, custom))}
        onSave={custom && (() => changeCustomPatterns([...customPatterns, custom]))}
        onDelete={
          custom &&
          (() => {
            changeCustomPatterns(customPatterns.filter((other) => !sameCustom(other, custom)))
            navigate("")
          })
        }
      />
    )
  }

  return (
    <div className="app">
      <Header />
      {view()}
    </div>
  )
}
