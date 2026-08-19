import playerNames from "./playerNames.json";

interface PlayerNameEntry {
  displayName: string;
  shortName: string;
}

const PLAYER_NAMES = playerNames as Record<string, PlayerNameEntry>;

export function getPlayerDisplayName(
  userId: number,
  fallbackName: string,
): string {
  return PLAYER_NAMES[String(userId)]?.displayName ?? fallbackName;
}

export function getPlayerShortName(
  userId: number,
  fallbackName: string,
): string {
  const entry = PLAYER_NAMES[String(userId)];
  return entry?.shortName ?? entry?.displayName ?? fallbackName;
}
