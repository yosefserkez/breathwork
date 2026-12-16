import { describe, expect, it } from "vitest"
import { parseRoute, exerciseLink } from "../src/data/links"
import { defaultPlan, validPlan } from "../src/data/plans"
import { findExercise, exercises } from "../src/data/exercises"
import type { Plan } from "../src/engine/types"

const open = (search: string) => {
  const route = parseRoute(search)
  if (route.view !== "exercise") throw new Error(`${search} opened ${route.view}`)
  return route
}

describe("links", () => {
  it("gives back the exercise and the length", () => {
    for (const exercise of exercises) {
      const plan = defaultPlan(exercise)
      expect(open(exerciseLink({ exercise }, plan))).toEqual({ view: "exercise", exercise, plan })
    }
  })

  it("gives back a custom exercise", () => {
    const { custom, exercise } = open("?exercise=custom&s=4-2.5-6-0&name=Evening %26 rest")
    expect(custom).toEqual({ name: "Evening & rest", in: 4, holdFull: 2.5, out: 6, holdEmpty: 0 })
    const plan: Plan = { unit: "breaths", value: 12 }
    expect(open(exerciseLink({ exercise, custom }, plan))).toMatchObject({ custom, plan })
  })

  it.each(["?exercise=nope", "?exercise=custom", "?exercise=custom&s=4-2-6", "?exercise=custom&s=0-0-0-0", "?exercise=custom&s=4-x-6-0", "?exercise=custom&s=4--6-0", "?exercise=custom&s=4-999-6-0"])(
    "shows the first view for %s",
    (search) => expect(parseRoute(search)).toEqual({ view: "home", badLink: true }),
  )

  it.each(["min=abc", "min=-5", "min=1e9", "breaths=2.5", "rounds=3"])("uses the default length for %s", (query) => {
    expect(open(`?exercise=box&${query}`).plan).toEqual({ unit: "minutes", value: 5 })
  })
})

it("replaces a stored plan that does not fit the exercise", () => {
  const rounds = findExercise("rounds")!
  for (const bad of [undefined, null, 3, { unit: "minutes", value: 5 }, { unit: "rounds", value: 50 }]) {
    expect(validPlan(rounds, bad)).toEqual(defaultPlan(rounds))
  }
  expect(validPlan(rounds, { unit: "rounds", value: 2, holdSeconds: 17 })).toEqual({ unit: "rounds", value: 2, holdSeconds: 15 })
})
