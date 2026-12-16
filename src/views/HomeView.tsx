import { useState } from "react"
import { customTiming, customToPattern, type CustomPattern } from "../data/custom"
import { patternLink } from "../data/links"
import { goals, patterns, type Goal, type Pattern } from "../data/patterns"
import { sources } from "../data/sources"
import { formatClock } from "../engine/format"
import type { HistoryEntry } from "../storage/store"
import { Choices } from "../ui/Choices"
import { Heading } from "../ui/Heading"
import { Link } from "../ui/Link"
import { PatternShape } from "../ui/PatternShape"
import { SafetyNote } from "../ui/Safety"
import { SourceList } from "../ui/SourceList"

const goalOptions = [
  { value: "all", label: "All" },
  ...goals.map((goal) => ({ value: goal, label: goal[0].toUpperCase() + goal.slice(1) })),
] as const

function PatternCard({ pattern, custom }: { pattern: Pattern; custom?: CustomPattern }) {
  return (
    <li>
      <Link className="card" to={patternLink({ pattern, custom })}>
        <h3>{pattern.name}</h3>
        <span className="timing">{pattern.timing}</span>
        <PatternShape pacing={pattern.pacing} />
        <p>{pattern.summary}</p>
        {pattern.strongWarning && <span className="tag">Read the warning first</span>}
      </Link>
    </li>
  )
}

interface Props {
  customPatterns: CustomPattern[]
  last?: HistoryEntry
  badLink?: boolean
}

export function HomeView({ customPatterns, last, badLink }: Props) {
  const [goal, setGoal] = useState<Goal | "all">("all")
  const shown = patterns.filter((pattern) => goal === "all" || pattern.goals.includes(goal))

  return (
    <main>
      {badLink && (
        <p className="note" role="status">
          That link does not match a pattern. Choose one here.
        </p>
      )}
      <div className="intro">
        <Heading focus={false}>Breathwork</Heading>
        <p>Choose a pattern and a length, then follow the circle. You can also close your eyes and follow the sound.</p>
        {last && (
          <p>
            <Link className="button" to={last.link}>
              Do the last one again: {last.name}, {formatClock(last.seconds)}
            </Link>
          </p>
        )}
      </div>

      <section aria-labelledby="patterns-title">
        <div className="section-title">
          <h2 id="patterns-title">Patterns</h2>
          <span aria-live="polite">
            {shown.length}
            <span className="sr-only"> shown</span>
          </span>
        </div>
        <Choices
          legend="What do you want?"
          hideLegend
          options={goalOptions as readonly { value: Goal | "all"; label: string }[]}
          value={goal}
          onChange={setGoal}
        />
        <ul className="cards">
          {shown.map((pattern) => (
            <PatternCard key={pattern.id} pattern={pattern} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="custom-title">
        <div className="section-title">
          <h2 id="custom-title">Your patterns</h2>
          <span>{customPatterns.length}</span>
        </div>
        {customPatterns.length > 0 && (
          <ul className="cards">
            {customPatterns.map((custom) => (
              <PatternCard key={custom.name + customTiming(custom)} pattern={customToPattern(custom)} custom={custom} />
            ))}
          </ul>
        )}
        <Link className="button" to="?view=new">
          Make a pattern
        </Link>
      </section>

      <SafetyNote />

      <section className="prose" aria-labelledby="about-title">
        <h2 id="about-title">What to expect</h2>
        <p>
          A 2023 review of 12 trials with 785 adults found that breathwork lowered self-reported stress by a small to
          medium amount. The authors ask for caution, because most of the trials had a moderate risk of bias. A few people
          feel more anxious when they focus on their breath. If that happens to you, stop.
        </p>
        <SourceList items={[sources.metaAnalysis, sources.nccih]} />
        <h2>Privacy</h2>
        <p>
          Your settings, patterns and history stay in this browser. There is no account and no tracking. After the first
          visit, the page also works offline.
        </p>
      </section>
    </main>
  )
}
