import playerNames from "./playerNames.json";

const PLAYER_NAMES = playerNames as Record<string, string>;

export function getPlayerDisplayName(
  userId: number,
  fallbackName: string,
): string {
  return PLAYER_NAMES[String(userId)] ?? fallbackName;
}
