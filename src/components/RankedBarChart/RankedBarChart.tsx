import type { BarCustomLayer } from "@nivo/bar";
import { ResponsiveBar } from "@nivo/bar";
import { Box } from "@radix-ui/themes";
import type { CSSProperties, ReactNode } from "react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getRankedBarPalette } from "../../theme/nivoPalette";
import { nivoTheme } from "../../theme/nivoTheme";
import { useTheme } from "../ThemeProvider/ThemeProvider";

export interface RankedBarSegment {
  /** Must string-sort into the desired left-to-right stack order across ALL items. */
  key: string;
  value: number;
  tooltip: ReactNode;
}

interface RankedBarChartProps<T> {
  items: T[];
  getLabel: (item: T) => string;
  isActive: (item: T) => boolean;
  ariaLabel: string;
  /** Simple mode: one flat bar per item. */
  getValue?: (item: T) => number;
  /** Segmented mode: a stacked bar per item, one segment per match, hoverable. */
  getSegments?: (item: T) => RankedBarSegment[];
}

interface RankedBarDatum {
  [key: string]: string | number;
  label: string;
}

const MARGIN = { top: 16, right: 32, bottom: 28, left: 110 };
const TOTAL_LABEL_OFFSET = 8;
const TOOLTIP_Z_INDEX = 40;
const TOOLTIP_CURSOR_OFFSET = 12;
const TOOLTIP_EDGE_MARGIN = 220;

interface HoverState {
  key: string;
  content: ReactNode;
  x: number;
  y: number;
}

/** Nivo's own tooltip is never portaled (see `RankedBarChart`'s module doc
 * comment) — passing a no-op keeps its internal show/hide plumbing happy
 * (still wired for mouse enter/move/leave) while rendering nothing visible,
 * so it never appears clipped or stuck behind other page chrome. */
function noopTooltip(): null {
  return null;
}

function totalFor<T>(
  item: T,
  getValue: ((item: T) => number) | undefined,
  getSegments: ((item: T) => RankedBarSegment[]) | undefined,
): number {
  if (getValue) {
    return getValue(item);
  }
  if (getSegments) {
    return getSegments(item).reduce((sum, segment) => sum + segment.value, 0);
  }
  return 0;
}

function makeTotalLabelLayer(
  activeIndex: number,
  totalByIndex: number[],
): BarCustomLayer<RankedBarDatum> {
  return function TotalLabelLayer({ bars }) {
    if (activeIndex === -1) {
      return null;
    }
    const activeBars = bars.filter((bar) => bar.data.index === activeIndex);
    if (activeBars.length === 0) {
      return null;
    }
    const rightmost = activeBars.reduce((furthest, bar) =>
      bar.x + bar.width > furthest.x + furthest.width ? bar : furthest,
    );
    const total = totalByIndex[activeIndex];
    if (total === undefined) {
      return null;
    }
    return (
      <text
        x={rightmost.x + rightmost.width + TOTAL_LABEL_OFFSET}
        y={rightmost.y + rightmost.height / 2}
        dominantBaseline="middle"
        fontSize={12}
        fill="var(--gray-12)"
      >
        {total}
      </text>
    );
  };
}

