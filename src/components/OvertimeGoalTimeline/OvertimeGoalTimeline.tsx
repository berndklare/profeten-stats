import type { OvertimeGoalEvent } from "../../types/stats/overtimeLosses";

interface OvertimeGoalTimelineProps {
  goals: OvertimeGoalEvent[];
  homeCode: string;
  awayCode: string;
  ariaLabel: string;
}

const WIDTH = 340;
const HEIGHT = 64;
const LEFT_PAD = 40;
const RIGHT_PAD = 12;
const HOME_Y = 20;
const AWAY_Y = 44;
const AXIS_LABEL_Y = 60;
const REGULAR_RADIUS = 4;
const DECISIVE_RADIUS = 6;

function minuteLabel(goal: OvertimeGoalEvent): string {
  return goal.minutesPlus ? `${goal.minute}+${goal.minutesPlus}’` : `${goal.minute}’`;
}

/**
 * An "emphasis" form (dataviz skill): every goal is context, the decisive
 * stoppage-time goal(s) are the point. Home/away is carried by lane
 * position, not color, so color is free to encode decisive-vs-context —
 * regular goals are small muted dots, decisive ones are larger, accent-
 * filled, ringed, and the only ones with a direct minute label.
 */
export function OvertimeGoalTimeline({
  goals,
  homeCode,
  awayCode,
  ariaLabel,
}: OvertimeGoalTimelineProps) {
  const maxEffectiveMinute =
    Math.max(90, ...goals.map((goal) => goal.minute + (goal.minutesPlus ?? 0))) + 2;
  const plotWidth = WIDTH - LEFT_PAD - RIGHT_PAD;

  function xFor(effectiveMinute: number): number {
    return LEFT_PAD + (effectiveMinute / maxEffectiveMinute) * plotWidth;
  }

  const halftimeX = xFor(45);
  const ninetyX = xFor(90);

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      width="100%"
      height={HEIGHT}
      role="img"
      aria-label={ariaLabel}
      style={{ display: "block" }}
    >
      <text x={2} y={HOME_Y + 3} fontSize={10} fill="var(--gray-11)">
        {homeCode}
      </text>
      <text x={2} y={AWAY_Y + 3} fontSize={10} fill="var(--gray-11)">
        {awayCode}
      </text>
      <line
        x1={LEFT_PAD}
        y1={HOME_Y}
        x2={WIDTH - RIGHT_PAD}
        y2={HOME_Y}
        stroke="var(--gray-4)"
        strokeWidth={1}
      />
      <line
        x1={LEFT_PAD}
        y1={AWAY_Y}
        x2={WIDTH - RIGHT_PAD}
        y2={AWAY_Y}
        stroke="var(--gray-4)"
        strokeWidth={1}
      />
      <line
        x1={halftimeX}
        y1={6}
        x2={halftimeX}
        y2={HEIGHT - 12}
        stroke="var(--gray-5)"
        strokeWidth={1}
      />
      <line
        x1={ninetyX}
        y1={6}
        x2={ninetyX}
        y2={HEIGHT - 12}
        stroke="var(--gray-5)"
        strokeWidth={1}
      />
      <text x={halftimeX} y={AXIS_LABEL_Y} textAnchor="middle" fontSize={9} fill="var(--gray-9)">
        45&#8217;
      </text>
      <text x={ninetyX} y={AXIS_LABEL_Y} textAnchor="middle" fontSize={9} fill="var(--gray-9)">
        90&#8217;
      </text>
      {goals.map((goal) => {
        const cx = xFor(goal.minute + (goal.minutesPlus ?? 0));
        const cy = goal.side === "home" ? HOME_Y : AWAY_Y;
        const sideCode = goal.side === "home" ? homeCode : awayCode;
        const label = minuteLabel(goal);
        return (
          <g
            key={`${goal.minute}-${goal.minutesPlus ?? 0}-${goal.side}-${goal.scorerName ?? "?"}`}
          >
            <circle
              cx={cx}
              cy={cy}
              r={goal.isDecisive ? DECISIVE_RADIUS : REGULAR_RADIUS}
              fill={goal.isDecisive ? "var(--accent-9)" : "var(--gray-9)"}
              stroke="var(--color-panel-solid)"
              strokeWidth={goal.isDecisive ? 2 : 1}
            >
              <title>{`${label} — ${goal.scorerName ?? sideCode} (${sideCode})`}</title>
            </circle>
            {goal.isDecisive ? (
              <text
                x={cx}
                y={cy - 10}
                textAnchor="middle"
                fontSize={10}
                fontWeight={600}
                fill="var(--gray-12)"
              >
                {label}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
