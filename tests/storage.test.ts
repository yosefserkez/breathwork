import { afterEach, describe, expect, it, vi } from "vitest"
import {
  addToHistory,
  defaultSettings,
  loadHistory,
  loadSettings,
  parseCustomList,
  parseHistory,
  parseSettings,
  saveSettings,
} from "../src/storage/store"

const entry = { at: 1, name: "Box breathing", link: "?exercise=box", seconds: 300, finished: true }

function stubStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  })
  return data
}

afterEach(() => vi.unstubAllGlobals())

describe("stored data", () => {
  it.each([null, 5, "text", [], { cueVolume: "loud", sound: "horn", readySeconds: -1, plans: [] }])(
    "uses the default settings for %j",
    (input) => expect(parseSettings(input)).toEqual(defaultSettings),
  )

  it("keeps the valid settings when others are broken", () => {
    expect(parseSettings({ sound: "off", cueVolume: 7, noiseVolume: 0 })).toEqual({ ...defaultSettings, sound: "off" })
  })

  it("drops broken history entries and keeps the rest", () => {
    expect(parseHistory([entry, null, { ...entry, at: "x" }, { ...entry, link: "javascript:1" }])).toEqual([entry])
    expect(parseHistory({ length: 1 })).toEqual([])
  })

  it("drops broken custom exercises", () => {
    const good = { name: "Mine", in: 4, holdFull: 0, out: 6, holdEmpty: 0 }
    expect(parseCustomList([good, { ...good, in: 0 }, { ...good, out: null }, "x"])).toEqual([good])
  })

  it("survives text that is not JSON", () => {
    stubStorage({ "breathwork-settings": "{bad", "breathwork-history": "undefined" })
    expect(loadSettings()).toEqual(defaultSettings)
    expect(loadHistory()).toEqual([])
  })

  it("survives a browser that blocks storage", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => { throw new Error("blocked") },
      setItem: () => { throw new Error("blocked") },
    })
    expect(loadSettings()).toEqual(defaultSettings)
    expect(saveSettings(defaultSettings)).toBe(false)
  })

  it("adds new sessions first and prefixes every key", () => {
    const data = stubStorage()
    addToHistory(entry)
    addToHistory({ ...entry, at: 2 })
    expect(loadHistory().map((item) => item.at)).toEqual([2, 1])
    expect([...data.keys()].every((key) => key.startsWith("breathwork-"))).toBe(true)
  })
})
