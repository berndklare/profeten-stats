import { Bump } from "@nivo/bump";
import { ResponsiveWrapper } from "@nivo/core";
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
const MAX_VISIBLE_MATCHES = 10;
// d3's scalePoint outer padding, used for both Bump's x- and y-scale.
// Pinned explicitly (passed to <Bump> below) rather than left to Nivo's
// matching default, because FixedRankAxis's label math and the pan-offset
// math both depend on this exact constant staying fixed across releases.
const SCALE_OUTER_PADDING = 0.5;
// Settles just before the next autoplay tick (LeagueOverTimePage's
// PLAY_INTERVAL_MS = 500ms) so one slide finishes before the next begins.
const PAN_TRANSITION = "transform 480ms linear";

/**
 * Replicates Nivo's own `axisLeft` (rank ticks + "Plassering" legend) as a
 * plain, non-panned overlay. Rank is x-independent — its scale never
 * changes shape (always 12 players, always fully ranked) — so it must stay
 * pinned to the visible viewport's left edge instead of panning along with
 * match history the way `axisBottom` correctly does.
 *
 * Tick positions use the exact same d3 `scalePoint` formula Nivo uses
 * internally (`step * (i + padding)`, domain length 12,
 * `padding = SCALE_OUTER_PADDING`), so labels land exactly on the real
 * gridlines/line endpoints in the panned chart beside it.
 */
function FixedRankAxis({ height }: { height: number }) {
  const innerHeight = height - MARGIN.top - MARGIN.bottom;
  return (
    <Box
      position="absolute"
      top="0"
      left="0"
      width={`${MARGIN.left}px`}
      height={`${height}px`}
      style={{ pointerEvents: "none" }}
    >
      {RANK_TICKS.map((rank) => (
        <Box
          key={rank}
          position="absolute"
          left="0"
          top={`${
            MARGIN.top +
            ((rank - 1 + SCALE_OUTER_PADDING) / RANK_TICKS.length) * innerHeight
          }px`}
          width={`${MARGIN.left - 6}px`}
          style={{
            transform: "translateY(-50%)",
            fontSize: 12,
            fontFamily: "inherit",
            color: "var(--gray-11)",
            textAlign: "right",
          }}
        >
          {rank}
        </Box>
      ))}
      <Box
        position="absolute"
        left="2px"
        top={`${MARGIN.top + innerHeight / 2}px`}
        style={{
          transform: "translate(0, -50%) rotate(-90deg)",
          transformOrigin: "left center",
          fontSize: 12,
          fontFamily: "inherit",
          color: "var(--gray-12)",
          whiteSpace: "nowrap",
        }}
      >
        Plassering
      </Box>
    </Box>
  );
}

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
 *
 * The chart only ever shows the last MAX_VISIBLE_MATCHES matches, but that
 * windowing is done with CSS panning, not by trimming `data` — see the
 * "pin history, pan instead of re-tween" plan/comments below for why.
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

  // `data` intentionally always grows from match 1 (never windowed/trimmed
  // at the front) — see FixedRankAxis's doc comment and the plan notes:
  // trimming old matches out of `data` is what caused Nivo's x-scale
  // domain to reshuffle every tick and wobble already-drawn history.
  // Showing only the last MAX_VISIBLE_MATCHES matches is instead done by
  // panning a wider-than-visible render (below), never by shrinking `data`.
  const windowStart = Math.max(1, upToMatchNumber - MAX_VISIBLE_MATCHES + 1);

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

  const xTickValues = Array.from(
    { length: upToMatchNumber - windowStart + 1 },
    (_, index) => windowStart + index,
  );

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
      <ResponsiveWrapper>
        {({ width, height }: { width: number; height: number }) => {
          // d3's scalePoint places point i (of N total) at
          // step * (i + padding), step = rangeWidth / (N - 1 + 2*padding).
          // With padding = 0.5, step = rangeWidth / N. Keeping
          // rangeWidth = slotWidth * N for the current match count N makes
          // step — and therefore every existing point's pixel position —
          // exactly constant as N grows one match at a time, which is what
          // stops history from ever re-tweening (see plan notes above).
          const visibleInnerWidth = Math.max(
            width - MARGIN.left - MARGIN.right,
            0,
          );
          const slotWidth = visibleInnerWidth / MAX_VISIBLE_MATCHES;
          const chartInnerWidth = slotWidth * upToMatchNumber;
          const chartWidth = chartInnerWidth + MARGIN.left + MARGIN.right;
          const panOffsetPx = slotWidth * (windowStart - 1);

          return (
            <Box
              position="relative"
              width={`${width}px`}
              height={`${height}px`}
            >
              <Box
                width={`${chartWidth}px`}
                height={`${height}px`}
                style={{
                  transform: `translateX(-${panOffsetPx}px)`,
                  transition: PAN_TRANSITION,
                }}
              >
                <Bump
                  // `defaultActiveSerieIds` only seeds Nivo's internal
                  // state once, on mount — it does not resync on later
                  // prop changes (confirmed in `@nivo/bump`'s source: it
                  // feeds a plain `useState`). Keying on the active set
                  // forces a remount whenever the signed-in identity
                  // changes (a rare, deliberate action) so the seed is
                  // fresh; per-match `data`/`upToMatchNumber` updates
                  // don't touch this key, so the frequent animation ticks
                  // stay unaffected.
                  key={activeUserIds.join(",") || "none"}
                  width={chartWidth}
                  height={height}
                  data={data}
                  margin={MARGIN}
                  interpolation="smooth"
                  xOuterPadding={SCALE_OUTER_PADDING}
                  yOuterPadding={SCALE_OUTER_PADDING}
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
                  endLabel={(serie) =>
                    displayNameByUserId.get(serie.id) ?? serie.id
                  }
                  endLabelPadding={8}
                  endLabelTextColor="var(--gray-12)"
                  theme={nivoTheme}
                  enableGridX={false}
                  enableGridY
                  axisTop={null}
                  // Rendered separately by FixedRankAxis instead, since
                  // this axis must not pan along with the data below.
                  axisLeft={null}
                  axisBottom={{
                    tickValues: xTickValues,
                    legend: "Kamp nr.",
                    legendPosition: "middle",
                    legendOffset: 26,
                  }}
                />
              </Box>
              <FixedRankAxis height={height} />
            </Box>
          );
        }}
      </ResponsiveWrapper>
    </Box>
  );
}
