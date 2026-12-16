import type { Pacing } from "../engine/types"
import { sources, type SourceId } from "./sources"

export const goals = ["calm", "focus", "sleep", "energy"] as const
export type Goal = (typeof goals)[number]

/**
 * A breathing exercise. To add one, add an object to `exercises` below.
 * tests/exercises.test.ts checks the rules that the types cannot express.
 */
export interface Exercise {
  /** Used in links and in saved data. Do not change it after a release. */
  id: string
  name: string
  goals: Goal[]
  /** Short form of the timing, such as "4-7-8". */
  timing: string
  /** One sentence for the card. */
  summary: string
  pacing: Pacing
  /** Length in minutes when the person has not chosen one. Rounds pacing ignores it. */
  defaultMinutes: number
  about: string
  /** Steps in the imperative, one action each. */
  howTo: string[]
  feels: string
  /** Who should avoid the exercise or ask a doctor first. */
  avoid: string
  /** What studies show, with limits. Each claim needs a source in `sourceIds`. */
  evidence: string
  sourceIds: SourceId[]
  /** Set this for fast breathing or long holds. It shows next to the Start button. */
  strongWarning?: string
}

const AVOID_HOLDS =
  "Ask a doctor first if you are pregnant, or if you have a heart, lung or seizure condition or high blood pressure. Shorten the counts or leave out the holds if you have to strain."
const AVOID_SLOW =
  "Most healthy people can do this. Ask a doctor first if you are pregnant, or if you have a heart, lung or seizure condition. Stop if attention to your breath makes you more anxious."

