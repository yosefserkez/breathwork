/** 305 becomes "5:05". */
export function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`
}

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`

/** 305 becomes "5 minutes 5 seconds", for screen readers and summaries. */
export function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds))
  const minutes = Math.floor(whole / 60)
  const rest = whole % 60
  if (minutes === 0) return plural(rest, "second")
  return rest === 0 ? plural(minutes, "minute") : `${plural(minutes, "minute")} ${plural(rest, "second")}`
}
