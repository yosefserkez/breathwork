import { useState } from "react"
import { sourcesFor, type Pattern } from "../data/patterns"
import type { Plan } from "../engine/types"
import type { Settings } from "../storage/store"
import { Heading } from "../ui/Heading"
import { Link } from "../ui/Link"
import { PatternShape } from "../ui/PatternShape"
import { SafetyNote } from "../ui/Safety"
import { SourceList } from "../ui/SourceList"
import { CuesPanel } from "./CuesPanel"
import { PlanPicker } from "./PlanPicker"

function CopyLinkButton() {
  const [message, setMessage] = useState("")
  return (
    <>
      <button
        className="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(location.href)
            setMessage("Link copied. It opens this pattern with this length.")
          } catch {
            setMessage("The browser did not allow the copy. Copy the address of this page instead.")
          }
        }}
      >
        Copy link
      </button>
      <span className="help" role="status">
        {message}
      </span>
    </>
  )
}

interface Props {
  pattern: Pattern
  plan: Plan
  settings: Settings
  onPlan: (plan: Plan) => void
  onSettings: (change: Partial<Settings>) => void
  onStart: () => void
  /** Only for a custom pattern. */
  saved?: boolean
  onSave?: () => void
  onDelete?: () => void
}

export function PatternView(props: Props) {
  const { pattern, plan, settings, onPlan, onSettings, onStart, saved, onSave, onDelete } = props
  return (
    <main className="pattern">
      <Link className="back" to="">
        All patterns
      </Link>
      <div className="intro">
        <Heading>{pattern.name}</Heading>
        <p>{pattern.about}</p>
      </div>

      <section className="panel" aria-label="Session">
        <div>
          <PatternShape pacing={pattern.pacing} />
          <p className="timing">{pattern.timing}</p>
        </div>
        <PlanPicker pattern={pattern} plan={plan} onChange={onPlan} />
        {pattern.strongWarning && (
          <p className="warning" id="strong-warning">
            <strong>Warning.</strong> {pattern.strongWarning}
          </p>
        )}
        <div className="row">
          <button
            className="button primary"
            onClick={onStart}
            aria-describedby={pattern.strongWarning ? "strong-warning" : undefined}
          >
            Start
          </button>
          {onSave && !saved && (
            <button className="button" onClick={onSave}>
              Save pattern
            </button>
          )}
          {onDelete && saved && (
            <button className="button" onClick={onDelete}>
              Delete pattern
            </button>
          )}
          <CopyLinkButton />
        </div>
        <details>
          <summary>Sound and cues</summary>
          <CuesPanel settings={settings} onChange={onSettings} />
        </details>
      </section>

      <div className="prose">
        {pattern.howTo.length > 0 && (
          <>
            <h2>How to do it</h2>
            <ol>
              {pattern.howTo.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </>
        )}
        {pattern.feels && (
          <>
            <h2>What it feels like</h2>
            <p>{pattern.feels}</p>
          </>
        )}
        <h2>Who should take care</h2>
        <p>{pattern.avoid}</p>
        {pattern.evidence && (
          <>
            <h2>What studies show</h2>
            <p>{pattern.evidence}</p>
            <SourceList items={sourcesFor(pattern)} />
          </>
        )}
        <SafetyNote />
      </div>
    </main>
  )
}
