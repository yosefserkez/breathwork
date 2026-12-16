import { phaseLabel, phaseNote } from "../engine/phases"
import type { Timeline, TimelineStep } from "../engine/types"
import type { Settings } from "../storage/store"
import { BREATH_RATE, renderBreath, type BreathKind } from "./breathSound"

type Cue = Pick<Settings, "sound" | "cueVolume" | "noiseVolume">

/** Sounds are placed this far ahead on the audio clock, so a late timer does not make them late. */
const LOOKAHEAD_MS = 5_000
/** Speech takes about this long, so quicker steps are not spoken. */
const MIN_VOICE_MS = 1_900
/** Each breath length gets this many versions, so that breaths do not sound copied. */
const VERSIONS = 3
/** Breath sound under a voice. */
const UNDER_VOICE = 0.5
/** Time constant of every fade, in seconds. A fade is complete after about four of these. */
const FADE = 0.12

const kinds: Partial<Record<TimelineStep["phase"], BreathKind>> = { in: "in", sip: "sip", out: "out" }

/** Voices that run on the device. Other voices can send text to a server. */
export const localVoice = () =>
  globalThis.speechSynthesis?.getVoices().find((voice) => voice.localService && voice.lang.startsWith("en"))

interface Playing {
  source: AudioScheduledSourceNode
  fade: GainNode
}

/** Plays a breath sound for each inhale and exhale. Holds are silent. There are no audio files. */
export class CuePlayer {
  private context?: AudioContext
  private cueGain?: GainNode
  private noiseGain?: GainNode
  private noise?: AudioBufferSourceNode
  private scheduled = new Map<number, Playing[]>()
  private breaths = new Map<string, AudioBuffer>()
  private cue: Cue = { sound: "off", cueVolume: 0, noiseVolume: 0 }

  /** Call this from a click or a key press. Browsers block sound until then. */
  unlock() {
    if (!this.context) {
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
      // Lets an iPhone play the cues when the ring switch is on silent.
      if (session) session.type = "playback"
      this.context = new AudioContext()
      this.cueGain = new GainNode(this.context, { gain: 0 })
      this.noiseGain = new GainNode(this.context, { gain: 0 })
      this.cueGain.connect(this.context.destination)
      this.noiseGain.connect(this.context.destination)
    }
    void this.context.resume().catch(() => {})
  }

  get blocked() {
    return this.context !== undefined && this.context.state !== "running"
  }

  /** Applies the sound settings. Changes fade in or out. */
  configure(cue: Cue) {
    this.cue = { sound: cue.sound, cueVolume: cue.cueVolume, noiseVolume: cue.noiseVolume }
    if (cue.sound !== "voice") globalThis.speechSynthesis?.cancel()
    if (!this.context) return
    const now = this.context.currentTime
    const volume = cue.sound === "off" ? 0 : cue.cueVolume * (cue.sound === "voice" && localVoice() ? UNDER_VOICE : 1)
    this.cueGain!.gain.setTargetAtTime(volume, now, FADE)
    this.noiseGain!.gain.setTargetAtTime(this.noise ? this.noiseLevel : 0, now, FADE * 2)
  }

  private get noiseLevel() {
    return this.cue.sound === "off" ? 0 : this.cue.noiseVolume
  }

  /** Plans the sounds for the next few seconds. It is safe to call this often. */
  schedule(timeline: Timeline, index: number, elapsed: number) {
    if (!this.context || this.blocked) return
    this.startNoise()
    const now = this.context.currentTime
    const last = timeline.steps.length - 1
    for (let i = index; i <= last; i++) {
      const step = timeline.steps[i]
      if (step.start > elapsed + LOOKAHEAD_MS) return
      if (!this.scheduled.has(i)) {
        const playing: Playing[] = []
        const kind = kinds[step.phase]
        if (kind) playing.push(this.breath(kind, step, i, now + (step.start - elapsed) / 1000))
        this.scheduled.set(i, playing)
      }
      if (i === last && step.end < elapsed + LOOKAHEAD_MS && !this.scheduled.has(last + 1)) {
        this.scheduled.set(last + 1, this.closing(now + (step.end - elapsed) / 1000))
      }
    }
  }

  /** Says the name of a step. Call it when the step starts. */
  speak(step: TimelineStep) {
    const voice = localVoice()
    if (this.cue.sound !== "voice" || !voice || step.end - step.start < MIN_VOICE_MS) return
    const speech = new SpeechSynthesisUtterance([phaseLabel[step.phase], phaseNote(step)].filter(Boolean).join(", "))
    speech.voice = voice
    speech.lang = voice.lang
    speech.rate = 0.85
    speech.volume = this.cue.cueVolume
    speechSynthesis.cancel()
    speechSynthesis.speak(speech)
  }

