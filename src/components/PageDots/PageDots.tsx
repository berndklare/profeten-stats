import { Flex } from "@radix-ui/themes";
import styles from "./PageDots.module.css";

interface PageDotsProps {
  currentIndex: number;
  total: number;
}

export function PageDots({ currentIndex, total }: PageDotsProps) {
  return (
    <Flex justify="center" gap="2" py="2">
      {Array.from({ length: total }, (_, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: dots have no identity beyond position; the list length is static
          key={index}
          className={styles.dot}
          data-active={index === currentIndex}
        />
      ))}
    </Flex>
  );
}
