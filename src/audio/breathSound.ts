/**
 * Makes the sound of a slow breath from filtered noise.
 *
 * Real breath is air noise shaped by the throat and the nose. The filters here follow the measured
 * spectrum of a real recording (see "Sound" in the README). The result fits any length, so there is
 * no file to stretch and no loop to hear.
 */

export type BreathKind = "in" | "sip" | "out"

/** Breath has almost no energy above 6 kHz, so a low sample rate is enough. */
export const BREATH_RATE = 24_000

interface Shape {
  /** Part of the sound used to rise from silence and to fall back to it. */
  rise: number
  fall: number
  /** Longest rise in seconds, so that long breaths do not start too late. */
  maxRise: number
  /** Brightness at the start and the end. 1 is the recorded inhale. */
  from: number
  to: number
  /** Amount of high, airy sound. */
  air: number
  level: number
}

const shapes: Record<BreathKind, Shape> = {
  in: { rise: 0.45, fall: 0.3, maxRise: 2.5, from: 0.8, to: 1.12, air: 0.36, level: 0.9 },
  sip: { rise: 0.4, fall: 0.4, maxRise: 1, from: 1.1, to: 1.25, air: 0.36, level: 0.8 },
  out: { rise: 0.25, fall: 0.65, maxRise: 1.6, from: 0.85, to: 0.6, air: 0.2, level: 1 },
}

/** Loudest level of the smoothed sound, as a fraction of full scale (about -20 dB). */
const TARGET_RMS = 0.1
/** Filters run with updated settings once in this many samples. */
const BLOCK = 64

/** 0 to 1 with no corner at either end. */
const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t))
  return (1 - Math.cos(Math.PI * x)) / 2
}

/** Loudness from 0 to 1 at a point in the breath, where `t` goes from 0 to 1. */
export function breathLoudness(kind: BreathKind, t: number, seconds: number): number {
  const { rise, fall, maxRise } = shapes[kind]
  return smooth(t / Math.min(rise, maxRise / seconds)) * smooth((1 - t) / fall)
}

/** A filter that gives low-pass and band-pass output and stays stable while its frequency moves. */
class Filter {
  private a = 0
  private b = 0
  private g = 0
  private k = 1
  low = 0
  band = 0

  set(frequency: number, q: number) {
    this.g = Math.tan((Math.PI * frequency) / BREATH_RATE)
    this.k = 1 / q
  }

  run(input: number) {
    const { g, k } = this
    const high = (input - (g + k) * this.a - this.b) / (1 + g * (g + k))
    this.band = g * high + this.a
    this.a = g * high + this.band
    this.low = g * this.band + this.b
    this.b = g * this.band + this.low
  }
}

/** A slow random movement around zero, mostly between -1 and 1. */
function drift(random: () => number, secondsPerMove: number) {
  let from = 0
  let to = 0
  let next = 0
  return (time: number) => {
    if (time >= next) {
      from = to
      to = random() * 2 - 1
      next += secondsPerMove
    }
    return from + (to - from) * smooth(1 - (next - time) / secondsPerMove)
  }
}

/** Returns one breath as samples at `BREATH_RATE`. It starts and ends in silence. */
export function renderBreath(kind: BreathKind, seconds: number, random: () => number = Math.random): Float32Array {
  const { from, to, air: airiness, level } = shapes[kind]
  const length = Math.round(seconds * BREATH_RATE)
  const samples = new Float32Array(length)
  const loudness = drift(random, 0.7)
  const color = drift(random, 1.1)
  const [rumble, body, throat, nose, air, soften] = Array.from({ length: 6 }, () => new Filter())
  rumble.set(130, 0.7)

  for (let start = 0; start < length; start += BLOCK) {
    const t = start / length
    const time = start / BREATH_RATE
    const bright = (from + (to - from) * smooth(t)) * (1 + 0.05 * color(time))
    body.set(280 * bright, 0.6)
    throat.set(650 * bright, 0.8)
    nose.set(1750 * bright, 0.9)
    air.set(2500 * bright, 0.7)
    soften.set(3400 * bright, 0.7)
    const variation = 1 + 0.12 * loudness(time)
    for (let i = start; i < Math.min(length, start + BLOCK); i++) {
      const white = random() * 2 - 1
      rumble.run(white)
      const noise = white - rumble.low - rumble.band / 0.7
      body.run(noise)
      throat.run(noise)
      nose.run(noise)
      air.run(2.6 * body.low + 0.6 * throat.band + airiness * nose.band)
      soften.run(air.low)
      samples[i] = soften.low * variation * breathLoudness(kind, i / length, seconds)
    }
  }

  // Set the level from the loudest part, so that short and long breaths match.
  const window = Math.max(1, Math.min(length, Math.round(0.2 * BREATH_RATE)))
  let loudest = 0
  for (let start = 0; start + window <= length; start += window) {
    let sum = 0
    for (let i = start; i < start + window; i++) sum += samples[i] ** 2
    loudest = Math.max(loudest, Math.sqrt(sum / window))
  }
  const gain = loudest > 0 ? (TARGET_RMS * level) / loudest : 0
  return samples.map((sample) => sample * gain)
}
