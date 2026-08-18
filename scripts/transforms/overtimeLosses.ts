import type {
  OvertimeAffectedMatch,
  OvertimeGoalEvent,
  OvertimeLossDetailRow,
  OvertimeLossesData,
  OvertimeLossSummaryRow,
  PredictionResultType,
} from "../../src/types/stats/overtimeLosses.ts";
import { readRawJson } from "../lib/io.ts";
import type {
  EventEntry,
  LeagueFile,
  MatchReportFile,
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

const BASELINE_POINTS: Record<PredictionResultType, number> = {
  correct: 3,
  partiallyCorrect: 2,
  incorrect: 0,
};

interface MatchContext {
  matchNumber: number;
  matchId: number;
  startDate: string;
  label: string;
  homeId: number;
  awayId: number;
  homeCode: string;
  awayCode: string;
  pointsMultiplier: number;
}

interface ScoreLine {
  home: number;
  away: number;
}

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

function buildMatches(schedule: ScheduleFile): MatchContext[] {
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
      homeId,
      awayId,
      homeCode: shortNameFor(schedule.participants, homeId),
      awayCode: shortNameFor(schedule.participants, awayId),
      pointsMultiplier: event.details.predictionsGame?.awardModifier ?? 1,
    };
  });
}

function outcomeOf(score: ScoreLine): "home" | "draw" | "away" {
  if (score.home > score.away) {
    return "home";
  }
  if (score.home < score.away) {
    return "away";
  }
  return "draw";
}

function classify(predicted: ScoreLine, actual: ScoreLine): PredictionResultType {
  if (predicted.home === actual.home && predicted.away === actual.away) {
    return "correct";
  }
  if (outcomeOf(predicted) === outcomeOf(actual)) {
    return "partiallyCorrect";
  }
  return "incorrect";
}

function finalScoreFor(event: EventEntry, homeId: number, awayId: number): ScoreLine {
  const results = event.results;
  const homeResult = results?.[String(homeId)];
  const awayResult = results?.[String(awayId)];
  if (!homeResult || !awayResult) {
    throw new Error(`Event ${event.id} has no results for both participants`);
  }
  return { home: homeResult.regularTimeScore, away: awayResult.regularTimeScore };
}

/**
 * Builds the chronological goal timeline for a match, restricted to the two
 * ordinary halves (this competition never grades on extra time), and the
 * score snapshot at the 90-minute mark — i.e. before any second-half
 * stoppage-time goal. Half is inferred purely from `elapsed.minutes`: first-
 * half stoppage is `minutes: 45, minutesPlus > 0` (counts toward the 90-
 * minute snapshot); second-half stoppage is `minutes: 90, minutesPlus > 0`
 * (excluded from the snapshot — these are exactly the "decisive" goals).
 */
function buildGoalsAndScoreAt90(
  report: MatchReportFile,
  homeId: number,
  awayId: number,
): { goals: OvertimeGoalEvent[]; scoreAt90: ScoreLine } {
  const goalEntries = report.report
    .filter((entry) => entry.type === "scoreChange")
    .filter((entry) => entry.elapsed.minutes !== undefined && entry.elapsed.minutes <= 90)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const goals: OvertimeGoalEvent[] = [];
  let scoreAt90: ScoreLine = { home: 0, away: 0 };

  for (const entry of goalEntries) {
    const minute = entry.elapsed.minutes;
    if (minute === undefined) {
      continue;
    }
    const minutesPlus = entry.elapsed.minutesPlus ?? null;
    const teamId = entry.participants?.teamId;
    if (teamId === undefined) {
      throw new Error("Goal entry missing participants.teamId");
    }
    const side: "home" | "away" =
      teamId === homeId ? "home" : teamId === awayId ? "away" : (() => {
        throw new Error(`Goal team id ${teamId} matches neither participant`);
      })();
    const isDecisive = minute === 90 && minutesPlus !== null && minutesPlus > 0;
    const scorerId = entry.participants?.goalScorerId;
    const scorerName =
      scorerId !== undefined ? report.participants[String(scorerId)]?.name ?? null : null;

    goals.push({ minute, minutesPlus, side, scorerName, isDecisive });

    if (!isDecisive && entry.currentScores) {
      const home = entry.currentScores[String(homeId)];
      const away = entry.currentScores[String(awayId)];
      if (home !== undefined && away !== undefined) {
        scoreAt90 = { home, away };
      }
    }
  }

  return { goals, scoreAt90 };
}

