import { Theme } from "@radix-ui/themes";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

export type ThemeMode = "light" | "dark";

const STORAGE_KEY = "profeten-theme";

function getInitialTheme(): ThemeMode {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") {
    return stored;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  /**
   * A DOM node inside the themed `.radix-themes` subtree. Any raw Radix
   * Primitive that portals content (Dialog, Popover, etc.) must portal into
   * this instead of the default `document.body` — portalling outside the
   * `.radix-themes` wrapper means the portaled content can't see Radix's
   * CSS custom properties (`--color-panel-solid`, `--gray-*`, ...), since
   * those are only defined on that wrapper and its descendants.
   */
  portalContainer: HTMLDivElement | null;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [portalContainer, setPortalContainer] = useState<HTMLDivElement | null>(
    null,
  );

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((current) => (current === "light" ? "dark" : "light"));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, portalContainer }}>
      <Theme
        accentColor="teal"
        radius="full"
        scaling="100%"
        panelBackground="solid"
        appearance={theme}
      >
        {children}
        <div ref={setPortalContainer} />
      </Theme>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
