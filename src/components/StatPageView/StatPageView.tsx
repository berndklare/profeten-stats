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
import { IdentityPicker } from "../IdentityPicker/IdentityPicker";
import { useIdentity } from "../IdentityProvider/IdentityProvider";
import { JumpMenuPanel, JumpMenuTrigger } from "../JumpMenu/JumpMenu";
import { PageDots } from "../PageDots/PageDots";
import { Pager } from "../Pager/Pager";
import styles from "./StatPageView.module.css";

export function StatPageView() {
  const page = statRoute.useLoaderData();
  const navigate = useNavigate();
  const { hasChosen } = useIdentity();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(() => !hasChosen);

  const currentIndex = getStatIndex(page.slug);
  const navEnabled = !menuOpen && !pickerOpen;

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
    enabled: navEnabled,
  });

  const swipeRef = useSwipeNavigation<HTMLDivElement>({
    onSwipeLeft: goNext,
    onSwipeRight: goPrev,
    enabled: navEnabled,
  });

  const Page = page.Component;

  return (
    <Flex direction="column" height="100svh">
      <Box
        position="sticky"
        top="0"
        style={{ zIndex: 10 }}
        className="chromeBar"
      >
        <Flex asChild align="center" justify="between" gap="3" px="4" py="3">
          <header>
            <JumpMenuTrigger onClick={() => setMenuOpen((open) => !open)} />
            <Flex direction="column" align="center" gap="0">
              <Text size="3" weight="bold" className={styles.brandTitle}>
                Garmannstun
              </Text>
              <Text size="1" className={styles.brandSubtitle}>
                VM-tipping · 12 deltakere
              </Text>
            </Flex>
            <IdentityPicker open={pickerOpen} onOpenChange={setPickerOpen} />
          </header>
        </Flex>
        <JumpMenuPanel
          open={menuOpen}
          currentSlug={page.slug}
          onNavigate={() => setMenuOpen(false)}
        />
      </Box>
      <Flex
        direction="column"
        flexGrow="1"
        minHeight="0"
        gap="2"
        p="4"
        width="100%"
        maxWidth="720px"
        mx="auto"
        ref={swipeRef}
      >
        <Flex direction="column" flexGrow="1" minHeight="0" width="100%">
          <Page />
        </Flex>
        <PageDots currentIndex={currentIndex} total={STAT_PAGES.length} />
      </Flex>
      <Pager
        currentIndex={currentIndex}
        total={STAT_PAGES.length}
        onPrev={goPrev}
        onNext={goNext}
      />
    </Flex>
  );
}
