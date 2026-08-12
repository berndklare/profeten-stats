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
 * Forward-looking scaffolding: no chart exists yet to visually verify
 * this against (page 1 is a plain table). Revisit alongside the `dataviz`
 * guidance when the first real chart (e.g. the league-table-over-time
 * bump chart) is built.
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
