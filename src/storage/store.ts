import { parseCustom, type CustomExercise } from "../data/custom"
import type { Plan } from "../engine/types"

/** "voice" also plays the breath, at a lower volume. */
export type SoundMode = "breath" | "voice" | "off"

export interface Settings {
  sound: SoundMode
  /** 0 to 1. */
  cueVolume: number
  /** 0 to 1. Zero turns the background noise off. */
  noiseVolume: number
  vibrate: boolean
  readySeconds: number
  /** Last length used for each exercise id. Check an entry with validPlan before use. */
  plans: Record<string, Plan>
}

export interface HistoryEntry {
  /** Time of the end of the session, in milliseconds since 1970. */
  at: number
  name: string
  /** Address of the exercise and length, such as "?exercise=box&min=5". */
  link: string
  seconds: number
  finished: boolean
}

export const readyOptions = [0, 3, 5, 10]
export const defaultSettings: Settings = {
  sound: "breath",
  cueVolume: 0.6,
  noiseVolume: 0,
  vibrate: false,
  readySeconds: 5,
  plans: {},
}

const MAX_HISTORY = 500

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)
const isVolume = (value: unknown): value is number => typeof value === "number" && value >= 0 && value <= 1

// Stored data can be from an old version, edited by hand or broken. The parse functions keep what
// is valid and replace the rest with defaults.

export function parseSettings(input: unknown): Settings {
  if (!isRecord(input)) return { ...defaultSettings }
  const d = defaultSettings
  return {
    sound: input.sound === "breath" || input.sound === "voice" || input.sound === "off" ? input.sound : d.sound,
    cueVolume: isVolume(input.cueVolume) ? input.cueVolume : d.cueVolume,
    noiseVolume: isVolume(input.noiseVolume) ? input.noiseVolume : d.noiseVolume,
    vibrate: typeof input.vibrate === "boolean" ? input.vibrate : d.vibrate,
    readySeconds: readyOptions.find((option) => option === input.readySeconds) ?? d.readySeconds,
    plans: isRecord(input.plans) ? (input.plans as Record<string, Plan>) : {},
  }
}

export function parseHistory(input: unknown): HistoryEntry[] {
  if (!Array.isArray(input)) return []
  return input
    .filter(
      (entry): entry is HistoryEntry =>
        isRecord(entry) &&
        Number.isFinite(entry.at) &&
        typeof entry.name === "string" &&
        typeof entry.link === "string" &&
        entry.link.startsWith("?") &&
        typeof entry.seconds === "number" &&
        entry.seconds > 0 &&
        Number.isFinite(entry.seconds) &&
        typeof entry.finished === "boolean",
    )
    .slice(0, MAX_HISTORY)
}

export const parseCustomList = (input: unknown): CustomExercise[] =>
  Array.isArray(input) ? input.map(parseCustom).filter((custom) => custom !== null) : []

/** All tools on the site share one origin, so every key starts with the name of this one. */
const key = (name: string) => `breathwork-${name}`

function read(name: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key(name)) ?? "null")
  } catch {
    return null
  }
}

/** Returns false when the browser refuses, for example when storage is full or blocked. */
function write(name: string, value: unknown): boolean {
  try {
    localStorage.setItem(key(name), JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export const loadSettings = () => parseSettings(read("settings"))
export const saveSettings = (settings: Settings) => write("settings", settings)

export const loadHistory = () => parseHistory(read("history"))
export const clearHistory = () => write("history", [])
/** Newest first. It reads the list again, so it keeps sessions from other tabs. */
export const addToHistory = (entry: HistoryEntry) =>
  write("history", [entry, ...loadHistory()].slice(0, MAX_HISTORY))

export const loadCustomExercises = () => parseCustomList(read("exercises"))
export const saveCustomExercises = (list: CustomExercise[]) => write("exercises", list)
