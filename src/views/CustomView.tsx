import { useState } from "react"
import {
  customCounts,
  customLimits,
  customToExercise,
  MAX_NAME_LENGTH,
  parseCustom,
  type CustomExercise,
} from "../data/custom"
import { Heading } from "../ui/Heading"
import { BackLink } from "../ui/BackLink"
import { NumberField } from "../ui/NumberField"
import { BreathShape } from "../ui/BreathShape"

const labels = {
  in: "Breathe in",
  holdFull: "Hold, lungs full",
  out: "Breathe out",
  holdEmpty: "Hold, lungs empty",
}

export function CustomView({ onSave }: { onSave: (custom: CustomExercise) => void }) {
  const [draft, setDraft] = useState<CustomExercise>({ name: "", in: 4, holdFull: 2, out: 6, holdEmpty: 0 })
  const exercise = customToExercise(draft)
  return (
    <main>
      <BackLink />
      <div className="intro">
        <Heading>Make an exercise</Heading>
        <p>Set the seconds for each part. Use 0 to leave out a hold.</p>
      </div>
      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault()
          const custom = parseCustom(draft)
          if (custom) onSave(custom)
        }}
      >
        <BreathShape pacing={exercise.pacing} />
        <div className="field wide">
          <label htmlFor="custom-name">Name</label>
          <input
            id="custom-name"
            type="text"
            maxLength={MAX_NAME_LENGTH}
            placeholder="My exercise"
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          />
        </div>
        <div className="row">
          {customCounts.map((count) => (
            <NumberField
              key={count}
              label={labels[count]}
              value={draft[count]}
              {...customLimits[count]}
              step={0.5}
              onChange={(value) => setDraft((previous) => ({ ...previous, [count]: value }))}
            />
          ))}
        </div>
        {exercise.strongWarning && (
          <p className="warning" role="status">
            <strong>Warning.</strong> {exercise.strongWarning}
          </p>
        )}
        <div>
          <button className="button primary">Save exercise</button>
        </div>
      </form>
    </main>
  )
}
