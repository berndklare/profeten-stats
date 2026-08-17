import { ResponsiveBar } from "@nivo/bar";
import { Box } from "@radix-ui/themes";
import { getRankedBarPalette } from "../../theme/nivoPalette";
import { nivoTheme } from "../../theme/nivoTheme";
import { useTheme } from "../ThemeProvider/ThemeProvider";

interface RankedBarChartProps<T> {
  items: T[];
  getValue: (item: T) => number;
  getLabel: (item: T) => string;
  isActive: (item: T) => boolean;
  ariaLabel: string;
}

interface RankedBarDatum {
  [key: string]: string | number;
  label: string;
  value: number;
}

const MARGIN = { top: 16, right: 32, bottom: 28, left: 110 };

/**
 * The one place bar-chart coloring is defined for the whole app: every
 * bar gets a shade of the theme accent, lighter at the top and darker
 * toward the bottom (an ordinal rank encoding, not a categorical
 * palette — see `getRankedBarPalette`), with the active identity's bar
 * marked distinctly (light fill, accent border) instead of following the
 * ramp. Callers never touch colors or the theme prop themselves.
 *
 * `height:100%` with no forced `minHeight` is deliberate — a hard-coded
 * minimum previously fought the actual space `CardFace`'s content slot
 * resolves to on shorter viewports, forcing a scrollbar. The wrapper also
 * clips (`overflow: hidden`): Nivo's own internal `ResponsiveWrapper` can
 * measure a few px taller than the space it was actually given (confirmed
 * by inspecting the live layout — the rendered `<svg>` matches its box
 * exactly, but Nivo's wrapper `<div>` around it doesn't), which otherwise
 * leaks out and triggers `CardFace`'s content slot's own `overflow: auto`.
 * Clipping it here, at the chart's own boundary, is more robust than
 * relying on the internal measurement being exact.
 *
 * The Nivo datum only carries `label`/`value` — deliberately not `rank`/
 * `active` custom fields. Confirmed by direct instrumentation that Nivo's
 * own internal `ComputedDatum.data` can silently drop extra custom fields
 * for one specific row (reproduced consistently for the highest-value bar
 * once it wasn't the active one) while the array *I* pass in was verified
 * fully correct right before the `ResponsiveBar` call — a Nivo-internal
 * quirk, not something fixable on this side by changing field names.
 * Instead, `colors`/`borderColor`/`label` all key off `bar.index` (a
 * Nivo-computed field confirmed to survive intact) to look back into the
 * `reversedItems` array held in closure, bypassing Nivo's own datum object
 * for anything beyond the bare label/value it actually needs to plot.
 */
export function RankedBarChart<T>({
  items,
  getValue,
  getLabel,
  isActive,
  ariaLabel,
}: RankedBarChartProps<T>) {
  const { theme } = useTheme();
  const palette = getRankedBarPalette(theme);
  const total = items.length;

  // Nivo's horizontal layout puts array index 0 at the bottom, so reverse
  // once here — everything below (data, rank lookup, index lookup) is
  // consistently in this same reversed order.
  const reversedItems = [...items].reverse();
  const data: RankedBarDatum[] = reversedItems.map((item) => ({
    label: getLabel(item),
    value: getValue(item),
  }));

  function rankFor(reversedIndex: number): number {
    return total - 1 - reversedIndex;
  }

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
