import { ReloadIcon } from "@radix-ui/react-icons";
import { Box, Flex, Heading, IconButton, Text } from "@radix-ui/themes";
import type { ReactNode } from "react";
import styles from "./StatCard.module.css";

export interface StatCardSide {
  preheader: string;
  header: string;
  description: string;
  footer?: ReactNode;
  children: ReactNode;
}

interface CardFaceProps {
  side: StatCardSide;
  onFlip: () => void;
  flipLabel: string;
}

export function CardFace({ side, onFlip, flipLabel }: CardFaceProps) {
  return (
    <>
      <Flex flexShrink="0" align="start" justify="between" gap="3" p="4" pb="3">
        <Flex direction="column" gap="1" minWidth="0">
          <Text size="1" weight="bold" className={styles.preheader}>
            {side.preheader}
          </Text>
          <Heading as="h2" size="5">
            {side.header}
          </Heading>
          <Text size="2" color="gray">
            {side.description}
          </Text>
        </Flex>
        <IconButton
          variant="soft"
          size="2"
          radius="full"
          onClick={onFlip}
          aria-label={flipLabel}
        >
          <ReloadIcon />
        </IconButton>
      </Flex>
      <Box flexGrow="1" minHeight="0" overflowY="auto" width="100%" px="4">
        {side.children}
      </Box>
      {side.footer ? (
        <Flex
          flexShrink="0"
          align="center"
          justify="between"
          gap="3"
          px="4"
          py="3"
          className={styles.faceFooter}
        >
          {side.footer}
        </Flex>
      ) : null}
    </>
  );
}
