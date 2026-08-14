import { type ButtonHTMLAttributes, forwardRef } from "react";
import styles from "./HeaderIconButton.module.css";

/**
 * A circular icon button styled to sit legibly on the shell header's dark
 * teal gradient (light chip, accent-colored icon) — regardless of light/dark
 * site theme, since the header gradient is itself mode-invariant. Radix
 * Themes' own `IconButton` variants are mode-aware (assuming a page
 * background, not a fixed-dark chrome), and it's a "closed" component not
 * meant to be fought via CSS overrides, so this is a plain native button
 * instead, following the same pattern as `LeagueTablePage`'s `SortButton`.
 * Forwards ref so it works as a `Dialog.Trigger asChild` target.
 */
export const HeaderIconButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement>
>(function HeaderIconButton({ className, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={className ? `${styles.button} ${className}` : styles.button}
      {...props}
    />
  );
});
