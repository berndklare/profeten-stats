import * as RadixDialog from "@radix-ui/react-dialog";
import { Flex } from "@radix-ui/themes";
import type { ReactNode } from "react";
import { useTheme } from "../ThemeProvider/ThemeProvider";
import styles from "./Dialog.module.css";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactNode;
  children: ReactNode;
}

/**
 * Generic centered modal, styled to match the app's design (rounded,
 * panel background, accent-aware shadow) — the centered-dialog counterpart
 * to `SlideOverPanel`'s sliding panel. Doesn't own `Dialog.Title`/
 * `Description` — callers render their own heading structure as children,
 * since that content genuinely differs per caller.
 */
export function Dialog({ open, onOpenChange, trigger, children }: DialogProps) {
  const { portalContainer } = useTheme();

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>
      <RadixDialog.Portal container={portalContainer}>
        <RadixDialog.Overlay className={styles.overlay} />
        <RadixDialog.Content asChild>
          <Flex direction="column" p="5" className={styles.content}>
            {children}
          </Flex>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
