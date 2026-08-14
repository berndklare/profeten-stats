import { ChevronLeftIcon, ChevronRightIcon } from "@radix-ui/react-icons";
import { Flex } from "@radix-ui/themes";
import styles from "./Pager.module.css";

interface PagerProps {
  currentIndex: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}

export function Pager({ currentIndex, total, onPrev, onNext }: PagerProps) {
  return (
    <Flex
      asChild
      align="center"
      justify="between"
      gap="3"
      px="4"
      py="3"
      position="sticky"
      bottom="0"
      className="chromeBar"
    >
      <nav aria-label="Sidenavigasjon">
        <button type="button" className={styles.navButton} onClick={onPrev}>
          <ChevronLeftIcon /> Forrige
        </button>
        <span className={styles.counter}>
          {currentIndex + 1} / {total}
        </span>
        <button type="button" className={styles.navButton} onClick={onNext}>
          Neste <ChevronRightIcon />
        </button>
      </nav>
    </Flex>
  );
}