/**
 * The one place bar-chart coloring is defined for the whole app: every
 * bar gets a shade of the theme accent, lighter at the top and darker
 * toward the bottom (an ordinal rank encoding, not a categorical
 * palette — see `getRankedBarPalette`), with the active identity's bar
 * marked distinctly (light fill, accent border) instead of following the
 * ramp. Callers never touch colors or the theme prop themselves.
 *
 * Two modes: `getValue` (one flat bar per item — the original, still the
 * default) and `getSegments` (a stacked bar per item, one segment per
 * match, hoverable/tappable). In segmented mode color ramps dark→light by
 * where each segment *ends* on the shared axis (its cumulative running
 * total, i.e. `endValueByKey`), not by the row's rank and not by its
 * position within its own bar — so brightness reads as "how far along
 * the overall scale," and only the single longest bar's last segment
 * ever reaches full brightness (`globalMax`, the highest total across
 * all rows). Segments share no categorical hue with each other; with up
 * to ~23 matches a per-match hue would blow past any sane color-token
 * budget, so match identity is carried entirely by the tooltip, never by
 * color.
 *
 * Segmented mode's tooltip is **not** Nivo's built-in one. Nivo's own
 * tooltip is a plain `position: absolute` div rendered inline in the
 * chart's own tree (confirmed by reading `@nivo/tooltip`'s source) — it
 * gets clipped by this component's own `overflow: hidden` wrapper and by
 * `CardFace`'s scrollable content box, and `FlipableCard`'s flip
 * transform creates a CSS stacking context no `z-index` on the tooltip
 * can ever escape. So the built-in `tooltip` prop is a no-op here, and a
 * custom tooltip is driven by our own `onMouseEnter`/`onMouseLeave`
 * handlers and rendered via `createPortal` into the app's existing
 * top-level portal container (`useTheme().portalContainer` — the same
 * one `Dialog` already escapes local layout with), positioned with
 * `position: fixed` from the triggering event's viewport-relative
 * `clientX`/`clientY`, sidestepping every ancestor's clipping/stacking
 * problem by construction. `isInteractive` must still be `true` for
 * Nivo to wire these handlers to its bar elements at all (confirmed in
 * `@nivo/bar`'s source: with `isInteractive={false}` none of
 * onMouseEnter/onMouseLeave/onClick are attached, regardless of props).
 * `onClick` calls the *same* show function as `onMouseEnter` (never a
 * toggle) — confirmed empirically that a tap synthesizes a full
 * enter-then-leave pair before the `click` (there's no sustained pointer
 * to stay "hovered" once the finger lifts), so relying on hover alone
 * shows the tooltip and immediately hides it again on touch; `onClick`
 * re-shows it right after, so the tooltip ends up visible once the tap
 * settles. A toggle here would instead flip it straight back off, since
 * the enter that preceded it already counts as "shown."
 */
