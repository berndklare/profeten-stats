# Garmannstun VM-tipping

## What this is

A static React web app that visualizes statistics for **"Garmannstun
VM-tipping"**, a 12-person private league in VG's "VM-Profeten" World Cup
2026 prediction game (vglive.vg.no). "Garmannstun VM-tipping" is the
presentation name shown in the UI; the project/repo itself is called
`profeten-stats`. The tournament is over; all data is final and will not
change. This is a personal project, presentation-quality, deployed as a
static site on Vercel. **All UI text is in Norwegian.**

## Tech constraints

- **Vite + React, TypeScript.** Everything — the app under `src/` and the
  data-transform scripts under `scripts/` — is typed. **Never use `any`**;
  `noImplicitAny` and Biome's `noExplicitAny` lint rule enforce this. For
  untyped external input (e.g. `JSON.parse` results), use a single explicit
  `as SomeInterface` assertion at the boundary and flow a real type from
  there — don't declare a variable or parameter as `any`.
- **No Tailwind.** Style with **CSS Modules** as the primary approach.
- **Radix Themes** for basic UI components (buttons, nav, layout primitives,
  dark mode). It's a pre-styled layer on top of **Radix Primitives**
  (unstyled, accessibility-first). Under the hood it's plain vanilla CSS +
  CSS custom-property tokens — no CSS-in-JS, no CSS Modules of its own — so
  it doesn't collide with the project's CSS Modules; it's just another
  stylesheet import (`@radix-ui/themes/styles.css`) sitting alongside our
  `.module.css` files.
    - Radix Themes components are intentionally "closed" — not meant to be
      deeply restyled. For anything Radix Themes already covers (buttons,
      cards, nav, tooltips, etc.), prefer its own props + theme tokens
      (`<Theme accentColor radius scaling ...>`) over fighting its CSS. If a
      piece of UI needs real custom styling, drop down to raw **Radix
      Primitives** (`@radix-ui/react-*`, fully unstyled) and style it with a
      CSS Module instead.
    - Dark mode: wrap the app in `<Theme appearance={theme}>` and drive
      `theme` (`"light" | "dark"`) from the same state/localStorage toggle the
      prototype already used. Radix Themes doesn't auto-detect system
      preference — it just needs `appearance` (or a `light`/`dark` class higher
      in the tree) kept in sync with our own toggle.
- **Nivo** (`@nivo/bump`, `@nivo/bar`, `@nivo/line`, etc.) for charts —
  chosen specifically because `@nivo/bump` is built for visualizing rank
  changes over a sequence, which fits the "league table over time" feature.
  Fall back to **visx** only if a specific chart needs something Nivo's
  presets can't do.
- Deployed to **Vercel** — no server, no API routes, everything is static
  JSON bundled at build time (imported directly from `src/data/`, not
  fetched at runtime).
- Support light + dark mode.

## Navigation model — important, this replaces any earlier tab-based idea

The page is **one continuous accordion/paging experience**, not a tabbed
dashboard. Each stat lives on its own full "page" or "slide." The user moves
to the next/previous stat (next/prev controls, and ideally arrow-key or
scroll-triggered paging — use judgement on the exact interaction, but next/
previous must always be available). Additionally, a **persistent menu** (e.g.
a sidebar or a small fixed nav) lists every stat by name and lets the user
jump directly to any one of them, skipping the sequential order.

Think of it structurally like a slide deck: an ordered list of "pages," a
pager (prev/next + position indicator), and a jump-list. Keep that structure
generic in the code (an array of page definitions) since more stats will be
added later — adding a stat should mean adding one entry to that array, not
restructuring navigation.

## Scope for this phase — do not build the rest yet

**Only build the first page: the league table (ligatabell).** Every other
stat described below is documented for context and for what's coming, but
should **not** be implemented yet — stub the navigation/menu structure so
they can be added later without rework, but leave their page content as a
placeholder (or simply don't add their menu entries until they're built).

## Domain vocabulary (must get this right)

- **Fulltreffer** — the player predicted the *exact* score. Worth 3 points at
  a normal (x1) match, scaled by the multiplier at x2/x3 matches (6 / 9).
- **Riktig utfall** — the player predicted the correct outcome (home win /
  draw / away win) but not the exact score. Worth 2 points at x1, scaled to
  4 / 6 at x2 / x3. A fulltreffer *also* counts as having gotten riktig
  utfall (getting the exact score obviously means you got the outcome right
  too) — this matters for the streak stats below.
- **Multiplier (pointsMultiplier)** — some matches award x2 or x3 points
  (semifinals, final, etc. typically). Points scale linearly with baseline:
  `pointsEarned = baseline(resultType) * multiplier`, where
  `baseline = { correct: 3, partiallyCorrect: 2, incorrect: 0 }`.
