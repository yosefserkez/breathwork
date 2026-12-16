import { useId } from "react"

interface Props<T extends string | number> {
  legend: string
  options: readonly { value: T; label: string }[]
  value: T | undefined
  onChange: (value: T) => void
  hideLegend?: boolean
}

/** A row of radio buttons that look like buttons. */
export function Choices<T extends string | number>({ legend, options, value, onChange, hideLegend }: Props<T>) {
  const name = useId()
  return (
    <fieldset className="choices">
      <legend className={hideLegend ? "sr-only" : undefined}>{legend}</legend>
      <div>
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
