import path from "node:path";
import type { LeagueTableRow } from "../../src/types/stats/leagueTable.ts";
import { readRawJson } from "../lib/io.ts";
import type {
  LeagueFile,
  TransformResult,
  UserPredictionsFile,
} from "../lib/types.ts";

export default async function run(): Promise<
  TransformResult<LeagueTableRow[]>
> {
  const { league, standings } = readRawJson<LeagueFile>("league_9055.json");
  const adminUserId = league.data.adminUserId;

  const rows: LeagueTableRow[] = standings.map((entry) => {
    const { userPredictions } = readRawJson<UserPredictionsFile>(
      path.join("user_predictions", `${entry.userId}.json`),
    );
    const fulltreffer = Object.values(userPredictions).filter(
      (prediction) => prediction.result.type === "correct",
    ).length;

    return {
      userId: entry.userId,
      rank: entry.rank,
      userName: entry.userName,
      totalPoints: entry.totalPoints,
      fulltreffer,
      isAdmin: entry.userId === adminUserId,
    };
  });

  rows.sort((a, b) => a.rank - b.rank);

  return { filename: "leagueTable.json", data: rows };
}
