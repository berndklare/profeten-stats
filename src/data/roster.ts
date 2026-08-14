import type { LeagueTableRow } from "../types/stats/leagueTable";
import { getPlayerDisplayName } from "./playerNames";
import leagueTable from "./stats/leagueTable.json";

export interface RosterEntry {
  userId: number;
  displayName: string;
}

export const ROSTER: RosterEntry[] = (leagueTable as LeagueTableRow[]).map(
  (row) => ({
    userId: row.userId,
    displayName: getPlayerDisplayName(row.userId, row.userName),
  }),
);
