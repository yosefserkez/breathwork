import type { Exercise } from "../data/exercises"
import { formatDuration, plural } from "../engine/format"
import { buildTimeline, MAX_BREATHS, MAX_MINUTES } from "../engine/timeline"
import type { Plan } from "../engine/types"
import { Choices } from "../ui/Choices"
import { NumberField } from "../ui/NumberField"

const minuteOptions = [1, 3, 5, 10, 20].map((value) => ({ value, label: `${value} min` }))
const breathOptions = [6, 10, 20, 40].map((value) => ({ value, label: String(value) }))

function summary(exercise: Exercise, plan: Plan): string {
  const timeline = buildTimeline(exercise.pacing, plan)
  const time = formatDuration(timeline.total / 1000)
  if (exercise.pacing.type === "rounds") {
    return `${time}: ${plural(timeline.rounds, "round")} of ${plural(timeline.breaths, "breath")}.`
  }
  return `${time}, ${plural(timeline.breaths, "breath")}. The session always ends with a full cycle.`
}

interface Props {
  exercise: Exercise
  plan: Plan
  onChange: (plan: Plan) => void
}

export function PlanPicker({ exercise, plan, onChange }: Props) {
  const { pacing } = exercise
  return (
    <div className="stack">
      {pacing.type === "rounds" && plan.unit === "rounds" ? (
        <>
          <Choices
            legend="Rounds"
            options={Array.from({ length: pacing.maxRounds }, (_, i) => ({ value: i + 1, label: String(i + 1) }))}
            value={plan.value}
            onChange={(value) => onChange({ ...plan, value })}
          />
          {pacing.hold && (
            <Choices
              legend="Hold with empty lungs"
              options={pacing.hold.options.map((value) => ({ value, label: `${value} s` }))}
              value={plan.holdSeconds}
              onChange={(holdSeconds) => onChange({ ...plan, holdSeconds })}
            />
          )}
        </>
      ) : (
        <>
          <Choices
            legend="Length"
            options={[
              { value: "minutes", label: "By time" },
              { value: "breaths", label: "By breaths" },
            ]}
            value={plan.unit}
            onChange={(unit) => {
              if (unit === plan.unit) return
              const breaths = Math.min(MAX_BREATHS, buildTimeline(pacing, plan).breaths)
              const minutes = Math.max(1, Math.round(buildTimeline(pacing, plan).total / 60_000))
              onChange(unit === "breaths" ? { unit: "breaths", value: breaths } : { unit: "minutes", value: minutes })
            }}
          />
          <div className="row">
            {plan.unit === "minutes" ? (
              <>
                <Choices
                  legend="Minutes"
                  hideLegend
                  options={minuteOptions}
                  value={plan.value}
                  onChange={(value) => onChange({ unit: "minutes", value })}
                />
                <NumberField
                  label="Minutes"
                  value={plan.value}
                  min={1}
                  max={MAX_MINUTES}
                  onChange={(value) => onChange({ unit: "minutes", value })}
                />
              </>
            ) : (
              <>
                <Choices
                  legend="Breaths"
                  hideLegend
                  options={breathOptions}
                  value={plan.value}
                  onChange={(value) => onChange({ unit: "breaths", value })}
                />
                <NumberField
                  label="Breaths"
                  value={plan.value}
                  min={1}
                  max={MAX_BREATHS}
                  onChange={(value) => onChange({ unit: "breaths", value })}
                />
              </>
            )}
          </div>
        </>
      )}
      <p className="help" aria-live="polite">
        {summary(exercise, plan)}
      </p>
    </div>
  )
}
