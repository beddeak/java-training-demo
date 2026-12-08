# Java Forge Demo

A click-through demo of Java Forge, a Java practice tool built around one loop: submit code, read the failing tests, ask an AI tutor for a hint, fix the code and pass.

This public demo replays that loop with prepared samples. **Grading and AI hints are simulated.** The page runs no code, calls no AI model, needs no login and stores nothing.

## Try it

Open `index.html` in a browser, or publish this repository with GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / `(root)`**.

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
