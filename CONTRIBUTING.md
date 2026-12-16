# Contributing

Fixes, new exercises and clearer text are welcome. For a large change, open an issue first.

## Setup

You need Node.js 22.12 or later.

```sh
npm install
npm run dev
```

## Before you open a pull request

1. Run `npm run check`. GitHub runs the same checks.
2. Add a test if you change the engine, the stored data or the links.
3. If you change a page, look at it at 390 px and 1280 px, in both themes, and use it with the keyboard.

## Propose an exercise

The README explains [where to add it](README.md#add-or-change-an-exercise). In the pull request, include:

- where the exercise comes from and how it differs from the ones in the list
- a source for each health claim: a review, a trial or a health body, not a blog or a product page
- the limits of that evidence, such as a small or weak study
- who should avoid the exercise

Write in short, plain sentences. Do not claim that an exercise treats or cures a condition. Do not change the `id` of an exercise, because links and saved history use it.

## Out of scope

- Accounts, servers, analytics and ads
- Anything that sends data out of the browser
- Medical advice or treatment plans
- Audio or images without a clear license that allows redistribution
