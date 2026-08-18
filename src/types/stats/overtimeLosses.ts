export type PredictionResultType = "correct" | "partiallyCorrect" | "incorrect";

export interface OvertimeGoalEvent {
  minute: number;
  minutesPlus: number | null;
  side: "home" | "away";
  scorerName: string | null;
  isDecisive: boolean;
}

export interface OvertimeAffectedMatch {
  matchId: number;
  matchNumber: number;
  startDate: string;
  label: string;
  homeCode: string;
  awayCode: string;
  pointsMultiplier: number;
  homeScoreAt90: number;
  awayScoreAt90: number;
  homeScoreFinal: number;
  awayScoreFinal: number;
  goals: OvertimeGoalEvent[];
}

export interface OvertimeLossDetailRow {
  matchId: number;
  userId: number;
  resultTypeAt90: PredictionResultType;
  resultTypeFinal: PredictionResultType;
  pointsAt90: number;
  pointsFinal: number;
  pointsLost: number;
}

export interface OvertimeLossSummaryRow {
  userId: number;
  totalPointsLost: number;
  affectedMatchCount: number;
}

export interface OvertimeLossesData {
  summary: OvertimeLossSummaryRow[];
  detail: OvertimeLossDetailRow[];
  affectedMatches: OvertimeAffectedMatch[];
}
