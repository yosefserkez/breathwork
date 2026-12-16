import { useEffect, useState } from "react"
import { localVoice } from "../audio/player"
import { exerciseLink, type ExerciseRoute } from "../data/links"
import { readyOptions, type Settings, type SoundMode } from "../storage/store"
import { Choices } from "../ui/Choices"
import { Heading } from "../ui/Heading"
import { Link } from "../ui/Link"
import { loadTheme, saveTheme, type Theme } from "../ui/theme"

const soundOptions: { value: SoundMode; label: string }[] = [
  { value: "breath", label: "Breath" },
  { value: "voice", label: "Breath and voice" },
  { value: "off", label: "Off" },
]
const soundHelp: Record<SoundMode, string> = {
  breath: "You hear a soft breath in and a longer, darker breath out. Holds are silent.",
  voice: "A voice also says each step, except the quick ones.",
  off: "Follow the circle and the numbers.",
}
const themeOptions: { value: Theme; label: string }[] = [
  { value: "auto", label: "Same as device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
]

/** Browsers load the list of voices a moment after the page opens. */
function useHasVoice() {
  const [hasVoice, setHasVoice] = useState(() => localVoice() !== undefined)
  useEffect(() => {
    const speech = globalThis.speechSynthesis
    if (!speech) return
    const update = () => setHasVoice(localVoice() !== undefined)
    speech.addEventListener?.("voiceschanged", update)
    return () => speech.removeEventListener?.("voiceschanged", update)
  }, [])
  return hasVoice
}

interface VolumeProps {
  label: string
  value: number
  onChange: (value: number) => void
}

function Volume({ label, value, onChange }: VolumeProps) {
  const percent = Math.round(value * 100)
  return (
    <label className="volume">
      <span>{label}</span>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={percent}
        aria-valuetext={percent === 0 ? "Off" : `${percent} percent`}
        onChange={(event) => onChange(event.target.valueAsNumber / 100)}
      />
      <span aria-hidden="true">{percent === 0 ? "Off" : `${percent}%`}</span>
    </label>
  )
}

interface Props {
  settings: Settings
  onChange: (change: Partial<Settings>) => void
  onPreview: () => void
  /** The exercise that the person came from. */
  back?: ExerciseRoute
}

export function SettingsView({ settings, onChange, onPreview, back }: Props) {
  const hasVoice = useHasVoice()
  const [theme, setTheme] = useState(loadTheme)
  return (
    <main>
      <div className="intro">
        <Heading>Settings</Heading>
        <p>Changes are saved at once, in this browser.</p>
      </div>
      <div className="panel">
        <Choices legend="Sound" options={soundOptions} value={settings.sound} onChange={(sound) => onChange({ sound })} />
        <p className="help">
          {settings.sound === "voice" && !hasVoice
            ? "This browser has no voice that works on the device, so you will hear only the breath."
            : soundHelp[settings.sound]}
        </p>
        {settings.sound !== "off" && (
          <div className="stack">
            <Volume label="Breath" value={settings.cueVolume} onChange={(cueVolume) => onChange({ cueVolume })} />
            <Volume label="Soft noise" value={settings.noiseVolume} onChange={(noiseVolume) => onChange({ noiseVolume })} />
            <div>
              <button className="button" onClick={onPreview}>
                Listen to one breath
              </button>
            </div>
          </div>
        )}
        <Choices
          legend="Countdown before the start"
          options={readyOptions.map((value) => ({ value, label: value === 0 ? "None" : `${value} s` }))}
          value={settings.readySeconds}
          onChange={(readySeconds) => onChange({ readySeconds })}
        />
        {"vibrate" in navigator && (
          <label className="check">
            <input
              type="checkbox"
              checked={settings.vibrate}
              onChange={(event) => onChange({ vibrate: event.target.checked })}
            />
            Vibrate at each step, if this device can
          </label>
        )}
        <Choices
          legend="Colors"
          options={themeOptions}
          value={theme}
          onChange={(next) => {
            saveTheme(next)
            setTheme(next)
          }}
        />
      </div>
      <div>
        {back ? (
          <Link className="button primary" to={exerciseLink(back, back.plan)}>
            Back to {back.exercise.name}
          </Link>
        ) : (
          <Link className="button primary" to="">
            Choose an exercise
          </Link>
        )}
      </div>
    </main>
  )
}
