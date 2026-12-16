# Breathwork

Guided breathing exercises in the browser. Choose an exercise and a length, then follow a circle, the sound of a slow breath, or a voice.

[Open Breathwork](https://tools.yosefserkez.com/breathwork/)

[![The list of exercises, and a session of box breathing](docs/screenshot.png)](https://tools.yosefserkez.com/breathwork/)

## Features

- Eleven exercises for calm, focus, sleep and energy. Each page tells you how to do it, what it feels like, who should take care and what studies show.
- Sessions by time or by number of breaths. A session always ends with a full cycle.
- A soft breath sound that lasts as long as each inhale and exhale, so you can close your eyes. A voice is optional.
- Your own exercises, and links that open an exercise with a set length.
- A history of your sessions, kept in the browser.
- Keyboard control, screen reader text, a dark theme and support for reduced motion.
- Works offline after the first visit. The screen stays on during a session where the browser allows it.

This is not medical advice. Read the safety note in the app before you start.

## Quick start

You need Git and Node.js 22.12 or later.

```sh
git clone https://github.com/yosefserkez/breathwork.git
cd breathwork
npm install
npm run dev
```

Open the address that Vite prints.

| Command | Use |
| --- | --- |
| `npm run dev` | Start a local server |
| `npm run check` | Run the type check, lint, tests and build |
| `npm test` | Run the tests |
| `npm run build` | Write the site to `dist/` |
| `npm run preview` | Serve `dist/`, with the service worker |

## Project structure

| Path | Content |
| --- | --- |
| `src/data/` | Exercises, sources, custom exercises, links. No UI code. |
| `src/engine/` | Timeline and clock. No browser code. |
| `src/audio/` | Breath sound and playback |
| `src/session/` | Connects the clock to the screen, sound, vibration and wake lock |
| `src/storage/` | Settings, history and custom exercises in `localStorage` |
| `src/views/`, `src/ui/` | Pages and shared parts |
| `src/styles.css` | All styles. The shared look is in the variables at the top. |
| `src/service-worker.js` | Offline support. `vite.config.ts` fills in the file list. |

## Add or change an exercise

All exercises are in [`src/data/exercises.ts`](src/data/exercises.ts). The `Exercise` type documents each field.

1. Add an object to `exercises`. Use `type: "cycle"` for a sequence that repeats, or `type: "rounds"` for blocks of quick breaths.
2. Add a source to [`src/data/sources.ts`](src/data/sources.ts) for each health claim.
3. Set `strongWarning` for fast breathing or a hold of 15 seconds or more.
4. Run `npm test`. The tests check each exercise.

The card, the page, the link and the session all come from this object.

## How a session works

`buildTimeline` turns an exercise and a length into a flat list of steps. Each step has an exact start and end in milliseconds.

`SessionClock` gives the position in that list. The position is the current time minus the start time, so a late timer cannot change the length of a session. A pause keeps the position. If the device sleeps, the clock pauses at the last known position.

A worker calls the clock five times a second, because browsers slow down page timers in hidden tabs. Sounds are placed up to five seconds ahead on the audio clock.

## Sound

There are no audio files. [`src/audio/breathSound.ts`](src/audio/breathSound.ts) makes each breath from filtered noise, at the exact length of the step. The filters follow the measured spectrum of ["Slow Breathing Woman"](https://freesound.org/people/helenavelikaja/sounds/485402/) by helenavelikaja, a CC0 recording on Freesound. The recording itself is not in this repository.

## Tests

`npm test` covers the timeline, the clock, the breath sound, links, stored data and the exercise data. It does not need a browser.

## Deploy

`npm run build` makes a static site in `dist/`. All paths are relative, so you can host it at any address. For a fork, change the canonical and `og:` addresses in `index.html`.

The live site is built from `main` of this repository and hosted on Cloudflare. A push to `main` does not update it.

## Health sources

Each exercise page links to its sources. The full list is in [`src/data/sources.ts`](src/data/sources.ts). The main ones are:

- [Meta-analysis of breathwork and stress](https://doi.org/10.1038/s41598-022-27247-y), Scientific Reports, 2023
- [Review of slow breathing and heart rate variability](https://doi.org/10.1016/j.neubiorev.2022.104711), Neuroscience & Biobehavioral Reviews, 2022
- [Relaxation Techniques: What You Need To Know](https://www.nccih.nih.gov/health/relaxation-techniques-what-you-need-to-know), US National Center for Complementary and Integrative Health

## Privacy

There is no account, server or tracking. Settings, history and custom exercises stay in `localStorage`. A link to a custom exercise contains its name and timing. The voice option uses only voices that run on the device.

## License

The code is under the [MIT License](LICENSE). So are the icon and the images, which were made for this project. The built site includes React, which is also under the MIT License.

To contribute, read [CONTRIBUTING.md](CONTRIBUTING.md).
