import type {
  LeagueTableOverTimeData,
  OverTimeMatch,
  OverTimeStanding,
} from "../../src/types/stats/leagueTableOverTime.ts";
import { readRawJson } from "../lib/io.ts";
import type {
  EventEntry,
  LeagueFile,
  ParticipantEntry,
  ScheduleFile,
  TransformResult,
  UserPredictionsFile,
} from "../lib/types.ts";

const STAGE_LABELS: Record<string, string> = {
  roundOf32: "Sekstendedelsfinale",
  roundOf16: "Åttedelsfinale",
  quarterfinal: "Kvartfinale",
  semifinal: "Semifinale",
  "3rdPlaceFinal": "Bronsefinale",
  final: "Finale",
};

function labelFor(event: EventEntry): string {
  const { tournament } = event;
  if (tournament.stage) {
    return STAGE_LABELS[tournament.stage] ?? tournament.stage;
  }
  return `Gruppespill, runde ${tournament.round}`;
}

function shortNameFor(
  participants: Record<string, ParticipantEntry>,
  participantId: number,
): string {
  const participant = participants[String(participantId)];
  if (!participant) {
    throw new Error(`Unknown participant id ${participantId}`);
  }
  return participant.shortName;
}

function buildMatches(schedule: ScheduleFile): OverTimeMatch[] {
  const events = Object.values(schedule.events);
  events.sort((a, b) => {
    const dateDiff = Date.parse(a.startDate) - Date.parse(b.startDate);
    return dateDiff !== 0 ? dateDiff : a.id - b.id;
  });

  return events.map((event, index) => {
    const [homeId, awayId] = event.participantIds;
    if (homeId === undefined || awayId === undefined) {
      throw new Error(`Event ${event.id} does not have two participants`);
    }
    return {
      matchNumber: index + 1,
      matchId: event.id,
      startDate: event.startDate,
      label: labelFor(event),
      homeCode: shortNameFor(schedule.participants, homeId),
      awayCode: shortNameFor(schedule.participants, awayId),
    };
  });
}

function buildStandings(
  matches: OverTimeMatch[],
  users: { userId: number; predictions: UserPredictionsFile }[],
): OverTimeStanding[] {
  const standings: OverTimeStanding[] = [];
  const cumulativePoints = new Map(users.map((user) => [user.userId, 0]));
  const cumulativeFulltreffer = new Map(users.map((user) => [user.userId, 0]));

  for (const match of matches) {
    for (const user of users) {
      const prediction =
        user.predictions.userPredictions[String(match.matchId)];
      if (prediction) {
        cumulativePoints.set(
          user.userId,
          (cumulativePoints.get(user.userId) ?? 0) + prediction.result.points,
        );
        if (prediction.result.type === "correct") {
          cumulativeFulltreffer.set(
            user.userId,
            (cumulativeFulltreffer.get(user.userId) ?? 0) + 1,
          );
        }
      }
    }

    const ranked = [...users].sort((a, b) => {
      const pointsDiff =
        (cumulativePoints.get(b.userId) ?? 0) -
        (cumulativePoints.get(a.userId) ?? 0);
      if (pointsDiff !== 0) {
        return pointsDiff;
      }
      const fulltrefferDiff =
        (cumulativeFulltreffer.get(b.userId) ?? 0) -
        (cumulativeFulltreffer.get(a.userId) ?? 0);
      if (fulltrefferDiff !== 0) {
        return fulltrefferDiff;
      }
      return a.userId - b.userId;
    });

    ranked.forEach((user, index) => {
      standings.push({
        userId: user.userId,
        matchNumber: match.matchNumber,
        cumulativePoints: cumulativePoints.get(user.userId) ?? 0,
        fulltreffer: cumulativeFulltreffer.get(user.userId) ?? 0,
        rank: index + 1,
      });
    });
  }

  return standings;
}

function validateFinalRanks(
  standings: OverTimeStanding[],
  matches: OverTimeMatch[],
  league: LeagueFile,
): void {
  const lastMatch = matches[matches.length - 1];
  if (!lastMatch) {
    return;
  }
  const finalRanks = new Map(
    standings
      .filter((row) => row.matchNumber === lastMatch.matchNumber)
      .map((row) => [row.userId, row.rank]),
  );
  for (const entry of league.standings) {
    const computedRank = finalRanks.get(entry.userId);
    if (computedRank !== entry.rank) {
      console.warn(
        `leagueTableOverTime: rank mismatch for user ${entry.userId} — official rank ${entry.rank}, computed ${computedRank}`,
      );
    }
  }
}

export default async function run(): Promise<
  TransformResult<LeagueTableOverTimeData>
> {
  const schedule = readRawJson<ScheduleFile>("schedule.json");
  const league = readRawJson<LeagueFile>("league_9055.json");

  const matches = buildMatches(schedule);

  const users = league.standings.map((entry) => ({
    userId: entry.userId,
    predictions: readRawJson<UserPredictionsFile>(
      `user_predictions/${entry.userId}.json`,
    ),
  }));

  const standings = buildStandings(matches, users);
  validateFinalRanks(standings, matches, league);

  return {
    filename: "leagueTableOverTime.json",
    data: { matches, standings },
  };
}