export function RankedBarChart<T>({
  items,
  getLabel,
  isActive,
  ariaLabel,
  getValue,
  getSegments,
}: RankedBarChartProps<T>) {
  const { theme, portalContainer } = useTheme();
  const palette = getRankedBarPalette(theme);
  const total = items.length;
  const segmented = getSegments !== undefined;
  const [hover, setHover] = useState<HoverState | null>(null);
  const suppressNextLeaveRef = useRef(false);

  // Nivo's horizontal layout puts array index 0 at the bottom, so reverse
  // once here — everything below (data, rank lookup, index lookup) is
  // consistently in this same reversed order.
  const reversedItems = [...items].reverse();
  const totalByIndex = reversedItems.map((item) =>
    totalFor(item, getValue, getSegments),
  );
  const activeIndex = reversedItems.findIndex((item) => isActive(item));

  function rankFor(reversedIndex: number): number {
    return total - 1 - reversedIndex;
  }

  if (segmented) {
    const segmentsByIndex = reversedItems.map((item) => getSegments(item));
    const keys = Array.from(
      new Set(segmentsByIndex.flatMap((segments) => segments.map((s) => s.key))),
    ).sort();

    const tooltipBySegmentId = new Map<string, RankedBarSegment>();
    const endValueByKey = new Map<string, number>();
    const data: RankedBarDatum[] = reversedItems.map((item, index) => {
      const row: RankedBarDatum = { label: getLabel(item) };
      for (const key of keys) {
        row[key] = 0;
      }
      const segmentsRow = [...(segmentsByIndex[index] ?? [])].sort((a, b) =>
        a.key.localeCompare(b.key),
      );
      let runningTotal = 0;
      for (const segment of segmentsRow) {
        row[segment.key] = segment.value;
        runningTotal += segment.value;
        tooltipBySegmentId.set(`${row.label}|${segment.key}`, segment);
        endValueByKey.set(`${index}|${segment.key}`, runningTotal);
      }
      return row;
    });
    const globalMax = Math.max(0, ...totalByIndex);

    function segmentAt(datum: { indexValue: string | number; id: string | number }) {
      return tooltipBySegmentId.get(`${datum.indexValue}|${datum.id}`);
    }

    function showTooltipFor(
      datum: { indexValue: string | number; id: string | number },
      event: { clientX: number; clientY: number },
    ) {
      const segment = segmentAt(datum);
      if (!segment) {
        return;
      }
      setHover({
        key: `${datum.indexValue}|${datum.id}`,
        content: segment.tooltip,
        x: event.clientX,
        y: event.clientY,
      });
    }

    // A tap synthesizes a full mouseenter → click → mouseleave sequence
    // (there's no sustained pointer once the finger lifts) — confirmed
    // empirically that the trailing mouseleave fires right after the
    // click, which would otherwise hide the tooltip `onClick` just
    // showed. `onClick` flags that one trailing leave to be swallowed
    // instead of hiding; a genuine later mouse-away (real desktop hover)
    // arrives well outside this short window and hides normally.
    function handleClick(
      datum: { indexValue: string | number; id: string | number },
      event: { clientX: number; clientY: number },
    ) {
      suppressNextLeaveRef.current = true;
      window.setTimeout(() => {
        suppressNextLeaveRef.current = false;
      }, 100);
      showTooltipFor(datum, event);
    }

    function handleLeave() {
      if (suppressNextLeaveRef.current) {
        suppressNextLeaveRef.current = false;
        return;
      }
      setHover(null);
    }

    const tooltipStyle: CSSProperties | undefined = hover
      ? {
          position: "fixed",
          left: hover.x + TOOLTIP_CURSOR_OFFSET,
          top: hover.y + TOOLTIP_CURSOR_OFFSET,
          transform:
            hover.x > window.innerWidth - TOOLTIP_EDGE_MARGIN
              ? `translateX(calc(-100% - ${TOOLTIP_CURSOR_OFFSET * 2}px))`
              : undefined,
          zIndex: TOOLTIP_Z_INDEX,
          pointerEvents: "none",
          background: "var(--color-panel-solid)",
          color: "var(--gray-12)",
          fontSize: 12,
          borderRadius: "var(--radius-3)",
          boxShadow: "var(--shadow-4)",
          padding: "8px 12px",
          maxWidth: 260,
        }
      : undefined;

    return (
      <>
        <Box height="100%" px="4" pb="4" overflow="hidden">
          <ResponsiveBar
            data={data}
            keys={keys}
            indexBy="label"
            layout="horizontal"
            groupMode="stacked"
            animate={false}
            isInteractive
            margin={MARGIN}
            padding={0.35}
            borderRadius={4}
            borderWidth={2}
            colors={(bar) => {
              const item = reversedItems[bar.index];
              if (item && isActive(item)) {
                return palette.activeFill;
              }
              const endValue = endValueByKey.get(`${bar.index}|${bar.id}`) ?? 0;
              return palette.colorForValue(endValue, globalMax);
            }}
            borderColor={(bar) => {
              const item = reversedItems[bar.index];
              return item && isActive(item)
                ? palette.activeBorder
                : palette.segmentBorder;
            }}
            tooltip={noopTooltip}
            onMouseEnter={showTooltipFor}
            onMouseLeave={handleLeave}
            onClick={handleClick}
            theme={nivoTheme}
            enableGridX
            enableGridY={false}
            axisLeft={{ tickSize: 0 }}
            axisBottom={{ tickValues: 4 }}
            enableLabel={false}
            layers={[
              "grid",
              "axes",
              "bars",
              "legends",
              makeTotalLabelLayer(activeIndex, totalByIndex),
            ]}
            role="img"
            ariaLabel={ariaLabel}
          />
        </Box>
        {hover
          ? createPortal(
              <div data-testid="segment-tooltip" style={tooltipStyle}>
                {hover.content}
              </div>,
              portalContainer ?? document.body,
            )
          : null}
      </>
    );
  }

  const data: RankedBarDatum[] = reversedItems.map((item) => ({
    label: getLabel(item),
    value: totalFor(item, getValue, getSegments),
  }));

  return (
    <Box height="100%" px="4" pb="4" overflow="hidden">
      <ResponsiveBar
        data={data}
        keys={["value"]}
        indexBy="label"
        layout="horizontal"
        animate={false}
        isInteractive={false}
        margin={MARGIN}
        padding={0.35}
        borderRadius={4}
        borderWidth={1}
        colors={(bar) => {
          const item = reversedItems[bar.index];
          if (item && isActive(item)) {
            return palette.activeFill;
          }
          return palette.colorForRank(rankFor(bar.index), total);
        }}
        borderColor={(bar) => {
          const item = reversedItems[bar.index];
          return item && isActive(item) ? palette.activeBorder : bar.color;
        }}
        theme={nivoTheme}
        enableGridX
        enableGridY={false}
        axisLeft={{ tickSize: 0 }}
        axisBottom={{ tickValues: 4 }}
        label={(bar) => {
          const item = reversedItems[bar.index];
          return item && isActive(item) ? String(bar.value) : "";
        }}
        labelPosition="end"
        role="img"
        ariaLabel={ariaLabel}
      />
    </Box>
  );
}
