# Pass the Class

Grade and GPA calculators for university students, at **[ptc.aprameyansr.me](https://ptc.aprameyansr.me)**.

![The Pass the Class home page](docs/home.webp)

- **[Grade calculator](https://ptc.aprameyansr.me/grade):** your course grade from weighted CIA, mid sem, lab and
  assignment marks, and what the remaining assessments need for the grade you want.
- **[GPA calculator](https://ptc.aprameyansr.me/gpa):** your semester GPA, and the easiest grade combinations that get
  your CGPA to a target.

Everything runs in the browser. Nothing you type is sent anywhere; tables are saved in `localStorage` on your device.

| Grade calculator                                                               | GPA planner (dark mode)                                       |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| ![Grade calculator showing what the end sem needs](docs/grade-calculator.webp) | ![GPA planner suggesting grade plans](docs/gpa-planner.webp) |

## Features

- Live results as you type, with clear messages for anything that doesn't add up.
- Course presets (Theory, Theory + Lab, Theory + Assignment) that fill in the assessments, weights and totals.
- What every grade from O to P needs on the rest of the course, and the marks to aim for on each remaining paper.
- A CGPA planner that finds the easiest grade combinations for your target, and respects grades a course can't give.
- Spreadsheet-style keyboard navigation, light and dark themes, and a layout built for phones.

## How the numbers are worked out

The maths lives in `lib/` as plain functions with no UI. Every rule below has tests in `lib/__tests__/`.

### Grade scale

| Grade | Percentage  | Grade points |
| ----- | ----------- | ------------ |
| O     | 91 to 100   | 10           |
| A+    | 81 to 90.99 | 9            |
| A     | 71 to 80.99 | 8            |
| B+    | 61 to 70.99 | 7            |
| B     | 51 to 60.99 | 6            |
| P     | 41 to 50.99 | 5            |
| F     | below 41    | 0            |

Boundaries are strict: an O needs 91.00 or more, so 90.99% is an A+. Floating-point noise is removed before comparing,
so a score that is 91 on paper is never graded as 90.99999….

### Grade calculator (`lib/grade.ts`)

Each assessment has marks scored, what it's out of, and a weight (its share of the final grade, in %).

- **Contribution** of one assessment = scored ÷ out of × weight.
- **Grade so far** = sum of contributions ÷ sum of graded weights × 100: the weighted average of what has been graded.
  In "My grade so far" mode the weights must total 100%; assessments without marks yet simply don't count yet.
- **Needed on the rest**, for a target grade starting at T% = (T − sum of contributions) ÷ (100 − graded weight) × 100.
  This is the average percentage needed across everything not graded yet. It's rounded **up** to 2 decimals, so
  scoring the figure shown is always enough. When a remaining assessment has an "out of", the marks needed on it are
  shown too, also rounded up.
- If even 0 on everything left reaches the target, it shows as **secured**. If more than 100% would be needed, it's
  **out of reach**, along with the best grade still possible.
- Grades are shown rounded **down** to 2 decimals, so a grade is never shown higher than it is (90.996% shows as
  90.99%, an A+).

Course presets (`lib/presets.ts`) fill in each assessment's weight and, where it's fixed, what it's out of. Blank "out
of" cells are left for the student, because they vary by course.

| Course type         | CIA 1            | CIA 2       | Assignment | Lab | Mid sem    | End sem     |
| ------------------- | ---------------- | ----------- | ---------- | --- | ---------- | ----------- |
| Theory              | 10%, of 20       | 10%, of 20  |            |     | 30%, of 50 | 50%, of 100 |
| Theory + Lab        | 5%               | 5%          |            | 40% | 20%, of 50 | 30%, of 100 |
| Theory + Assignment | 7.5%, of 20      | 7.5%, of 20 | 5%         |     | 30%, of 50 | 50%, of 100 |
| Custom              | three empty rows |             |            |     |            |             |

In "What I need" mode the End sem row is left out, because the remaining weight is what the requirement is worked out
for. Renaming, reweighting, adding or removing a row switches the course type to Custom.

### GPA calculator (`lib/gpa.ts`)

- **GPA** = sum of (credits × grade points) ÷ sum of credits. An F counts its credits at 0 points.
- **Average needed** for a target CGPA T, given a current CGPA over C completed credits and this semester's courses
  worth F credits: (T × (C + F) − CGPA × C) ÷ F, rounded up to 2 decimals.
- **Grade plans** list up to five ways to reach the target, easiest first: fewer O grades always wins, then fewer A+,
  then fewer A, B+ and B. Each course can be limited to the grades it could realistically get, and plans never include
  an F. Only plans that waste no effort are shown: in every plan, dropping any one course by one grade would miss the
  target.
- The plan search is exact, not a sample: a k-best dynamic program over integer credit units, whose state is (points
  so far, smallest one-step drop so far). It's checked against a brute-force search on 3,000 random semesters, and
  takes under a quarter of a second for 20 courses.
- GPAs and CGPAs are shown rounded **down** to 2 decimals.

## Keyboard

Everything works from the keyboard. Press <kbd>?</kbd> on either calculator for the full list.

- The tables work like a spreadsheet. Arrow keys move between cells, including the grade dropdowns, grade chips and
  remove buttons. Arriving in a cell selects its contents, so typing replaces them. Inside text you're editing,
  <kbd>←</kbd> and <kbd>→</kbd> move the cursor until it reaches the edge.
- <kbd>Enter</kbd> moves down a row. On the last row it moves along the row, then adds a new row.
- <kbd>Alt</kbd>+<kbd>N</kbd> adds a row, <kbd>Alt</kbd>+<kbd>Backspace</kbd> removes the current one,
  <kbd>Alt</kbd>+<kbd>M</kbd> switches mode, and <kbd>Alt</kbd>+<kbd>Z</kbd> undoes a clear.

## Run it locally

You need Node 22 or later and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

| Command          | What it does                            |
| ---------------- | --------------------------------------- |
| `pnpm dev`       | Development server                      |
| `pnpm test`      | Maths tests (Vitest)                    |
| `pnpm lint`      | ESLint                                  |
| `pnpm typecheck` | TypeScript                              |
| `pnpm build`     | Production build                        |
| `pnpm check`     | All of the above, the same checks as CI |

Copy `.env.example` to `.env.local` to override the site URL or set the GitHub link locally.

## Deploying on Vercel

1. Push the repository to GitHub and import it in Vercel. Vercel detects Next.js and pnpm, so no build settings need
   changing.
2. In the project's **Settings → Domains**, add `ptc.aprameyansr.me`, then create the DNS record Vercel shows (a
   `CNAME` to `cname.vercel-dns.com`).
3. Every push to `main` deploys to production. Preview deployments get a `robots.txt` that keeps them out of search
   results.

GitHub Actions (`.github/workflows/ci.yml`) runs lint, typecheck, tests and a build on every push and pull request.

## Project layout

```
app/                 routes: / (home), /grade, /gpa, /license, 404, robots.txt, sitemap.xml, icons, share images
components/          the two calculators and the shared interface pieces
lib/grade.ts         grade maths
lib/gpa.ts           GPA maths and the plan search
lib/presets.ts       course presets
lib/site.ts          site name, URL and the GitHub link
lib/__tests__/       tests for all of the maths
docs/                screenshots for this README
```

## Credits

- Icons: [Kubai Icons](https://icons.kubai.design/) (MIT)
- Typeface: [Epilogue](https://fonts.google.com/specimen/Epilogue) (SIL Open Font License 1.1)
- Animation: [Motion](https://motion.dev/) (MIT)
- Framework: [Next.js](https://nextjs.org/) and [React](https://react.dev/) (MIT)

## License

Copyright © 2026 Aprameyan.

Pass the Class is free software: you can redistribute it and/or modify it under the terms of the
[GNU Affero General Public License v3.0](LICENSE.md), as published by the Free Software Foundation.

In plain words: you may use, study, share and change this code. If you share a changed version, or run one as a
website that other people use, you must publish its complete source code under the same license and keep this
copyright notice. It comes with no warranty. The [license page](https://ptc.aprameyansr.me/license) on the site says
the same.
