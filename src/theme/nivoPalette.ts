import type { ThemeMode } from "../components/ThemeProvider/ThemeProvider";

/**
 * Categorical/data-encoding colors for Nivo's `colors` prop and any
 * `from: "color"` / `modifiers` derived styling (e.g. hover shades, bar
 * borders). These must be literal hex values, not `var(...)` strings —
 * Nivo runs them through `d3-color` for color math, which can't resolve
 * CSS custom properties.
 *
 * Fixed 8-hue order from the `dataviz` skill's validated reference
 * palette (`node scripts/validate_palette.js`) — light passes chroma
 * floor/CVD-separation/normal-vision-floor, worst adjacent ΔE 9.1
 * (light) / 8.4 (dark); three light-mode slots (aqua/orange/yellow) sit
 * below 3:1 contrast, which is why any chart using this palette must
 * ship the "relief" the skill requires: visible direct labels or a
 * table view, never color alone. The dark column is the same eight hues
 * stepped for the dark surface, not a separate palette. Order is the
 * CVD-safety mechanism — never cycle/reorder it per chart.
 */
const CATEGORICAL_HEX: Record<ThemeMode, string[]> = {
  light: [
    "#2a78d6", // blue
    "#eb6834", // orange
    "#1baf7a", // aqua
    "#eda100", // yellow
    "#e87ba4", // magenta
    "#008300", // green
    "#4a3aa7", // violet
    "#e34948", // red
  ],
  dark: [
    "#3987e5",
    "#d95926",
    "#199e70",
    "#c98500",
    "#d55181",
    "#008300",
    "#9085e9",
    "#e66767",
  ],
};

export function getNivoColors(theme: ThemeMode): string[] {
  return CATEGORICAL_HEX[theme];
}

const MUTE_TARGET = "#898781"; // dataviz skill's mode-invariant muted-ink token

/**
 * De-emphasized variant of each categorical hue — same order/length as
 * `getNivoColors`, each slot blended toward a neutral gray rather than
 * flattened to one shared gray, so de-emphasized series (e.g.
 * `LeagueBumpChart`'s non-active lines once an identity is selected)
 * stay distinguishable from each other while still visibly stepping
 * back from a fully "active" mark.
 */
export function getMutedNivoColors(theme: ThemeMode): string[] {
  return CATEGORICAL_HEX[theme].map((hex) => lerpHex(hex, MUTE_TARGET, 0.8));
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

/**
 * The mode-invariant "this is you" accent, shared by every chart that
 * marks an identity's own mark distinctly from the rest of its data
 * colors (see `RankedBarChart`'s `activeBorder`, and the equivalent use
 * in `LeagueBumpChart`).
 */
export function getActiveAccentHex(): string {
  return ACTIVE_BORDER;
}

export interface RankedBarPalette {
  colorForRank: (index: number, total: number) => string;
  colorForValue: (value: number, max: number) => string;
  activeFill: string;
  activeBorder: string;
  segmentBorder: string;
}

/**
 * Ordinal, single-hue ramp (dataviz skill: rank in a sequence → monotone
 * lightness steps of one hue), not a categorical palette — used by
 * `RankedBarChart` so every bar chart in the app gets this coloring
 * automatically instead of it being redone per chart. `colorForRank`
 * interpolates linearly between the mode's two anchors by
 * `index / (total - 1)`; same-hue endpoints already vary monotonically in
 * lightness, so a plain RGB lerp is enough (no OKLab math needed here).
 * `colorForValue` is the same ramp driven by a continuous magnitude
 * instead of a discrete rank — used by `RankedBarChart`'s segmented mode
 * to color each segment by where it *ends* on the shared axis (dark near
 * zero, brightest only at the chart's overall max — so only the single
 * longest bar's final segment ever reaches full brightness), rather than
 * by its position within its own bar.
 * `activeFill`/`activeBorder` mark the "this is you" bar distinctly from
 * the rank ramp — mode-invariant on purpose, same reasoning as the header
 * chrome buttons: it should always read as "the highlighted one."
 * `segmentBorder` is the ramp's own dark anchor, reused as a fixed border
 * color for every segment of a stacked/segmented bar (see
 * `RankedBarChart`'s segmented mode) — distinct from `activeBorder`, which
 * stays reserved for "this is you" so the two signals never collide.
 */
export function getRankedBarPalette(theme: ThemeMode): RankedBarPalette {
  const anchors = RANK_ANCHORS[theme];
  return {
    colorForRank: (index, total) => {
      const t = total <= 1 ? 0 : index / (total - 1);
      return lerpHex(anchors.light, anchors.dark, t);
    },
    colorForValue: (value, max) => {
      const t = max <= 0 ? 0 : Math.min(1, Math.max(0, value / max));
      return lerpHex(anchors.dark, anchors.light, t);
    },
    activeFill: ACTIVE_FILL,
    activeBorder: ACTIVE_BORDER,
    segmentBorder: anchors.dark,
  };
}
