import { useEffect, useState } from "react"
import { localVoice } from "../audio/player"
import { readyOptions, type Settings, type SoundMode } from "../storage/store"
import { Choices } from "../ui/Choices"

const soundOptions: { value: SoundMode; label: string }[] = [
  { value: "tones", label: "Tones" },
  { value: "voice", label: "Voice" },
  { value: "off", label: "Off" },
]
const soundHelp: Record<SoundMode, string> = {
  tones: "The tone rises while you breathe in and falls while you breathe out. A bell marks each hold.",
  voice: "A voice says each step. Quick steps use tones.",
  off: "Follow the circle and the numbers.",
}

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
}

export function CuesPanel({ settings, onChange }: Props) {
  const hasVoice = useHasVoice()
  return (
    <div className="stack">
      <Choices legend="Sound" options={soundOptions} value={settings.sound} onChange={(sound) => onChange({ sound })} />
      <p className="help">
        {settings.sound === "voice" && !hasVoice
          ? "This browser has no voice that works on the device, so you will hear tones."
          : soundHelp[settings.sound]}
      </p>
      {settings.sound !== "off" && (
        <>
          <Volume label="Cues" value={settings.cueVolume} onChange={(cueVolume) => onChange({ cueVolume })} />
          <Volume
            label="Soft noise"
            value={settings.noiseVolume}
            onChange={(noiseVolume) => onChange({ noiseVolume })}
          />
        </>
      )}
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
        legend="Countdown before the start"
        options={readyOptions.map((value) => ({ value, label: value === 0 ? "None" : `${value} s` }))}
        value={settings.readySeconds}
        onChange={(readySeconds) => onChange({ readySeconds })}
      />
    </div>
  )
}