export default async function run(): Promise<TransformResult<OvertimeLossesData>> {
  const schedule = readRawJson<ScheduleFile>("schedule.json");
  const league = readRawJson<LeagueFile>("league_9055.json");
  const matches = buildMatches(schedule);

  const users = league.standings.map((entry) => ({
    userId: entry.userId,
    predictions: readRawJson<UserPredictionsFile>(
      `user_predictions/${entry.userId}.json`,
    ),
  }));

  const detail: OvertimeLossDetailRow[] = [];
  const affectedMatches: OvertimeAffectedMatch[] = [];
  const totalsByUser = new Map(users.map((user) => [user.userId, 0]));
  const affectedMatchCountByUser = new Map(users.map((user) => [user.userId, 0]));

  for (const match of matches) {
    const event = schedule.events[String(match.matchId)];
    if (!event) {
      throw new Error(`Missing schedule event for match ${match.matchId}`);
    }
    const report = readRawJson<MatchReportFile>(
      `match_reports/${match.matchId}.json`,
    );

    const { goals, scoreAt90 } = buildGoalsAndScoreAt90(
      report,
      match.homeId,
      match.awayId,
    );
    const scoreFinal = finalScoreFor(event, match.homeId, match.awayId);

    if (scoreAt90.home === scoreFinal.home && scoreAt90.away === scoreFinal.away) {
      continue;
    }

    const matchDetailRows: OvertimeLossDetailRow[] = [];

    for (const user of users) {
      const prediction = user.predictions.userPredictions[String(match.matchId)];
      if (!prediction) {
        continue;
      }
      const predicted: ScoreLine = {
        home: prediction.data.homeTeamScore,
        away: prediction.data.awayTeamScore,
      };
      const resultTypeAt90 = classify(predicted, scoreAt90);
      const resultTypeFinal = prediction.result.type;
      const pointsAt90 = BASELINE_POINTS[resultTypeAt90] * match.pointsMultiplier;
      const pointsFinal = prediction.result.points;
      const pointsLost = pointsAt90 - pointsFinal;

      if (pointsLost > 0) {
        matchDetailRows.push({
          matchId: match.matchId,
          userId: user.userId,
          resultTypeAt90,
          resultTypeFinal,
          pointsAt90,
          pointsFinal,
          pointsLost,
        });
      }

      const computedResultTypeFinal = classify(predicted, scoreFinal);
      if (computedResultTypeFinal !== resultTypeFinal) {
        console.warn(
          `overtimeLosses: resultType mismatch for user ${user.userId} on match ${match.matchId} — official ${resultTypeFinal}, computed ${computedResultTypeFinal}`,
        );
      }
    }

    if (matchDetailRows.length === 0) {
      continue;
    }

    detail.push(...matchDetailRows);
    for (const row of matchDetailRows) {
      totalsByUser.set(row.userId, (totalsByUser.get(row.userId) ?? 0) + row.pointsLost);
      affectedMatchCountByUser.set(
        row.userId,
        (affectedMatchCountByUser.get(row.userId) ?? 0) + 1,
      );
    }

    affectedMatches.push({
      matchId: match.matchId,
      matchNumber: match.matchNumber,
      startDate: match.startDate,
      label: match.label,
      homeCode: match.homeCode,
      awayCode: match.awayCode,
      pointsMultiplier: match.pointsMultiplier,
      homeScoreAt90: scoreAt90.home,
      awayScoreAt90: scoreAt90.away,
      homeScoreFinal: scoreFinal.home,
      awayScoreFinal: scoreFinal.away,
      goals,
    });
  }

  const summary: OvertimeLossSummaryRow[] = users.map((user) => ({
    userId: user.userId,
    totalPointsLost: totalsByUser.get(user.userId) ?? 0,
    affectedMatchCount: affectedMatchCountByUser.get(user.userId) ?? 0,
  }));

  return {
    filename: "overtimeLosses.json",
    data: { summary, detail, affectedMatches },
  };
}
