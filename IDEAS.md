# Ideas backlog

A running scratchpad for stat/chart/feature ideas for Garmannstun VM-tipping,
so they don't get lost between sessions. Nothing here is scoped or committed
to — see `CLAUDE.md` for what's actually been built and the authoritative
"Stats to add later" spec (kept there, not moved here, since Claude reads
`CLAUDE.md` automatically as project instructions; this file won't be).

## Player showcase page

A new stat page: pick a player (via a dropdown, independent of the "who am I"
identity picker — browsing someone else's showcase must not change whose row
gets highlighted elsewhere) and show a set of highlight stats for them:

- Final placement (last-round rank — already available in `leagueTable.json`).
- Best placement ever held during the season (the minimum `rank` across all
  104 rows for that `userId` in `leagueTableOverTime.json` — already computed,
  no new transform needed).
- Number of matches spent in 1st place (count of rows for that `userId` with
  `rank === 1` in `leagueTableOverTime.json` — same file, also free).
- A radar chart of "something" — axes not decided yet. See Claude's proposal
  below for a concrete starting point.

## Copied from `CLAUDE.md`'s "Stats to add later"

For visibility in one place — the authoritative version with full spec
detail stays in `CLAUDE.md`. Delete a line here once it's built there.

1. Longest fulltreffer streak per player.
2. Longest riktig-utfall streak per player (fulltreffer counts as a hit too).
3. Matches everyone got right vs. matches nobody got right.
4. Multiplier benefit ranking (x2/x3 bonus points).
5. Overtime/stoppage-time losses (points lost to a 90'+ goal).
6. ~~League table over time~~ — done, shipped as "Tabell over tid".

## Open questions (also from `CLAUDE.md`)

- Player anonymization/privacy before making the deployed site publicly
  discoverable, if that matters.
- Exact paging interaction (click/scroll/keyboard) — currently keyboard +
  swipe + click, revisit if it doesn't feel right in practice.

---

## Claude-suggested ideas

Brainstormed from what's already in the data model (predictions, resultType,
multiplier, goal timing, streaks) — none of this scoped or asked for, just
options to react to.

- **Radar chart proposal for the player showcase**: per-player "profile" with
  axes like fulltreffer-rate, riktig-utfall-rate, multiplier bonus earned,
  consistency (inverse of points-per-match variance), and big-match
  performance (weighted by x2/x3 matches). Gives the showcase's radar chart
  a concrete first draft instead of an open question.
- **Rivalry / head-to-head view**: pick two players, compare how often they
  predicted the same outcome, the points gap between them over time (trivially
  sliceable from `leagueTableOverTime.json`), and who's currently "ahead" in
  their personal duel.
- **Boldest predictions**: for each match, how far a player's predicted score
  deviated from the league's consensus (mode) prediction, and whether that
  boldness paid off in points — a "contrarian score" per player.
- **Biggest single-match rank jump**: the largest one-match swing in rank for
  any player (already derivable from `leagueTableOverTime.json`'s per-match
  rank column) — a "moment of the tournament" callout, could double as an
  annotation on the existing bump chart.
- **Group stage vs. knockout split**: did some players specifically shine (or
  struggle) once the tournament left the group stage.
- **Home-favorite bias**: do players systematically predict home wins more
  than away wins/draws, and did that bias help or hurt them.
