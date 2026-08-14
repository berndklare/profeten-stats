import type { PartialTheme } from "@nivo/theming";

/**
 * Passive chart chrome (axes, grid, tooltip, legends) built from Radix
 * Themes' own CSS custom properties. These are inline SVG/CSS style
 * values, so they resolve `var(...)` live and stay in sync with the
 * light/dark toggle without any recomputation.
 *
 * Not usable for Nivo's categorical `colors` prop or `from: "color"` /
 * `modifiers` derived styling — those run through `d3-color`, which can't
 * parse a `var(...)` string. Use `nivoPalette.ts` for that instead.
 */
export const nivoTheme: PartialTheme = {
  background: "transparent",
  text: {
    fontFamily: "inherit",
    fontSize: 12,
    fill: "var(--gray-12)",
    outlineWidth: 0,
    outlineColor: "transparent",
    outlineOpacity: 0,
  },
  axis: {
    domain: {
      line: {
        stroke: "var(--gray-6)",
        strokeWidth: 1,
      },
    },
    ticks: {
      line: {
        stroke: "var(--gray-6)",
        strokeWidth: 1,
      },
      text: {
        fill: "var(--gray-11)",
      },
    },
    legend: {
      text: {
        fill: "var(--gray-12)",
      },
    },
  },
  grid: {
    line: {
      stroke: "var(--gray-4)",
      strokeWidth: 1,
    },
  },
  crosshair: {
    line: {
      stroke: "var(--accent-9)",
      strokeWidth: 1,
      strokeOpacity: 0.5,
      strokeDasharray: "6 6",
    },
  },
  legends: {
    text: {
      fill: "var(--gray-12)",
    },
    title: {
      text: {
        fill: "var(--gray-12)",
      },
    },
    ticks: {
      text: {
        fill: "var(--gray-11)",
      },
    },
  },
  labels: {
    text: {
      fill: "var(--gray-12)",
    },
  },
  tooltip: {
    container: {
      background: "var(--color-panel-solid)",
      color: "var(--gray-12)",
      fontSize: 12,
      borderRadius: "var(--radius-3)",
      boxShadow: "var(--shadow-4)",
    },
  },
};
