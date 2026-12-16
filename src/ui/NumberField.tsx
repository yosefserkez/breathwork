import { useId, useState } from "react"

interface Props {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
}

/** A number input that lets the person type freely and fixes the value when they leave the field. */
export function NumberField({ label, value, min, max, step = 1, onChange }: Props) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const inRange = (number: number) => Number.isFinite(number) && number >= min && number <= max
  const fits = (number: number) => Math.min(max, Math.max(min, Math.round(number / step) * step))
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={draft ?? value}
        onChange={(event) => {
          setDraft(event.target.value)
          const number = event.target.valueAsNumber
          if (inRange(number)) onChange(fits(number))
        }}
        onBlur={() => {
          const number = Number(draft)
          if (draft && Number.isFinite(number)) onChange(fits(number))
          setDraft(null)
        }}
      />
    </div>
  )
}