- **resultType** values used throughout the data: `correct` (fulltreffer),
  `partiallyCorrect` (riktig utfall), `incorrect`.

## Data model

Two layers, both static JSON, both already generated once (ask the project
owner for the actual files — they're not checked in yet).

### Raw layer (`src/data/raw/`, optional — only needed if you want to
recompute/extend stats from first principles)

Verbatim, unmodified exports from VG's own API:

- `schedule.json` — full season schedule: `events` (keyed by matchId — status,
  scores, tournament stage, venue, etc.), `participants`, `tournaments`,
  `countries`.
- `league_9055.json` — league standings: `league` metadata + `standings[]`
  (userId, rank, totalPoints, totalCorrectPredictions, userName).
- `match_reports/{matchId}.json` × 104 — one per match: `report[]` (every
  in-game event — goals, cards, subs, VAR, commentary — each with `type`,
  `subtype`, `elapsed: {minutes, minutesPlus}`, `sortOrder`), `event`
  (participantIds), `participants`, `countries`.
- `user_predictions/{userId}.json` × 12 — one per league member:
  `userPredictions` keyed by matchId → `{data: {homeTeamScore,
  awayTeamScore}, status, result: {type, points}}`.
- `season_summary.json`, `user_points.json`, `goals.json` (derived goal
  timeline: matchId, side, minutes, minutesPlus).

### Derived layer (`src/data/`) — what the UI actually renders

Each file under `src/data/stats/` has a matching TypeScript type at
`src/types/stats/<name>.ts`, shared between the transform script that
generates it and the React code that consumes it. See the
`add-stat-transform` skill for the full recipe for adding a new stat.

- `players.json` — `[{userId, rank, userName, totalPoints,
  totalCorrectPredictions, isAdmin}]` — **this is all the first page needs.**
- `matches.json` — `[{matchId, startDate, stage, group, round, homeTeam,
  awayTeam, homeCode, awayCode, actualHomeScore, actualAwayScore,
  pointsMultiplier}]`
- `predictions.json` — long format, one row per (player, match):
  `[{userId, matchId, predictedHomeScore, predictedAwayScore,
  pointsMultiplier, pointsEarned, resultType}]`
- `stats/streaks.json` — `{fulltreffer: [...], riktigUtfall: [...]}`, each a
  per-player row with the streak length and the start/end match+date.
- `stats/matchHitRates.json` — per match: how many players got riktig utfall
  or fulltreffer, plus `everyonePredictedRiktigUtfall` /
  `nobodyPredictedRiktigUtfall` booleans.
- `stats/multiplierBenefit.json` — per player: points earned in x2/x3
  matches vs. what the same results would've earned at x1 (the "bonus").
- `stats/overtimeLosses.json` — `{summary, detail, affectedMatches}` — points
  lost when a goal in the 90th minute / 2nd-half stoppage time changed a
  match's outcome after a player already "had it right."

## Page 1 (build this now): Ligatabell (league table)

A table of all 12 players sorted by rank: rank, name, total points, total
correct predictions (`players.json` is the entire data need). Norwegian
column headers (e.g. "Plass", "Spiller", "Poeng", "Treff"). This is the first
entry in the accordion/pager and the first entry in the jump-menu.

## Stats to add later (documented now, not built yet)

1. **Longest fulltreffer streak** per player, with the start/end match.
   Missing predictions break a streak.
2. **Longest riktig-utfall streak** per player (fulltreffer counts as a hit
   here too), same streak-break rule.
3. **Matches everyone got right** vs. **matches nobody got right** (riktig
   utfall or better, across all 12 players who submitted).
4. **Multiplier benefit ranking** — who gained the most bonus points
   specifically because of x2/x3 matches (bonus = actual points − what the
   same result would've earned at x1).
5. **Overtime/stoppage-time losses** — who lost the most points because a
   goal scored at minute 90+ changed the match outcome after they already had
   it right at the "90-minute" snapshot. Full per-match detail table plus a
   per-player summary.
6. **League table over time** — how standings evolved match by match, as a
   `@nivo/bump` chart: X axis = match number/date, Y axis = rank (inverted,
   1 on top), one line per player. Needs a new derived data file: cumulative
   points and rank per player after each match, built from
   `predictions.json` + `matches.json`.

All stat tables should render **all 12 players**, not just a top-N — that was
an explicit requirement from the original request.

## Open questions to confirm with the project owner before assuming

- Whether more stats will be added later (the owner said they would) — keep
  the page-list/data layer easy to extend rather than hard-coding assumptions
  about exactly six stats.
- Player anonymization/privacy — this is real people's names and predictions;
  confirm before making the deployed site publicly discoverable if that
  matters to the owner.
- Exact paging interaction (click-only vs. scroll vs. keyboard arrows) is
  left to your judgement — just keep it consistent and don't skip the
  jump-menu.
