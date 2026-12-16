/** Keeps the screen on until the returned function is called. Does nothing in browsers without support. */
export function keepScreenOn(): () => void {
  let lock: WakeLockSentinel | undefined
  let active = true

  const request = async () => {
    if (!active || document.visibilityState !== "visible" || !("wakeLock" in navigator)) return
    try {
      const next = await navigator.wakeLock.request("screen")
      if (active) lock = next
      else void next.release()
    } catch {
      // The browser refused, for example in battery saver mode.
    }
  }

  // The browser drops the lock when the page is hidden, so ask again when it comes back.
  document.addEventListener("visibilitychange", request)
  void request()
  return () => {
    active = false
    document.removeEventListener("visibilitychange", request)
    void lock?.release()
  }
}
