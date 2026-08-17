import { ResponsiveBump } from "@nivo/bump";
import { Box } from "@radix-ui/themes";
import type { RosterEntry } from "../../data/roster";
import {
  getActiveAccentHex,
  getMutedNivoColors,
  getNivoColors,
} from "../../theme/nivoPalette";
import { nivoTheme } from "../../theme/nivoTheme";
import type { OverTimeStanding } from "../../types/stats/leagueTableOverTime";
import { useTheme } from "../ThemeProvider/ThemeProvider";

interface LeagueBumpChartProps {
  standings: OverTimeStanding[];
  players: RosterEntry[];
  upToMatchNumber: number;
  isActive: (userId: number) => boolean;
  ariaLabel: string;
}

interface BumpDatumPoint {
  x: number;
  y: number;
}

interface BumpSerieDatum {
  [key: string]: unknown;
  id: string;
  data: BumpDatumPoint[];
}

const MARGIN = { top: 24, right: 150, bottom: 32, left: 32 };
const RANK_TICKS = Array.from({ length: 12 }, (_, index) => index + 1);
const X_TICK_CANDIDATES = [1, 20, 40, 60, 80, 100];

/**
 * The one place bump-chart coloring/theming lives, mirroring
 * `RankedBarChart`'s role for the bar chart. `y` is fed the raw
 * (pre-computed) rank, not a value Nivo has to rank itself — Bump's own
 * `yScale` is a `scalePoint` built from the sorted set of y values with
 * `range([0, height])`, so the smallest rank (1) lands at the top
 * unaided; no inversion config needed.
 *
 * Only 8 validated categorical hues exist (dataviz skill: never invent
 * slots 9+), but there are 12 players — colors are assigned to players
 * by a stable order (ascending userId, independent of the ever-changing
 * rank) and cycled, which is safe here specifically because a bump
 * chart's y-scale is a permutation: no two players ever share a y at
 * the same x, so a repeated hue is never visually adjacent-and-ambiguous
 * the way it would be in a scatter/small-multiples layout. The `endLabel`
 * (every player's name, always on) is the real identity channel per the
 * skill's "identity is never color-alone" rule; hue is decoration on top
 * of it.
 *
 * Nivo's per-serie active/inactive line width comes from `isInteractive`
 * being on plus `defaultActiveSerieIds` (confirmed in `@nivo/bump`'s
 * source: `isInteractive && activeSerieIds.length ? active-style :
 * inactive-style : base-style` — both halves are gated by the same
 * flag, so getting a *permanent* width split requires `isInteractive`
 * to stay true). Hover itself isn't wanted, so instead of leaving real
 * hover on, the chart wrapper below sets `pointerEvents: "none"` — CSS
 * `pointer-events` is inherited, so it blocks the browser from ever
 * hit-testing Nivo's invisible per-line hover strip, meaning
 * `activeSerieIds` never moves off `defaultActiveSerieIds` and the
 * active/inactive split behaves as a static "this is you" state
 * instead of a hover state, with zero risk to the built-in animated
 * curve morphing (the visible `<path>` itself already renders with
 * `pointer-events: none` in Nivo's own markup; only the separate wide
 * hit-strip needed blocking).
 */
export function LeagueBumpChart({
  standings,
  players,
  upToMatchNumber,
  isActive,
  ariaLabel,
}: LeagueBumpChartProps) {
  const { theme } = useTheme();
  const palette = getNivoColors(theme);
  const mutedPalette = getMutedNivoColors(theme);
  const activeAccent = getActiveAccentHex();
  const activeUserIds = players
    .filter((player) => isActive(player.userId))
    .map((player) => String(player.userId));
  const hasActivePlayer = activeUserIds.length > 0;

  const displayNameByUserId = new Map(
    players.map((player) => [String(player.userId), player.displayName]),
  );

  const orderedUserIds = [...players]
    .map((player) => player.userId)
    .sort((a, b) => a - b);
  const colorByUserId = new Map(
    orderedUserIds.map((userId, index) => [
      String(userId),
      palette[index % palette.length] ?? activeAccent,
    ]),
  );
  const mutedColorByUserId = new Map(
    orderedUserIds.map((userId, index) => [
      String(userId),
      mutedPalette[index % mutedPalette.length] ?? activeAccent,
    ]),
  );

  // Draw the active identity's line last so it renders on top instead of
  // getting crossed over and visually hidden by the others.
  const drawOrderedPlayers = [...players].sort(
    (a, b) => Number(isActive(a.userId)) - Number(isActive(b.userId)),
  );

  const data: BumpSerieDatum[] = drawOrderedPlayers.map((player) => ({
    id: String(player.userId),
    data: standings
      .filter(
        (row) =>
          row.userId === player.userId && row.matchNumber <= upToMatchNumber,
      )
      .sort((a, b) => a.matchNumber - b.matchNumber)
      .map((row) => ({ x: row.matchNumber, y: row.rank })),
  }));

  const xTickValues = X_TICK_CANDIDATES.filter(
    (value) => value <= upToMatchNumber,
  );
  if (xTickValues[xTickValues.length - 1] !== upToMatchNumber) {
    xTickValues.push(upToMatchNumber);
  }

  return (
    <Box
      height="100%"
      px="2"
      pb="2"
      overflow="hidden"
      role="img"
      aria-label={ariaLabel}
      style={{ pointerEvents: "none" }}
    >
      <ResponsiveBump
        // `defaultActiveSerieIds` only seeds Nivo's internal state once,
        // on mount — it does not resync on later prop changes (confirmed
        // in `@nivo/bump`'s source: it feeds a plain `useState`). Keying
        // on the active set forces a remount whenever the signed-in
        // identity changes (a rare, deliberate action) so the seed is
        // fresh; per-match `data`/`upToMatchNumber` updates don't touch
        // this key, so the frequent animation ticks stay unaffected.
        key={activeUserIds.join(",") || "none"}
        data={data}
        margin={MARGIN}
        interpolation="smooth"
        colors={(serie) => {
          if (isActive(Number(serie.id))) {
            return activeAccent;
          }
          return hasActivePlayer
            ? (mutedColorByUserId.get(serie.id) ?? activeAccent)
            : (colorByUserId.get(serie.id) ?? activeAccent);
        }}
        lineWidth={2}
        activeLineWidth={3.5}
        inactiveLineWidth={2}
        opacity={1}
        activeOpacity={1}
        inactiveOpacity={1}
        isInteractive
        useMesh={false}
        defaultActiveSerieIds={activeUserIds}
        pointSize={0}
        activePointSize={0}
        inactivePointSize={0}
        pointBorderWidth={0}
        activePointBorderWidth={0}
        inactivePointBorderWidth={0}
        endLabel={(serie) => displayNameByUserId.get(serie.id) ?? serie.id}
        endLabelPadding={8}
        endLabelTextColor="var(--gray-12)"
        theme={nivoTheme}
        enableGridX={false}
        enableGridY
        axisTop={null}
        axisLeft={{
          tickValues: RANK_TICKS,
          legend: "Plassering",
          legendPosition: "middle",
          legendOffset: -28,
        }}
        axisBottom={{
          tickValues: xTickValues,
          legend: "Kamp nr.",
          legendPosition: "middle",
          legendOffset: 26,
        }}
      />
    </Box>
  );
}
