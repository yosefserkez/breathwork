import type { Exercise } from "../data/exercises"
import { formatDuration } from "../engine/format"
import { Heading } from "../ui/Heading"
import { Link } from "../ui/Link"

interface Props {
  exercise: Exercise
  seconds: number
  finished: boolean
  saved: boolean
  onAgain: () => void
}

export function FinishView({ exercise, seconds, finished, saved, onAgain }: Props) {
  return (
    <main className="finish">
      <Heading>{finished ? "Session done" : "Session ended"}</Heading>
      <p>
        You did {formatDuration(seconds)} of {exercise.name}.{" "}
        {saved ? (
          <>
            It is in your <Link to="?view=history">history</Link>.
          </>
        ) : (
          "Sessions shorter than 30 seconds do not go into your history."
        )}
      </p>
      <p>Let your breath return to normal. Wait a moment before you stand up.</p>
      <div className="row">
        <button className="button primary" onClick={onAgain}>
          Do it again
        </button>
        <Link className="button" to="">
          Choose another exercise
        </Link>
      </div>
    </main>
  )
}
