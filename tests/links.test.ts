import { describe, expect, it } from "vitest"
import { parseRoute, patternLink } from "../src/data/links"
import { defaultPlan, validPlan } from "../src/data/plans"
import { findPattern, patterns } from "../src/data/patterns"
import type { Plan } from "../src/engine/types"

const open = (search: string) => {
  const route = parseRoute(search)
  if (route.view !== "pattern") throw new Error(`${search} opened ${route.view}`)
  return route
}

describe("links", () => {
  it("gives back the pattern and the length", () => {
    for (const pattern of patterns) {
      const plan = defaultPlan(pattern)
      expect(open(patternLink({ pattern }, plan))).toEqual({ view: "pattern", pattern, plan })
    }
  })

  it("gives back a custom pattern", () => {
    const { custom, pattern } = open("?p=custom&s=4-2.5-6-0&name=Evening %26 rest")
    expect(custom).toEqual({ name: "Evening & rest", in: 4, holdFull: 2.5, out: 6, holdEmpty: 0 })
    const plan: Plan = { unit: "breaths", value: 12 }
    expect(open(patternLink({ pattern, custom }, plan))).toMatchObject({ custom, plan })
  })

  it.each(["?p=nope", "?p=custom", "?p=custom&s=4-2-6", "?p=custom&s=0-0-0-0", "?p=custom&s=4-x-6-0", "?p=custom&s=4--6-0", "?p=custom&s=4-999-6-0"])(
    "shows the first view for %s",
    (search) => expect(parseRoute(search)).toEqual({ view: "home", badLink: true }),
  )

  it.each(["min=abc", "min=-5", "min=1e9", "breaths=2.5", "rounds=3"])("uses the default length for %s", (query) => {
    expect(open(`?p=box&${query}`).plan).toEqual({ unit: "minutes", value: 5 })
  })
})

it("replaces a stored plan that does not fit the pattern", () => {
  const rounds = findPattern("rounds")!
  for (const bad of [undefined, null, 3, { unit: "minutes", value: 5 }, { unit: "rounds", value: 50 }]) {
    expect(validPlan(rounds, bad)).toEqual(defaultPlan(rounds))
  }
  expect(validPlan(rounds, { unit: "rounds", value: 2, holdSeconds: 17 })).toEqual({ unit: "rounds", value: 2, holdSeconds: 15 })
})
