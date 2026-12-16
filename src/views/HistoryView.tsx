import { useState } from "react"
import { formatClock, formatDuration, plural } from "../engine/format"
import { clearHistory, loadHistory } from "../storage/store"
import { Heading } from "../ui/Heading"
import { Link } from "../ui/Link"

const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const PAGE_SIZE = 30
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" })

export function HistoryView() {
  const [entries, setEntries] = useState(loadHistory)
  const [confirming, setConfirming] = useState(false)
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [now] = useState(Date.now)
  const week = entries.filter((entry) => entry.at > now - WEEK_MS)
  const total = (list: typeof entries) => formatDuration(list.reduce((sum, entry) => sum + entry.seconds, 0))

  return (
    <main>
      <div className="intro">
        <Heading>History</Heading>
        {entries.length === 0 ? (
          <p>No sessions yet. Sessions of 30 seconds or more show here. The list stays in this browser.</p>
        ) : (
          <p>
            Last 7 days: {plural(week.length, "session")}, {total(week)}. All time: {plural(entries.length, "session")},{" "}
            {total(entries)}. Choose one to do it again. The list stays in this browser.
          </p>
        )}
      </div>
      {entries.length === 0 ? (
        <div>
          <Link className="button primary" to="">
            Choose an exercise
          </Link>
        </div>
      ) : (
        <>
          <ul className="history">
            {entries.slice(0, limit).map((entry) => (
              <li key={entry.at}>
                <Link to={entry.link}>{entry.name}</Link>
                <span>{formatClock(entry.seconds)}</span>
                <span>{entry.finished ? "Finished" : "Ended early"}</span>
                <time dateTime={new Date(entry.at).toISOString()}>{dateFormat.format(entry.at)}</time>
              </li>
            ))}
          </ul>
          <div className="row">
            {entries.length > limit && (
              <button className="button" onClick={() => setLimit(limit + PAGE_SIZE)}>
                Show more
              </button>
            )}
            <button
              className="button"
              onBlur={() => setConfirming(false)}
              onClick={() => {
                if (!confirming) return setConfirming(true)
                clearHistory()
                setEntries(loadHistory())
              }}
            >
              {confirming ? "Press again to delete all" : "Delete history"}
            </button>
          </div>
        </>
      )}
    </main>
  )
}
