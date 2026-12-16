import { useState } from "react"
import { sourcesFor, type Exercise } from "../data/exercises"
import type { Plan } from "../engine/types"
import { settingsLink } from "../data/links"
import type { Settings, SoundMode } from "../storage/store"
import { Heading } from "../ui/Heading"
import { BackLink } from "../ui/BackLink"
import { Link } from "../ui/Link"
import { BreathShape } from "../ui/BreathShape"
import { SafetyNote } from "../ui/Safety"
import { SourceList } from "../ui/SourceList"
import { STRONG_WARNING_ID, StrongWarning } from "../ui/StrongWarning"
import { PlanPicker } from "./PlanPicker"

const soundNames: Record<SoundMode, string> = { breath: "breath", voice: "breath and voice", off: "off" }

function CopyLinkButton() {
  const [message, setMessage] = useState("")
  return (
    <>
      <button
        className="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(location.href)
            setMessage("Link copied. It opens this exercise with this length.")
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
  exercise: Exercise
  plan: Plan
  settings: Settings
  onPlan: (plan: Plan) => void
  /** Address of this exercise with this length. */
  link: string
  onStart: () => void
  /** Only for a custom exercise. */
  saved?: boolean
  onSave?: () => void
  onDelete?: () => void
}

export function ExerciseView(props: Props) {
  const { exercise, plan, settings, link, onPlan, onStart, saved, onSave, onDelete } = props
  return (
    <main className="exercise">
      <BackLink />
      <div className="intro">
        <Heading>{exercise.name}</Heading>
        <p>{exercise.about}</p>
      </div>

      <section className="panel" aria-label="Session">
        <div>
          <BreathShape pacing={exercise.pacing} />
          <p className="timing">{exercise.timing}</p>
        </div>
        <PlanPicker exercise={exercise} plan={plan} onChange={onPlan} />
        {exercise.strongWarning && <StrongWarning text={exercise.strongWarning} />}
        <div className="row">
          <button
            className="button primary"
            onClick={onStart}
            aria-describedby={exercise.strongWarning ? STRONG_WARNING_ID : undefined}
          >
            Start
          </button>
          {onSave && !saved && (
            <button className="button" onClick={onSave}>
              Save exercise
            </button>
          )}
          {onDelete && saved && (
            <button className="button" onClick={onDelete}>
              Delete exercise
            </button>
          )}
          <CopyLinkButton />
        </div>
        <p className="help">
          Sound: {soundNames[settings.sound]}. Countdown:{" "}
          {settings.readySeconds === 0 ? "none" : `${settings.readySeconds} seconds`}.{" "}
          <Link to={settingsLink(link)}>Change settings</Link>
        </p>
      </section>

      <div className="prose">
        {exercise.howTo.length > 0 && (
          <>
            <h2>How to do it</h2>
            <ol>
              {exercise.howTo.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </>
        )}
        {exercise.feels && (
          <>
            <h2>What it feels like</h2>
            <p>{exercise.feels}</p>
          </>
        )}
        <h2>Who should take care</h2>
        <p>{exercise.avoid}</p>
        {exercise.evidence && (
          <>
            <h2>What studies show</h2>
            <p>{exercise.evidence}</p>
            <SourceList items={sourcesFor(exercise)} />
          </>
        )}
        <SafetyNote />
      </div>
    </main>
  )
}
