import * as Dialog from "@radix-ui/react-dialog";
import { PersonIcon } from "@radix-ui/react-icons";
import { Avatar, Button, Flex, Grid, Heading, Text } from "@radix-ui/themes";
import { ROSTER } from "../../data/roster";
import { HeaderIconButton } from "../HeaderIconButton/HeaderIconButton";
import { useIdentity } from "../IdentityProvider/IdentityProvider";
import { SlideOverPanel } from "../SlideOverPanel/SlideOverPanel";
import styles from "./IdentityPicker.module.css";

interface IdentityPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function IdentityPicker({ open, onOpenChange }: IdentityPickerProps) {
  const { selectedUserId, hasChosen, setIdentity } = useIdentity();
  const selected = ROSTER.find((entry) => entry.userId === selectedUserId);

  function pick(userId: number | null) {
    setIdentity(userId);
    onOpenChange(false);
  }

  return (
    <SlideOverPanel
      open={open}
      onOpenChange={onOpenChange}
      side="bottom"
      trigger={
        <HeaderIconButton aria-label="Bytt person">
          {selected ? initials(selected.displayName) : <PersonIcon />}
        </HeaderIconButton>
      }
    >
      <Flex direction="column" gap="1" mb="4">
        <Dialog.Title asChild>
          <Heading as="h2" size="4">
            {hasChosen ? "Bytt person" : "Hvem er du?"}
          </Heading>
        </Dialog.Title>
        <Dialog.Description asChild>
          <Text size="2" color="gray">
            {hasChosen
              ? "Velg en annen deltaker — valget lagres i denne nettleseren."
              : "Velg deltakeren du er, så uthever vi dine tall i statistikken."}
          </Text>
        </Dialog.Description>
      </Flex>

      <Grid columns="2" gap="2">
        {ROSTER.map((entry) => (
          <Flex
            key={entry.userId}
            asChild
            align="center"
            gap="2"
            p="2"
            width="100%"
          >
            <button
              type="button"
              className={styles.entry}
              data-active={entry.userId === selectedUserId}
              onClick={() => pick(entry.userId)}
            >
              <Avatar
                fallback={initials(entry.displayName)}
                size="2"
                radius="full"
                color={entry.userId === selectedUserId ? undefined : "gray"}
              />
              <Text
                size="2"
                weight={entry.userId === selectedUserId ? "bold" : "regular"}
                className={styles.entryName}
              >
                {entry.displayName}
              </Text>
            </button>
          </Flex>
        ))}
      </Grid>

      <Flex
        direction="column"
        gap="2"
        mt="4"
        pt="3"
        className={styles.pickerFooter}
      >
        <Button
          variant="outline"
          color="gray"
          size="3"
          onClick={() => pick(null)}
        >
          Ingen av dem
        </Button>
        {hasChosen ? (
          <Button
            variant="soft"
            color="gray"
            size="3"
            onClick={() => onOpenChange(false)}
          >
            Avbryt
          </Button>
        ) : null}
      </Flex>
    </SlideOverPanel>
  );
}
