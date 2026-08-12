import * as Dialog from "@radix-ui/react-dialog";
import { HamburgerMenuIcon } from "@radix-ui/react-icons";
import { Flex, Heading, IconButton, Text } from "@radix-ui/themes";
import { Link } from "@tanstack/react-router";
import { STAT_PAGES } from "../../stats/statPages";
import { useTheme } from "../ThemeProvider/ThemeProvider";
import styles from "./JumpMenu.module.css";

interface JumpMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentSlug: string;
}

export function JumpMenu({ open, onOpenChange, currentSlug }: JumpMenuProps) {
  const { portalContainer } = useTheme();

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>
        <IconButton
          variant="ghost"
          color="gray"
          size="2"
          aria-label="Åpne meny"
        >
          <HamburgerMenuIcon />
        </IconButton>
      </Dialog.Trigger>
      <Dialog.Portal container={portalContainer}>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content asChild>
          <Flex
            direction="column"
            position="fixed"
            top="0"
            right="0"
            bottom="0"
            width="min(320px, 85vw)"
            p="5"
            overflowY="auto"
            className={styles.drawer}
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
          </Flex>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
