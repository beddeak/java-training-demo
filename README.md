# Java Forge — Java practice with AI-assisted debugging

Java Forge helps beginners learn to debug Java. A learner submits code, sees exactly which tests failed, and gets a hint about what to inspect before trying again.

**Try the demo.** Download [`index.html`](index.html) using GitHub’s download button, then open it in your browser. It needs no installation or login. The demo replays real JDK 25 test results with scripted AI hints and reviews. Live Grok integration is planned.

## See one exercise

In **Average Score**, the sample returns `1.0` for `[1, 2]`, where the expected result is `1.5`. The hint asks what happens when Java divides two `int` values before converting the result to a `double`. After loading the fixed sample, the demo shows all **5 of 5** tests passing. [See the recorded test results](samples/results.json)

## How I plan to use Grok

I plan to send the exercise prompt, the learner’s code, and the visible compiler error or failing test output to Grok. It will give the learner one hint grounded in that evidence, without revealing the finished solution. The test runner will still determine whether the submission passes.

I’ll start with the three exercises in this demo and check whether each hint identifies the right issue, suggests an actionable next step, and avoids giving away the answer.

## Demo walkthrough

Each problem walks through five steps:

1. Submit the sample attempt.
2. Read the failing tests: input, expected and actual output.
3. Ask for an AI hint (simulated).
4. Resubmit the fixed sample. Changed lines are marked in the editor.
5. Pass, then read the AI review (simulated) and the explanation.

| Problem | Level | Concept | Attempt | Fixed |
|---|---|---|---|---|
| Average Score | Easy | Integer division | 2 of 5 pass | 5 of 5 pass |
| Count a Word | Easy | `==` vs `equals` on strings | 1 of 5 pass | 5 of 5 pass |
| Second Largest Value | Medium | Edge cases, not modifying input | 2 of 6 pass | 6 of 6 pass |

## Where the test results come from

Every sample in `samples/` is real Java. `scripts/verify.mjs` compiles and runs each attempt and fixed sample against its tests on JDK 25 and records the output in `samples/results.json`. The page shows those recorded results, so an error such as `java.lang.ArithmeticException: / by zero` is exactly what the JDK printed.

## Security

- No dependencies: no npm packages, CDN scripts or web fonts.
- No network requests, cookies or browser storage.
- A hash-based Content Security Policy allows only the page's own inline script and styles. It is set by a `<meta>` tag in `index.html` and by `_headers` on hosts that read it, such as Netlify and Cloudflare Pages.

## Rebuild

Requires Node.js 22.2 or later and JDK 25.

```
npm run verify   # run the Java samples and write samples/results.json
npm run build    # write index.html, _headers, robots.txt and dist/
npm run serve    # preview at http://127.0.0.1:4173/
npm run check    # click through every problem in headless Edge or Chrome
```

## Layout

```
index.html          built demo page (what GitHub Pages serves)
src/content.mjs     problem text, hints, reviews and explanations
src/template.html   page markup, styles and script
samples/            Java samples, test harnesses and recorded results
scripts/            verify, build, serve and check
```
