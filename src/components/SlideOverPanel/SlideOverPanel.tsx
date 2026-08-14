import * as Dialog from "@radix-ui/react-dialog";
import { Flex } from "@radix-ui/themes";
import type { ReactNode } from "react";
import { useTheme } from "../ThemeProvider/ThemeProvider";
import styles from "./SlideOverPanel.module.css";

interface SlideOverPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side: "right" | "bottom";
  trigger: ReactNode;
  children: ReactNode;
}

export function SlideOverPanel({
  open,
  onOpenChange,
  side,
  trigger,
  children,
}: SlideOverPanelProps) {
  const { portalContainer } = useTheme();

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal container={portalContainer}>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content asChild>
          {side === "right" ? (
            <Flex
              direction="column"
              position="fixed"
              top="0"
              right="0"
              bottom="0"
              width="min(320px, 85vw)"
              p="5"
              overflowY="auto"
              className={styles.panel}
              data-side="right"
            >
              {children}
            </Flex>
          ) : (
            <Flex
              direction="column"
              position="fixed"
              left="0"
              right="0"
              bottom="0"
              maxHeight="88vh"
              p="5"
              overflowY="auto"
              className={styles.panel}
              data-side="bottom"
            >
              {children}
            </Flex>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
