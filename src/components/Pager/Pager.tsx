import { ChevronLeftIcon, ChevronRightIcon } from "@radix-ui/react-icons";
import { Button, Flex, Text } from "@radix-ui/themes";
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
      className={styles.pager}
    >
      <nav aria-label="Sidenavigasjon">
        <Button variant="soft" size="3" onClick={onPrev}>
          <ChevronLeftIcon /> Forrige
        </Button>
        <Text size="2" color="gray">
          {currentIndex + 1} / {total}
        </Text>
        <Button variant="soft" size="3" onClick={onNext}>
          Neste <ChevronRightIcon />
        </Button>
      </nav>
    </Flex>
  );
}