export const exercises: Exercise[] = [
  {
    id: "belly",
    name: "Belly breathing",
    goals: ["calm", "sleep"],
    timing: "4-6",
    summary: "Slow breaths low in the body. Start here if you are new to breathwork.",
    pacing: {
      type: "cycle",
      steps: [
        { phase: "in", seconds: 4 },
        { phase: "out", seconds: 6 },
      ],
    },
    defaultMinutes: 5,
    about:
      "Also called diaphragmatic breathing. You let the belly move and keep the chest quiet. The pace is six breaths a minute, and the exhale is longer than the inhale.",
    howTo: [
      "Sit, or lie on your back with your knees bent.",
      "Put one hand on your chest and one on your belly.",
      "Breathe in through your nose. Let the lower hand rise.",
      "Breathe out slowly through your nose or mouth. Let the lower hand fall.",
      "Keep the breath soft. A smaller breath is better than a forced one.",
    ],
    feels: "Plain and steady. Your shoulders drop, and the pace becomes easier after a minute or two.",
    avoid: AVOID_SLOW,
    evidence:
      "The US health agency NCCIH says that early evidence suggests this kind of breathing may help reduce stress. It also cites a review of 17 studies in which slow breathing lowered blood pressure by a modest amount.",
    sourceIds: ["nccih", "nhs"],
  },
  {
    id: "sigh",
    name: "Cyclic sighing",
    goals: ["calm"],
    timing: "3+1-7",
    summary: "Two inhales through the nose, then one long exhale.",
    pacing: {
      type: "cycle",
      steps: [
        { phase: "in", seconds: 3 },
        { phase: "sip", seconds: 1 },
        { phase: "out", seconds: 7 },
      ],
    },
    defaultMinutes: 5,
    about:
      "You breathe in, take a short second sip of air, then let it all go slowly. Most people sigh like this now and then without a thought. Here you repeat it on purpose.",
    howTo: [
      "Sit or lie down.",
      "Breathe in through your nose until your lungs feel almost full.",
      "Take a second, shorter sip of air through your nose.",
      "Breathe out slowly through your mouth until the air is gone.",
      "Breathe only through your nose if you prefer.",
    ],
    feels: "Like a long sigh of relief. The second sip can feel odd for the first few breaths.",
    avoid: AVOID_SLOW,
    evidence:
      "In one 2023 trial, people did five minutes a day for a month. Cyclic sighing improved mood more than mindfulness meditation did. The trial gave no exact counts. The counts here are ours.",
    sourceIds: ["balban"],
  },
  {
    id: "box",
    name: "Box breathing",
    goals: ["focus", "calm"],
    timing: "4-4-4-4",
    summary: "Four equal sides: in, hold, out, hold.",
    pacing: {
      type: "cycle",
      steps: [
        { phase: "in", seconds: 4 },
        { phase: "hold-full", seconds: 4 },
        { phase: "out", seconds: 4 },
        { phase: "hold-empty", seconds: 4 },
      ],
    },
    defaultMinutes: 5,
    about:
      "Also called square breathing. Each part has the same length, so the count is easy to keep. The count gives your attention something to hold on to.",
    howTo: [
      "Sit upright with your shoulders loose.",
      "Breathe in through your nose for 4.",
      "Hold for 4. Keep your throat and face relaxed.",
      "Breathe out for 4.",
      "Wait for 4 with your lungs empty, then start again.",
    ],
    feels: "Even and orderly. The hold after the exhale is the hard part at first.",
    avoid: AVOID_HOLDS,
    evidence:
      "A 2026 review found eight trials. Several showed short-term benefits for stress, anxiety or mood, but the results were mixed. In a direct comparison, six breaths a minute raised heart rate variability more than box breathing did.",
    sourceIds: ["boxReview", "comparison"],
  },
  {
    id: "coherent",
    name: "Coherent breathing",
    goals: ["focus", "calm"],
    timing: "5.5-5.5",
    summary: "Equal, slow breaths with no holds, about 5.5 a minute.",
    pacing: {
      type: "cycle",
      steps: [
        { phase: "in", seconds: 5.5 },
        { phase: "out", seconds: 5.5 },
      ],
    },
    defaultMinutes: 10,
    about:
      "Also called resonant breathing. At this pace your heart rate rises and falls in step with your breath. The inhale and the exhale have the same length.",
    howTo: [
      "Sit or lie down.",
      "Breathe in through your nose for 5.5 seconds.",
      "Breathe out through your nose for 5.5 seconds.",
      "Make each turn smooth, with no pause.",
      "Keep each breath light. Slow does not mean deep.",
    ],
    feels: "Smooth, like a slow swing. Your mind may wander. Come back to the next breath.",
    avoid: AVOID_SLOW,
    evidence:
      "A review of 223 studies found that slow breathing raises heart rate variability. The effect on how people feel is less clear. In a trial with 400 people, this pace did not reduce stress more than a placebo pace of 12 breaths a minute. Both groups improved.",
    sourceIds: ["laborde", "coherentTrial"],
  },
  {
    id: "nostril",
    name: "Alternate nostril",
    goals: ["focus", "calm"],
    timing: "4-6, sides",
    summary: "Breathe through one nostril at a time and change sides.",
    pacing: {
      type: "cycle",
      steps: [
        { phase: "in", seconds: 4, note: "Left nostril" },
        { phase: "out", seconds: 6, note: "Right nostril" },
        { phase: "in", seconds: 4, note: "Right nostril" },
        { phase: "out", seconds: 6, note: "Left nostril" },
      ],
    },
    defaultMinutes: 5,
    about:
      "A yoga practice, also called nadi shodhana. You close one nostril with a finger and change sides after each inhale. This version has no holds. The guide shows which side is open.",
    howTo: [
      "Sit upright. Rest your right thumb by your right nostril and your ring finger by your left.",
      "Close the right side. Breathe in through the left.",
      "Close the left side. Breathe out through the right.",
      "Breathe in through the right.",
      "Close the right side. Breathe out through the left. That is one full cycle.",
    ],
    feels: "Busy at first, then absorbing. One side is often more open than the other.",
    avoid: "Skip it if your nose is blocked. " + AVOID_SLOW,
    evidence:
      "A 2024 review pooled six trials and found lower blood pressure after this practice. The results varied a lot between trials, so treat the number with care. It does not replace treatment.",
    sourceIds: ["nostrilReview"],
  },
  {
    id: "ocean",
    name: "Ocean breath",
    goals: ["focus"],
    timing: "5-5",
    summary: "Slow nose breathing with a soft sound in the throat.",
    pacing: {
      type: "cycle",
      steps: [
        { phase: "in", seconds: 5 },
        { phase: "out", seconds: 5 },
      ],
    },
    defaultMinutes: 5,
    about:
      "Known in yoga as ujjayi. You narrow the back of the throat a little, so the breath makes a quiet sound. The sound tells you if the breath is even.",
    howTo: [
      "Sit upright, or use it during slow yoga.",
      "Open your mouth and breathe out as if to fog a mirror. Notice the shape of your throat.",
      "Close your mouth and keep that shape.",
      "Breathe in and out through your nose with the same soft sound.",
      "Ease off if your throat feels tight or dry.",
    ],
    feels: "Warm and steady, with a sound like distant waves.",
    avoid: AVOID_SLOW,
    evidence:
      "We found no good review of this technique on its own. It is a form of slow breathing, and slow breathing raises heart rate variability.",
    sourceIds: ["laborde"],
  },
  {
    id: "478",
    name: "4-7-8 breathing",
    goals: ["sleep", "calm"],
    timing: "4-7-8",
    summary: "A short inhale, a longer hold and a long exhale.",
    pacing: {
      type: "cycle",
      steps: [
        { phase: "in", seconds: 4 },
        { phase: "hold-full", seconds: 7 },
        { phase: "out", seconds: 8 },
      ],
    },
    defaultMinutes: 2,
    about:
      "A popular exercise before bed. One breath takes 19 seconds, so the pace is about three breaths a minute. Keep it short until you are used to the hold.",
    howTo: [
      "Sit or lie down. Let the tip of your tongue rest behind your upper front teeth.",
      "Breathe in quietly through your nose for 4.",
      "Hold for 7 without strain.",
      "Breathe out through your mouth for 8.",
      "Change to slow exhale if the hold is too long.",
    ],
    feels: "Heavy and slow. You may feel a little short of air before the exhale. Stop if it is unpleasant.",
    avoid: AVOID_HOLDS,
    evidence:
      "In a study of 84 students, it raised heart rate variability less than six breaths a minute did, and it did not change mood. NCCIH says that relaxation techniques alone do not look especially promising for sleep. Use it as a quiet routine before bed, not as a treatment.",
    sourceIds: ["comparison", "nccih"],
  },
  {
    id: "slow-exhale",
    name: "Slow exhale",
    goals: ["sleep", "calm"],
    timing: "4-8",
    summary: "The exhale is twice as long as the inhale. No holds.",
    pacing: {
      type: "cycle",
      steps: [
        { phase: "in", seconds: 4 },
        { phase: "out", seconds: 8 },
      ],
    },
    defaultMinutes: 10,
    about: "Five breaths a minute with a long, easy exhale. It works well with your eyes closed and the sound on.",
    howTo: [
      "Lie down and dim the screen.",
      "Breathe in through your nose for 4.",
      "Breathe out for 8, as if through a thin straw.",
      "Let the air leave slowly. Do not push at the end.",
      "Stop when you feel sleepy. You do not have to finish.",
    ],
    feels: "Slow and drowsy. If you run out of air early, breathe out more gently.",
    avoid: AVOID_SLOW,
    evidence:
      "Slow breathing raises heart rate variability during and after practice. The evidence for better sleep is weak.",
    sourceIds: ["laborde", "nccih"],
  },
  {
    id: "bee",
    name: "Humming breath",
    goals: ["calm", "sleep"],
    timing: "4-8, hum",
    summary: "Breathe in through the nose, then hum on the way out.",
    pacing: {
      type: "cycle",
      steps: [
        { phase: "in", seconds: 4 },
        { phase: "out", seconds: 8, note: "Hum" },
      ],
    },
    defaultMinutes: 3,
    about: "Known in yoga as bhramari, or bee breath. The hum slows the exhale, and you can feel it in your face and chest.",
    howTo: [
      "Sit in a place where you can make a sound.",
      "Breathe in through your nose for 4.",
      "Close your lips and hum one low, soft note for 8.",
      "Notice where you feel the vibration.",
      "Cover your ears with your hands if you want to hear it more.",
    ],
    feels: "A buzz in the lips, nose and chest. It can feel silly at first.",
    avoid: AVOID_SLOW,
    evidence:
      "The evidence is thin. A 2018 review found six small studies. None was a randomised trial, and the quality was very low.",
    sourceIds: ["beeReview"],
  },
  {
    id: "rounds",
    name: "Fast breathing with holds",
    goals: ["energy"],
    timing: "30 fast, hold",
    summary: "Rounds of 30 deep, quick breaths, each followed by a hold with empty lungs.",
    pacing: {
      type: "rounds",
      breathsPerRound: 30,
      breath: [
        { phase: "in", seconds: 1.5 },
        { phase: "out", seconds: 1.5 },
      ],
      hold: { defaultSeconds: 15, options: [15, 30, 45, 60] },
      after: [
        { phase: "in", seconds: 3, note: "One deep breath" },
        { phase: "hold-full", seconds: 15 },
        { phase: "out", seconds: 4, note: "Let go" },
        { phase: "rest", seconds: 10, note: "Breathe normally" },
      ],
      defaultRounds: 3,
      maxRounds: 4,
    },
    defaultMinutes: 8,
    about:
      "Also known as cyclic hyperventilation. The Wim Hof Method uses a similar exercise. Fast breathing removes carbon dioxide from your blood. That weakens the urge to breathe, so you can pass out without warning.",
    howTo: [
      "Sit on the floor or lie down, away from water and anything hard.",
      "Breathe in fully through your nose or mouth.",
      "Let the breath fall out. Do not push it.",
      "After 30 breaths, breathe out and wait with empty lungs.",
      "Breathe in as soon as you need to. Press “Breathe in now” to end the hold early.",
      "Hold the recovery breath for 15 seconds, then let go.",
    ],
    feels: "Tingling, light-headedness and a feeling of warmth or cold are common. Strong emotions can come up. Stop if you do not like it.",
    avoid:
      "Do not do this if you are pregnant or have epilepsy. Do not do it if you have a heart or lung condition, high blood pressure, or a history of fainting or panic attacks, unless your doctor agrees.",
    evidence:
      "In a trial with 200 healthy young adults, three weeks of this type of breathing was no better than a placebo version for stress, anxiety or mood. People choose it for the strong short-term sensation.",
    sourceIds: ["fastTrial", "fastReview", "wimHofSafety", "blackout"],
    strongWarning:
      "You can faint during this exercise. Sit or lie down on a soft surface. Never do it in or near water, in the bath, while you drive, or while you stand.",
  },
  {
    id: "kapalabhati",
    name: "Kapalabhati",
    goals: ["energy"],
    timing: "30 pumps, rest",
    summary: "Short, sharp exhales from the belly, in rounds with a rest.",
    pacing: {
      type: "rounds",
      breathsPerRound: 30,
      breath: [
        { phase: "out", seconds: 0.4 },
        { phase: "in", seconds: 0.8 },
      ],
      after: [{ phase: "rest", seconds: 30, note: "Breathe normally" }],
      defaultRounds: 3,
      maxRounds: 5,
    },
    defaultMinutes: 3,
    about:
      "A yoga practice, sometimes called skull-shining breath. The exhale is active and the inhale happens by itself. It is best to learn it from a teacher.",
    howTo: [
      "Sit upright and breathe in.",
      "Pull your lower belly in quickly, so that a short burst of air leaves your nose.",
      "Relax your belly and let the air come back in.",
      "Follow the pace, about 50 breaths a minute. Use less force if you get tired.",
      "Breathe normally in the rest between rounds.",
    ],
    feels: "Warm and alert, with some work in the belly. Slow down if you feel dizzy.",
    avoid:
      "Do not do this if you are pregnant, have epilepsy, have had a collapsed lung, or have had recent surgery. Ask a doctor first if you have a heart or lung condition, high blood pressure or a hernia.",
    evidence:
      "We found no strong evidence that it raises energy. There is one published case of a collapsed lung in a healthy woman after this exercise. That is rare, but it is a good reason not to force it.",
    sourceIds: ["kapalabhatiCase"],
    strongWarning:
      "Fast, forceful breathing can make you dizzy or faint. Sit down. Never do it in or near water or while you drive. Stop at once if you feel chest pain.",
  },
]

export const findExercise = (id: string) => exercises.find((exercise) => exercise.id === id)
export const sourcesFor = (exercise: Exercise) => exercise.sourceIds.map((id) => sources[id])
