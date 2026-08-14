import type { ThemeMode } from "../components/ThemeProvider/ThemeProvider";

/**
 * Categorical/data-encoding colors for Nivo's `colors` prop and any
 * `from: "color"` / `modifiers` derived styling (e.g. hover shades, bar
 * borders). These must be literal hex values, not `var(...)` strings —
 * Nivo runs them through `d3-color` for color math, which can't resolve
 * CSS custom properties.
 *
 * Sampled from Radix Colors' step 9 ("solid") for each hue, which is
 * mode-invariant by design in Radix's scales, so the same values read
 * well on both light and dark backgrounds. Kept as a per-mode getter
 * anyway so a future hue-specific light/dark tweak doesn't change the
 * call sites.
 *
 * Forward-looking scaffolding: no chart uses this yet (Ligatabell's bar
 * chart uses the ordinal `getRankedBarPalette` below instead, since it's
 * ranking one series, not distinguishing several). Revisit alongside the
 * `dataviz` guidance when a genuinely categorical chart (e.g. the
 * multi-player trend line) is built.
 */
const CATEGORICAL_HEX = [
  "#00a2c7", // cyan-9
  "#0090ff", // blue-9
  "#8e4ec6", // purple-9
  "#d6409f", // pink-9
  "#f76b15", // orange-9
  "#30a46c", // green-9
  "#ffc53d", // amber-9
  "#e5484d", // red-9
];

export function getNivoColors(_theme: ThemeMode): string[] {
  return CATEGORICAL_HEX;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): RgbColor {
  const value = Number.parseInt(hex.slice(1), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function rgbToHex({ r, g, b }: RgbColor): string {
  const clamp = (channel: number) =>
    Math.round(Math.min(255, Math.max(0, channel)));
  return `#${[r, g, b]
    .map((channel) => clamp(channel).toString(16).padStart(2, "0"))
    .join("")}`;
}

function lerpHex(from: string, to: string, t: number): string {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  return rgbToHex({
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  });
}

/**
 * Anchor pair per mode for the ranked-bar ramp below. Not the same two
 * tokens reused across modes: in light mode "light" is a pale tint and
 * "dark" a saturated solid; in dark mode the step that reads as *lighter*
 * against a near-black panel is a brighter/more saturated one, and
 * "darker" is a muted step closer to the panel color — reusing light
 * mode's pair in dark mode would make the bottom bar read brighter than
 * the top, backwards from the intent.
 */
const RANK_ANCHORS: Record<ThemeMode, { light: string; dark: string }> = {
  light: { light: "#a1ded2", dark: "#12a594" }, // teal-6 -> teal-9
  dark: { light: "#207e73", dark: "#084843" }, // teal-8-dark -> teal-5-dark
};

const ACTIVE_FILL = "#eafbf7";
const ACTIVE_BORDER = "#12a594"; // teal-9, mode-invariant

export interface RankedBarPalette {
  colorForRank: (index: number, total: number) => string;
  activeFill: string;
  activeBorder: string;
}

/**
 * Ordinal, single-hue ramp (dataviz skill: rank in a sequence → monotone
 * lightness steps of one hue), not a categorical palette — used by
 * `RankedBarChart` so every bar chart in the app gets this coloring
 * automatically instead of it being redone per chart. `colorForRank`
 * interpolates linearly between the mode's two anchors by
 * `index / (total - 1)`; same-hue endpoints already vary monotonically in
 * lightness, so a plain RGB lerp is enough (no OKLab math needed here).
 * `activeFill`/`activeBorder` mark the "this is you" bar distinctly from
 * the rank ramp — mode-invariant on purpose, same reasoning as the header
 * chrome buttons: it should always read as "the highlighted one."
 */
export function getRankedBarPalette(theme: ThemeMode): RankedBarPalette {
  const anchors = RANK_ANCHORS[theme];
  return {
    colorForRank: (index, total) => {
      const t = total <= 1 ? 0 : index / (total - 1);
      return lerpHex(anchors.light, anchors.dark, t);
    },
    activeFill: ACTIVE_FILL,
    activeBorder: ACTIVE_BORDER,
  };
}
