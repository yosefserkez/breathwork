import { sources } from "../data/sources"
import { Heading } from "../ui/Heading"
import { Link } from "../ui/Link"
import { SafetyNote } from "../ui/Safety"
import { SourceList } from "../ui/SourceList"

export function AboutView() {
  return (
    <main>
      <div className="prose">
        <Heading>About Breathwork</Heading>
        <p>Breathwork paces your breath. You choose an exercise and a length, and it tells you when to breathe in, hold and breathe out.</p>

        <h2>How to follow a session</h2>
        <ul>
          <li>By sight: the circle grows when you breathe in and shrinks when you breathe out. The ring shows your place in the cycle.</li>
          <li>By sound: you hear a slow breath in and a slow breath out. A hold is silent. You can also turn on a voice.</li>
          <li>By touch: some phones can vibrate at each step.</li>
        </ul>
        <p>
          Change the sound, the countdown and the colors in <Link to="?view=settings">Settings</Link>.
        </p>

        <h2>What to expect</h2>
        <p>
          A 2023 review of 12 trials with 785 adults found that breathwork lowered self-reported stress by a small to
          medium amount. The authors ask for caution, because most of the trials had a moderate risk of bias. Some people
          feel more anxious during relaxation exercises. If that happens to you, stop.
        </p>
        <SourceList items={[sources.metaAnalysis, sources.nccih]} />

        <SafetyNote />

        <h2>Privacy</h2>
        <p>
          Your settings, exercises and history stay in this browser. There is no account and no tracking. After the first
          visit, the site also works offline.
        </p>

        <h2>Source code</h2>
        <p>
          Breathwork is open source under the MIT License. You can read the code, report a problem or suggest an exercise{" "}
          <a href="https://github.com/yosefserkez/breathwork" target="_blank" rel="noopener noreferrer">
            on GitHub
          </a>
          .
        </p>
      </div>
      <div>
        <Link className="button primary" to="">
          Choose an exercise
        </Link>
      </div>
    </main>
  )
}
