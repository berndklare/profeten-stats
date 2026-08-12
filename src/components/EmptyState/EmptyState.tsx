import { Flex, Heading, Text } from "@radix-ui/themes";
import type { ReactNode } from "react";

interface EmptyStateProps {
  heading: string;
  message: string;
  action?: ReactNode;
}

export function EmptyState({ heading, message, action }: EmptyStateProps) {
  return (
    <Flex
      direction="column"
      align="center"
      justify="center"
      gap="3"
      px="4"
      py="5"
      style={{ minHeight: "50vh" }}
    >
      <Heading as="h1" size="7" align="center">
        {heading}
      </Heading>
      <Text color="gray" size="4" align="center">
        {message}
      </Text>
      {action}
    </Flex>
  );
}
