import { PauseIcon, PlayIcon } from "@radix-ui/react-icons";
import { Flex, IconButton, Slider, Text } from "@radix-ui/themes";

interface RoundScrubberProps {
  value: number;
  max: number;
  playing: boolean;
  onChange: (value: number) => void;
  onTogglePlay: () => void;
  label: string;
}

export function RoundScrubber({
  value,
  max,
  playing,
  onChange,
  onTogglePlay,
  label,
}: RoundScrubberProps) {
  return (
    <Flex direction="column" gap="2" width="100%">
      <Text size="1" color="gray">
        {label}
      </Text>
      <Flex align="center" gap="3" width="100%">
        <IconButton
          variant="soft"
          size="2"
          radius="full"
          onClick={onTogglePlay}
          aria-label={playing ? "Pause" : "Spill av"}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </IconButton>
        <Slider
          value={[value]}
          min={1}
          max={max}
          step={1}
          onValueChange={([next]) => {
            if (next !== undefined) {
              onChange(next);
            }
          }}
          aria-label="Kamp"
          style={{ flexGrow: 1 }}
        />
      </Flex>
    </Flex>
  );
}
