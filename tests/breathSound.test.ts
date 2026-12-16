import { describe, expect, it } from "vitest"
import { BREATH_RATE, breathLoudness, renderBreath, type BreathKind } from "../src/audio/breathSound"

/** Repeatable random numbers. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}
const rms = (samples: Float32Array) => Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length)
const decibels = (value: number) => 20 * Math.log10(value + 1e-9)

const cases: [BreathKind, number][] = [["in", 4], ["out", 6], ["in", 1.5], ["out", 0.4], ["sip", 1], ["out", 30]]

describe.each(cases)("breath sound: %s for %d s", (kind, seconds) => {
  const samples = renderBreath(kind, seconds, seeded(7))

  it("has the exact length of the step", () => {
    expect(samples.length).toBe(Math.round(seconds * BREATH_RATE))
  })

  it("starts and ends in silence, so steps join without a click", () => {
    const edge = Math.round(Math.min(samples.length * 0.01, BREATH_RATE * 0.04))
    expect(decibels(rms(samples.slice(0, edge)))).toBeLessThan(-55)
    expect(decibels(rms(samples.slice(-edge)))).toBeLessThan(-55)
  })

  it("is not too loud and does not clip", () => {
    expect(samples.every((x) => Math.abs(x) < 0.7)).toBe(true)
    expect(decibels(rms(samples))).toBeGreaterThan(-35)
    expect(decibels(rms(samples))).toBeLessThan(-18)
  })
})

it("rises to full loudness slowly and falls more slowly on the exhale", () => {
  const peak = (kind: BreathKind, seconds: number) => {
    const times = Array.from({ length: 101 }, (_, i) => i / 100)
    return times.reduce((best, t) => (breathLoudness(kind, t, seconds) > breathLoudness(kind, best, seconds) ? t : best)) * seconds
  }
  expect(peak("in", 4)).toBeGreaterThan(1.5)
  expect(peak("out", 6)).toBeGreaterThan(1)
  expect(peak("out", 6)).toBeLessThan(3)
})