  /** Fades out the planned sounds. The next call to `schedule` starts from the new position. */
  cancel() {
    const now = this.context?.currentTime ?? 0
    for (const { source, fade } of [...this.scheduled.values()].flat()) {
      fade.gain.cancelScheduledValues(now)
      fade.gain.setTargetAtTime(0, now, FADE)
      source.stop(now + FADE * 6)
    }
    this.scheduled.clear()
    globalThis.speechSynthesis?.cancel()
  }

  /** Fades out all sound, for a pause or an early end. */
  stop() {
    this.cancel()
    this.fadeNoise()
  }

  /** Ends the session but lets the closing sound play. */
  finish() {
    this.scheduled.clear()
    this.fadeNoise()
  }

  /** Plays one breath, so that people can set the volume before a session. */
  preview(cue: Cue) {
    this.cancel()
    this.unlock()
    this.configure({ ...cue, noiseVolume: 0 })
    const now = this.context!.currentTime + 0.1
    const steps = [
      { phase: "in", start: 0, end: 4_000, group: 1, breath: 1, round: 1 },
      { phase: "out", start: 4_000, end: 10_000, group: 1, breath: 1, round: 1 },
    ] as const
    steps.forEach((step, i) => this.scheduled.set(i, [this.breath(step.phase, step, i, now + step.start / 1000)]))
  }

  private breath(kind: BreathKind, step: TimelineStep, index: number, start: number): Playing {
    const context = this.context!
    const seconds = (step.end - step.start) / 1000
    const key = `${kind} ${seconds} ${index % VERSIONS}`
    let buffer = this.breaths.get(key)
    if (!buffer) {
      const samples = renderBreath(kind, seconds)
      buffer = context.createBuffer(1, samples.length, BREATH_RATE)
      buffer.getChannelData(0).set(samples)
      this.breaths.set(key, buffer)
    }
    const source = new AudioBufferSourceNode(context, { buffer })
    const fade = new GainNode(context)
    source.connect(fade).connect(this.cueGain!)
    const late = context.currentTime - start
    if (late > 0) {
      // The step is in progress, for example after a pause. Fade in at the right place.
      fade.gain.setValueAtTime(0, context.currentTime)
      fade.gain.setTargetAtTime(1, context.currentTime, FADE * 2)
      source.start(context.currentTime, late)
    } else {
      source.start(start)
    }
    return { source, fade }
  }

  /** One low, soft chord that rises slowly and fades. It tells people with closed eyes that the session is over. */
  private closing(at: number): Playing[] {
    const context = this.context!
    return [147, 220, 294].map((frequency, i) => {
      const source = new OscillatorNode(context, { type: "sine", frequency })
      const fade = new GainNode(context, { gain: 0 })
      const level = [0.06, 0.04, 0.02][i]
      fade.gain.setValueAtTime(0, at)
      fade.gain.linearRampToValueAtTime(level, at + 1.5)
      fade.gain.setTargetAtTime(0, at + 1.5, 1.2)
      source.connect(fade).connect(this.cueGain!)
      source.start(at)
      source.stop(at + 9)
      return { source, fade }
    })
  }

  private startNoise() {
    if (this.noise || this.noiseLevel === 0) return
    const context = this.context!
    this.noise = new AudioBufferSourceNode(context, { buffer: brownNoise(context), loop: true })
    const filter = new BiquadFilterNode(context, { type: "lowpass", frequency: 600 })
    this.noise.connect(filter).connect(this.noiseGain!)
    this.noise.start()
    this.noiseGain!.gain.setTargetAtTime(this.noiseLevel, context.currentTime, 0.8)
  }

  private fadeNoise() {
    if (!this.noise) return
    const now = this.context!.currentTime
    this.noiseGain!.gain.setTargetAtTime(0, now, 0.3)
    this.noise.stop(now + 2)
    this.noise = undefined
  }
}

/** Ten seconds of low, soft noise. The end fades into the start, so the loop has no click. */
function brownNoise(context: AudioContext): AudioBuffer {
  const rate = context.sampleRate
  const length = rate * 10
  const overlap = rate
  const raw = new Float32Array(length + overlap)
  let last = 0
  for (let i = 0; i < raw.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    raw[i] = last * 2
  }
  const buffer = context.createBuffer(1, length, rate)
  const out = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    const mix = Math.min(1, i / overlap)
    out[i] = i < overlap ? raw[i] * Math.sqrt(mix) + raw[length + i] * Math.sqrt(1 - mix) : raw[i]
  }
  return buffer
}
