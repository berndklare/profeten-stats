import { HamburgerMenuIcon } from "@radix-ui/react-icons";
import { Flex, Heading, Switch, Text } from "@radix-ui/themes";
import { Link } from "@tanstack/react-router";
import { STAT_PAGES } from "../../stats/statPages";
import { HeaderIconButton } from "../HeaderIconButton/HeaderIconButton";
import { useTheme } from "../ThemeProvider/ThemeProvider";
import styles from "./JumpMenu.module.css";

interface JumpMenuTriggerProps {
  onClick: () => void;
}

/** The hamburger button — lives in the header's top row. */
export function JumpMenuTrigger({ onClick }: JumpMenuTriggerProps) {
  return (
    <HeaderIconButton aria-label="Åpne meny" onClick={onClick}>
      <HamburgerMenuIcon />
    </HeaderIconButton>
  );
}

interface JumpMenuPanelProps {
  open: boolean;
  currentSlug: string;
  onNavigate: () => void;
}

/**
 * Renders as a full-width sibling below the header's top row, inside the
 * same `chromeBar`-colored wrapper — a plain `max-height` transition, not
 * a Dialog/Portal. Clicking the hamburger should feel like the header
 * itself expanding downward, pushing page content down, not an overlay
 * floating on top of it.
 */
export function JumpMenuPanel({
  open,
  currentSlug,
  onNavigate,
}: JumpMenuPanelProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div
      className={styles.panel}
      style={{ maxHeight: open ? "600px" : "0px" }}
      inert={!open}
    >
      <Flex direction="column" gap="1" px="4" pb="4">
        <Heading as="h2" size="4" mb="1" className={styles.panelHeading}>
          Statistikk
        </Heading>
        <Text as="p" size="2" mb="2" className={styles.panelSubtext}>
          Velg en side å gå til.
        </Text>
        <Flex asChild direction="column" gap="1">
          <nav aria-label="Sider">
            {STAT_PAGES.map((page) => (
              <Link
                key={page.slug}
                to="/$statSlug"
                params={{ statSlug: page.slug }}
                className={styles.link}
                data-active={page.slug === currentSlug}
                onClick={onNavigate}
              >
                {page.titleNo}
              </Link>
            ))}
          </nav>
        </Flex>
        <Flex
          align="center"
          justify="between"
          gap="3"
          mt="3"
          pt="3"
          className={styles.themeRow}
        >
          <Text size="3" className={styles.themeRowText}>
            Mørkt tema
          </Text>
          <Switch
            checked={theme === "dark"}
            onCheckedChange={() => toggleTheme()}
            aria-label="Mørkt tema"
          />
        </Flex>
      </Flex>
    </div>
  );
}
