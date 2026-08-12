import { Box, Flex, Text } from "@radix-ui/themes";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { useKeyboardNavigation } from "../../hooks/useKeyboardNavigation";
import { useSwipeNavigation } from "../../hooks/useSwipeNavigation";
import { statRoute } from "../../router";
import {
  getAdjacentSlug,
  getStatIndex,
  type NavigationDirection,
  STAT_PAGES,
} from "../../stats/statPages";
import { JumpMenu } from "../JumpMenu/JumpMenu";
import { Pager } from "../Pager/Pager";
import { ThemeToggle } from "../ThemeToggle/ThemeToggle";
import styles from "./StatPageView.module.css";

export function StatPageView() {
  const page = statRoute.useLoaderData();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const currentIndex = getStatIndex(page.slug);

  const goTo = useCallback(
    (direction: NavigationDirection) => {
      const targetSlug = getAdjacentSlug(page.slug, direction);
      navigate({ to: "/$statSlug", params: { statSlug: targetSlug } });
    },
    [navigate, page.slug],
  );

  const goPrev = useCallback(() => goTo("prev"), [goTo]);
  const goNext = useCallback(() => goTo("next"), [goTo]);

  useKeyboardNavigation({
    onPrev: goPrev,
    onNext: goNext,
    enabled: !menuOpen,
  });

  const swipeRef = useSwipeNavigation<HTMLDivElement>({
    onSwipeLeft: goNext,
    onSwipeRight: goPrev,
    enabled: !menuOpen,
  });

  const Page = page.Component;

  return (
    <Flex direction="column" minHeight="100svh">
      <Flex
        asChild
        align="center"
        justify="between"
        gap="3"
        px="4"
        py="3"
        position="sticky"
        top="0"
        style={{ zIndex: 10 }}
        className={styles.header}
      >
        <header>
          <JumpMenu
            open={menuOpen}
            onOpenChange={setMenuOpen}
            currentSlug={page.slug}
          />
          <Text size="3" weight="bold">
            {page.titleNo}
          </Text>
          <ThemeToggle />
        </header>
      </Flex>
      <Box flexGrow="1" ref={swipeRef}>
        <Page />
      </Box>
      <Pager
        currentIndex={currentIndex}
        total={STAT_PAGES.length}
        onPrev={goPrev}
        onNext={goNext}
      />
    </Flex>
  );
}
