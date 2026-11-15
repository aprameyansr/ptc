@AGENTS.md

# Pass the Class

Grade and GPA calculators for students, at ptc.aprameyansr.me: home `/`, `/grade`, `/gpa` and `/license`.

## Rules

- **The maths must stay right.** Any change to `lib/grade.ts`, `lib/gpa.ts`, `lib/numbers.ts` or `lib/presets.ts`
  comes with a test in `lib/__tests__/`, and `pnpm test` passes before the change is done. Keep the brute-force
  cross-check in `gpa.test.ts` passing.
- **Keep README.md current.** When a formula, rounding rule, preset, keyboard shortcut, command, environment variable
  or deployment step changes, update the matching README section in the same change.
- Use pnpm, never npm or yarn.
- Never deploy from here and never run the Vercel CLI. Pushing to `main` on GitHub deploys production.
- Every colour, font and spacing value goes through the tokens at the top of `app/globals.css`. Animate only
  `transform` and `opacity` (the mode switch's `flex-grow` is the one recorded exception), and keep the
  `prefers-reduced-motion` fallback.
- Every control works from the keyboard and has a visible focus ring; tap targets are at least 44px on phones.
- Before calling a change done: `pnpm check` (lint, typecheck, tests, build).
