import { useState } from "react"
import {
  customCounts,
  customLimits,
  customToPattern,
  MAX_NAME_LENGTH,
  parseCustom,
  type CustomPattern,
} from "../data/custom"
import { Heading } from "../ui/Heading"
import { Link } from "../ui/Link"
import { NumberField } from "../ui/NumberField"
import { PatternShape } from "../ui/PatternShape"

const labels = {
  in: "Breathe in",
  holdFull: "Hold, lungs full",
  out: "Breathe out",
  holdEmpty: "Hold, lungs empty",
}

export function CustomView({ onSave }: { onSave: (custom: CustomPattern) => void }) {
  const [draft, setDraft] = useState<CustomPattern>({ name: "", in: 4, holdFull: 2, out: 6, holdEmpty: 0 })
  const pattern = customToPattern(draft)
  return (
    <main>
      <Link className="back" to="">
        All patterns
      </Link>
      <div className="intro">
        <Heading>Make a pattern</Heading>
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
        <PatternShape pacing={pattern.pacing} />
        <div className="field wide">
          <label htmlFor="custom-name">Name</label>
          <input
            id="custom-name"
            type="text"
            maxLength={MAX_NAME_LENGTH}
            placeholder="My pattern"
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
        {pattern.strongWarning && (
          <p className="warning" role="status">
            <strong>Warning.</strong> {pattern.strongWarning}
          </p>
        )}
        <div>
          <button className="button primary">Save pattern</button>
        </div>
      </form>
    </main>
  )
}
