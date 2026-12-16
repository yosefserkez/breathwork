import { phaseLabel } from "../engine/phases"
import type { Timeline, TimelineStep } from "../engine/types"
import type { Settings } from "../storage/store"

type Cue = Pick<Settings, "sound" | "cueVolume" | "noiseVolume">

/** Tones are placed this far ahead on the audio clock, so a late timer does not make them late. */
const LOOKAHEAD_MS = 5_000
/** Speech takes about this long, so quicker steps use tones. */
const MIN_VOICE_MS = 1_900

const LOW = 196
const HIGH = 294

/** Voices that run on the device. Other voices can send text to a server. */
export const localVoice = () =>
  globalThis.speechSynthesis?.getVoices().find((voice) => voice.localService && voice.lang.startsWith("en"))

/**
 * Makes every sound with the Web Audio API, so there are no audio files.
 * A rising tone lasts as long as the inhale and a falling tone lasts as long as the exhale.
 * A bell marks a hold.
 */
export class CuePlayer {
  private context?: AudioContext
  private cueGain?: GainNode
  private noiseGain?: GainNode
  private noise?: AudioBufferSourceNode
  private scheduled = new Map<number, AudioScheduledSourceNode[]>()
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

  /** Applies the sound settings. Volume changes take effect at once. */
  configure(cue: Cue) {
    if (cue.sound !== this.cue.sound) this.cancel()
    this.cue = { sound: cue.sound, cueVolume: cue.cueVolume, noiseVolume: cue.noiseVolume }
    if (!this.context) return
    const now = this.context.currentTime
    this.cueGain!.gain.setTargetAtTime(cue.sound === "off" ? 0 : cue.cueVolume, now, 0.05)
    this.noiseGain!.gain.setTargetAtTime(this.noise ? this.noiseLevel : 0, now, 0.2)
  }

  private get noiseLevel() {
    return this.cue.sound === "off" ? 0 : this.cue.noiseVolume
  }

  /** Plans the tones for the next few seconds. It is safe to call this often. */
  schedule(timeline: Timeline, index: number, elapsed: number) {
    if (!this.context || this.blocked) return
    this.startNoise()
    if (this.cue.sound === "off") return
    for (let i = index; i < timeline.steps.length; i++) {
      const step = timeline.steps[i]
      if (step.start > elapsed + LOOKAHEAD_MS) return
      if (this.scheduled.has(i)) continue
      const at = this.context.currentTime + Math.max(0, step.start - elapsed) / 1000
      const spoken = this.speaks(step)
      const sources = spoken ? [] : this.stepTones(step, at, Math.max(0, elapsed - step.start) / 1000)
      if (i === timeline.steps.length - 1) {
        const end = this.context.currentTime + (step.end - elapsed) / 1000
        sources.push(...[392, 494, 587].flatMap((hz, n) => this.bell(hz, end + n * 0.35, 2.5)))
      }
      this.scheduled.set(i, sources)
    }
  }

  private speaks(step: TimelineStep) {
    return this.cue.sound === "voice" && step.end - step.start >= MIN_VOICE_MS && localVoice() !== undefined
  }

  /** Says the name of a step. Call it when the step starts. */
  speak(step: TimelineStep) {
    if (!this.speaks(step)) return
    const speech = new SpeechSynthesisUtterance([phaseLabel[step.phase], step.note].filter(Boolean).join(", "))
    speech.voice = localVoice()!
    speech.lang = speech.voice.lang
    speech.rate = 0.9
    speech.volume = this.cue.cueVolume
    speechSynthesis.cancel()
    speechSynthesis.speak(speech)
  }

  /** Stops the planned tones. The next call to `schedule` starts from the new position. */
  cancel() {
    for (const source of [...this.scheduled.values()].flat()) {
      try {
        source.stop()
      } catch {
        // It has already stopped.
      }
    }
    this.scheduled.clear()
    globalThis.speechSynthesis?.cancel()
  }

  /** Stops all sound, for a pause or an early end. */
  stop() {
    this.cancel()
    this.fadeNoise()
  }

  /** Ends the session but lets the closing bells ring. */
  finish() {
    this.scheduled.clear()
    this.fadeNoise()
  }

  private stepTones(step: TimelineStep, at: number, offset: number): AudioScheduledSourceNode[] {
    const seconds = (step.end - step.start) / 1000
    switch (step.phase) {
      case "in":
        return this.glide(LOW, HIGH, at, seconds, offset)
      case "sip":
        return this.glide(HIGH, HIGH * 1.2, at, seconds, offset)
      case "out":
        return this.glide(HIGH, LOW * 0.9, at, seconds, offset)
      case "hold-full":
      case "hold-empty": {
        const bells = offset > 0.5 ? [] : this.bell(step.phase === "hold-full" ? 440 : 330, at, 1.2)
        // Count out the end of a long hold for people with closed eyes.
        if (seconds >= 10) {
          for (const before of [3, 2, 1]) {
            if (seconds - before > offset) bells.push(...this.bell(523, at + seconds - before - offset, 0.25))
          }
        }
        return bells
      }
      case "rest":
        return offset > 0.5 ? [] : [...this.bell(330, at, 1.5), ...this.bell(247, at + 0.3, 1.8)]
      case "ready":
        return []
    }
  }

  /** A soft tone that slides from one pitch to another over the whole step. */
  private glide(from: number, to: number, at: number, seconds: number, offset: number) {
    const left = seconds - offset
    if (left < 0.1) return []
    const pitch = from * (to / from) ** (offset / seconds)
    const fade = Math.min(0.4, left / 3)
    return [1, 2].map((harmonic) => {
      const tone = new OscillatorNode(this.context!, { type: "sine", frequency: pitch * harmonic })
      const gain = new GainNode(this.context!, { gain: 0 })
      const level = harmonic === 1 ? 0.5 : 0.07
      tone.frequency.setValueAtTime(pitch * harmonic, at)
      tone.frequency.exponentialRampToValueAtTime(to * harmonic, at + left)
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(level, at + fade)
      gain.gain.setValueAtTime(level, at + left - fade)
      gain.gain.linearRampToValueAtTime(0, at + left)
      tone.connect(gain).connect(this.cueGain!)
      tone.start(at)
      tone.stop(at + left)
      return tone
    })
  }

  private bell(hz: number, at: number, seconds: number) {
    return [1, 2.76].map((partial) => {
      const tone = new OscillatorNode(this.context!, { type: "sine", frequency: hz * partial })
      const gain = new GainNode(this.context!, { gain: 0 })
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(partial === 1 ? 0.4 : 0.06, at + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
      tone.connect(gain).connect(this.cueGain!)
      tone.start(at)
      tone.stop(at + seconds)
      return tone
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
    raw[i] = last * 3
  }
  const buffer = context.createBuffer(1, length, rate)
  const out = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    const mix = Math.min(1, i / overlap)
    out[i] = i < overlap ? raw[i] * Math.sqrt(mix) + raw[length + i] * Math.sqrt(1 - mix) : raw[i]
  }
  return buffer
}
