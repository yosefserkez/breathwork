import type { Pattern } from "../data/patterns"
import { formatDuration } from "../engine/format"
import { Heading } from "../ui/Heading"
import { Link } from "../ui/Link"

interface Props {
  pattern: Pattern
  seconds: number
  finished: boolean
  saved: boolean
  onAgain: () => void
}

export function FinishView({ pattern, seconds, finished, saved, onAgain }: Props) {
  return (
    <main className="finish">
      <Heading>{finished ? "Done" : "Session ended"}</Heading>
      <p>
        {pattern.name}, {formatDuration(seconds)}.
      </p>
      <p>Let your breath return to normal. Wait a moment before you stand up.</p>
      <div className="row">
        <button className="button primary" onClick={onAgain}>
          Do it again
        </button>
        <Link className="button" to="">
          All patterns
        </Link>
        <Link className="button" to="?view=history">
          History
        </Link>
      </div>
      {!saved && <p className="help">Sessions shorter than 30 seconds do not go into your history.</p>}
    </main>
  )
}
