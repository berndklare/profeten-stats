import * as Dialog from "@radix-ui/react-dialog";
import { HamburgerMenuIcon } from "@radix-ui/react-icons";
import { Flex, Heading, Switch, Text } from "@radix-ui/themes";
import { Link } from "@tanstack/react-router";
import { STAT_PAGES } from "../../stats/statPages";
import { HeaderIconButton } from "../HeaderIconButton/HeaderIconButton";
import { SlideOverPanel } from "../SlideOverPanel/SlideOverPanel";
import { useTheme } from "../ThemeProvider/ThemeProvider";
import styles from "./JumpMenu.module.css";

interface JumpMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentSlug: string;
}

export function JumpMenu({ open, onOpenChange, currentSlug }: JumpMenuProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <SlideOverPanel
      open={open}
      onOpenChange={onOpenChange}
      side="right"
      trigger={
        <HeaderIconButton aria-label="Åpne meny">
          <HamburgerMenuIcon />
        </HeaderIconButton>
      }
    >
      <Dialog.Title asChild>
        <Heading as="h2" size="4" mb="1">
          Statistikk
        </Heading>
      </Dialog.Title>
      <Dialog.Description asChild>
        <Text as="p" color="gray" size="2" mb="4">
          Velg en side å gå til.
        </Text>
      </Dialog.Description>
      <Flex asChild direction="column" gap="1">
        <nav>
          {STAT_PAGES.map((page) => (
            <Dialog.Close key={page.slug} asChild>
              <Link
                to="/$statSlug"
                params={{ statSlug: page.slug }}
                className={styles.link}
                data-active={page.slug === currentSlug}
              >
                {page.titleNo}
              </Link>
            </Dialog.Close>
          ))}
        </nav>
      </Flex>
      <Flex
        asChild
        align="center"
        justify="between"
        gap="3"
        mt="4"
        pt="3"
        className={styles.themeRow}
      >
        <div>
          <Text size="3">Mørkt tema</Text>
          <Switch
            checked={theme === "dark"}
            onCheckedChange={() => toggleTheme()}
            aria-label="Mørkt tema"
          />
        </div>
      </Flex>
    </SlideOverPanel>
  );
}
