import { customTiming, customToExercise, type CustomExercise } from "../data/custom"
import { exercises, goals, type Exercise, type Goal } from "../data/exercises"
import { exerciseLink, type ExerciseRoute } from "../data/links"
import { formatDuration } from "../engine/format"
import { buildTimeline } from "../engine/timeline"
import type { Plan } from "../engine/types"
import { BreathShape } from "../ui/BreathShape"
import { Choices } from "../ui/Choices"
import { Heading } from "../ui/Heading"
import { Link } from "../ui/Link"
import { SafetyNote } from "../ui/Safety"
import { STRONG_WARNING_ID, StrongWarning } from "../ui/StrongWarning"

const goalOptions: { value: Goal | "all"; label: string }[] = [
  { value: "all", label: "All" },
  ...goals.map((goal) => ({ value: goal, label: goal[0].toUpperCase() + goal.slice(1) })),
]

function ExerciseCard({ exercise, custom }: { exercise: Exercise; custom?: CustomExercise }) {
  return (
    <li>
      <Link className="card" to={exerciseLink({ exercise, custom })}>
        <h3>{exercise.name}</h3>
        <span className="timing">{exercise.timing}</span>
        <BreathShape pacing={exercise.pacing} />
        <p>{exercise.summary}</p>
        {exercise.strongWarning && <span className="tag">Read the warning first</span>}
      </Link>
    </li>
  )
}

interface Props {
  customExercises: CustomExercise[]
  goal?: Goal
  onGoal: (goal?: Goal) => void
  badLink?: boolean
  /** The exercise of the last session, or the one for beginners. */
  quick: { route: ExerciseRoute; plan: Plan; again: boolean }
  onStart: () => void
}

export function HomeView({ customExercises, goal, onGoal, badLink, quick, onStart }: Props) {
  const shown = exercises.filter((exercise) => !goal || exercise.goals.includes(goal))
  const { exercise } = quick.route
  const minutes = formatDuration(buildTimeline(exercise.pacing, quick.plan).total / 1000)

  return (
    <main>
      {badLink && (
        <p className="note" role="status">
          That link does not match an exercise. Choose one here.
        </p>
      )}
      <div className="intro">
        <Heading focus={false}>Guided breathing exercises</Heading>
        <p>Follow the circle, or close your eyes and follow the sound of a slow breath.</p>
      </div>

      <section className="panel quick" aria-labelledby="quick-title">
        <div>
          <h2 id="quick-title">{quick.again ? "Do your last exercise again" : "New here? Start with this one"}</h2>
          <p>
            <Link to={exerciseLink(quick.route, quick.plan)}>{exercise.name}</Link>, {minutes}
          </p>
        </div>
        {exercise.strongWarning && <StrongWarning text={exercise.strongWarning} />}
        <button
          className="button primary"
          onClick={onStart}
          aria-describedby={exercise.strongWarning ? STRONG_WARNING_ID : undefined}
        >
          Start
        </button>
      </section>

      <section aria-labelledby="exercises-title">
        <div className="section-title">
          <h2 id="exercises-title">All exercises</h2>
          <span aria-live="polite">
            {shown.length}
            <span className="sr-only"> shown</span>
          </span>
        </div>
        <Choices
          legend="What do you want?"
          hideLegend
          options={goalOptions}
          value={goal ?? "all"}
          onChange={(value) => onGoal(value === "all" ? undefined : value)}
        />
        <ul className="cards">
          {shown.map((item) => (
            <ExerciseCard key={item.id} exercise={item} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="custom-title">
        <div className="section-title">
          <h2 id="custom-title">Your exercises</h2>
          <span>{customExercises.length}</span>
        </div>
        {customExercises.length > 0 && (
          <ul className="cards">
            {customExercises.map((custom) => (
              <ExerciseCard key={custom.name + customTiming(custom)} exercise={customToExercise(custom)} custom={custom} />
            ))}
          </ul>
        )}
        <Link className="button" to="?view=new">
          Make an exercise
        </Link>
      </section>

      <SafetyNote />
    </main>
  )
}
