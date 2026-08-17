import { ResponsiveLine } from "@nivo/line";
import { Box } from "@radix-ui/themes";
import type { LineCustomSvgLayer, LineSeries } from "@nivo/line";
import type { RosterEntry } from "../../data/roster";
import {
  getActiveAccentHex,
  getMutedNivoColors,
  getNivoColors,
} from "../../theme/nivoPalette";
import { nivoTheme } from "../../theme/nivoTheme";
import type { AccumulatedPointsRow } from "../../types/stats/accumulatedPoints";
import { useTheme } from "../ThemeProvider/ThemeProvider";

interface AccumulatedPointsLineChartProps {
  rows: AccumulatedPointsRow[];
  players: RosterEntry[];
  upToMatchNumber: number;
  isActive: (userId: number) => boolean;
  ariaLabel: string;
}

type PointsSeries = LineSeries & { id: string };

const MARGIN = { top: 24, right: 150, bottom: 32, left: 48 };
const X_TICK_CANDIDATES = [1, 20, 40, 60, 80, 100];
const ACTIVE_LINE_WIDTH = 3.5;
const LINE_WIDTH = 2;

/**
 * `@nivo/line` (unlike `@nivo/bump`) has no per-serie active-width prop and
 * no built-in end label, so both are done as custom SVG layers here using
 * the same `series`/`lineGenerator` the built-in "lines" layer would use —
 * this replaces that layer rather than drawing on top of it. Interactivity
 * (hover/mesh) is left off entirely: unlike the bump chart, nothing here
 * depends on Nivo's own hover state, since active/inactive is already
 * fully determined by the `isActive` prop.
 */
function makeLinesLayer(activeAccent: string): LineCustomSvgLayer<PointsSeries> {
  return function LinesLayer({ series, lineGenerator }) {
    return (
      <g>
        {series.map((serie) => {
          const d = lineGenerator(serie.data.map((datum) => datum.position));
          if (!d) {
            return null;
          }
          return (
            <path
              key={serie.id}
              d={d}
              fill="none"
              stroke={serie.color}
              strokeWidth={serie.color === activeAccent ? ACTIVE_LINE_WIDTH : LINE_WIDTH}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}
      </g>
    );
  };
}

const LABEL_MIN_GAP = 16;

interface LabelPlacement {
  id: string;
  name: string;
  x: number;
  anchorY: number;
  y: number;
}

/**
 * Cumulative points frequently tie between players (unlike bump's rank,
 * which is a permutation and never ties), so end labels routinely land on
 * the exact same y — plain `endLabel`-style placement would print them on
 * top of each other. This declutters with the standard two-pass vertical
 * stack (push down for collisions low-to-high, then pull up high-to-low so
 * the stack balances around its original center) and draws a short leader
 * line back to the real data point whenever a label had to move, per the
 * dataviz skill's guidance for converging end labels.
 */
function declutterLabels(items: LabelPlacement[], minGap: number): void {
  const sorted = [...items].sort((a, b) => a.anchorY - b.anchorY);
  for (let i = 1; i < sorted.length; i++) {
    const previous = sorted[i - 1];
    const current = sorted[i];
    if (previous && current && current.y < previous.y + minGap) {
      current.y = previous.y + minGap;
    }
  }
  for (let i = sorted.length - 2; i >= 0; i--) {
    const next = sorted[i + 1];
    const current = sorted[i];
    if (next && current && current.y > next.y - minGap) {
      current.y = next.y - minGap;
    }
  }
}

function makeEndLabelsLayer(
  displayNameByUserId: Map<string, string>,
): LineCustomSvgLayer<PointsSeries> {
  return function EndLabelsLayer({ series }) {
    const placements: LabelPlacement[] = series
      .map((serie) => {
        const lastPoint = serie.data[serie.data.length - 1];
        if (!lastPoint) {
          return null;
        }
        return {
          id: String(serie.id),
          name: displayNameByUserId.get(String(serie.id)) ?? String(serie.id),
          x: lastPoint.position.x + 8,
          anchorY: lastPoint.position.y,
          y: lastPoint.position.y,
        };
      })
      .filter((placement): placement is LabelPlacement => placement !== null);

    declutterLabels(placements, LABEL_MIN_GAP);

    return (
      <g>
        {placements.map((placement) => (
          <g key={placement.id}>
            {Math.abs(placement.y - placement.anchorY) > 1 ? (
              <line
                x1={placement.x - 6}
                y1={placement.anchorY}
                x2={placement.x - 2}
                y2={placement.y}
                stroke="var(--gray-8)"
                strokeWidth={1}
              />
            ) : null}
            <text
              x={placement.x}
              y={placement.y}
              dominantBaseline="middle"
              fontSize={12}
              fill="var(--gray-12)"
            >
              {placement.name}
            </text>
          </g>
        ))}
      </g>
    );
  };
}

export function AccumulatedPointsLineChart({
  rows,
  players,
  upToMatchNumber,
  isActive,
  ariaLabel,
}: AccumulatedPointsLineChartProps) {
  const { theme } = useTheme();
  const palette = getNivoColors(theme);
  const mutedPalette = getMutedNivoColors(theme);
  const activeAccent = getActiveAccentHex();
  const hasActivePlayer = players.some((player) => isActive(player.userId));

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

  const data: PointsSeries[] = drawOrderedPlayers.map((player) => ({
    id: String(player.userId),
    data: rows
      .filter(
        (row) =>
          row.userId === player.userId && row.matchNumber <= upToMatchNumber,
      )
      .sort((a, b) => a.matchNumber - b.matchNumber)
      .map((row) => ({ x: row.matchNumber, y: row.cumulativePoints })),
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
    >
      <ResponsiveLine
        data={data}
        margin={MARGIN}
        xScale={{ type: "linear" }}
        yScale={{ type: "linear", min: 0, max: "auto" }}
        curve="linear"
        colors={(serie) => {
          if (isActive(Number(serie.id))) {
            return activeAccent;
          }
          return hasActivePlayer
            ? (mutedColorByUserId.get(String(serie.id)) ?? activeAccent)
            : (colorByUserId.get(String(serie.id)) ?? activeAccent);
        }}
        lineWidth={LINE_WIDTH}
        isInteractive={false}
        useMesh={false}
        enablePoints={false}
        layers={[
          "grid",
          "axes",
          makeLinesLayer(activeAccent),
          makeEndLabelsLayer(displayNameByUserId),
        ]}
        theme={nivoTheme}
        enableGridX={false}
        enableGridY
        animate={false}
        axisTop={null}
        axisRight={null}
        axisLeft={{
          legend: "Poeng",
          legendPosition: "middle",
          legendOffset: -40,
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
