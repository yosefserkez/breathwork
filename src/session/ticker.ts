/**
 * Calls back about five times a second, also in a background tab.
 * Browsers slow down page timers in hidden tabs, but not timers in a worker.
 */
export function startTicker(callback: () => void): () => void {
  const interval = 200
  try {
    const url = URL.createObjectURL(
      new Blob([`setInterval(() => postMessage(0), ${interval})`], { type: "text/javascript" }),
    )
    const worker = new Worker(url)
    URL.revokeObjectURL(url)
    worker.onmessage = callback
    return () => worker.terminate()
  } catch {
    const timer = setInterval(callback, interval)
    return () => clearInterval(timer)
  }
}
