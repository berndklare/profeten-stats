export interface StandingEntry {
  userId: number;
  rank: number;
  totalPoints: number;
  totalCorrectPredictions: number;
  userName: string;
}

export interface LeagueFile {
  league: {
    id: number;
    publisher: string;
    data: {
      name: string;
      type: string;
      membersCount: number;
      adminUserId: number;
    };
    isMunicipalityLeague: boolean;
  };
  standings: StandingEntry[];
}

export type PredictionResultType = "correct" | "partiallyCorrect" | "incorrect";

export interface PredictionResult {
  type: PredictionResultType;
  points: number;
}

export interface PredictionEntry {
  data: { awayTeamScore: number; homeTeamScore: number };
  status: string;
  result: PredictionResult;
}

export interface UserPredictionsFile {
  userPredictions: Record<string, PredictionEntry>;
  predictionsGameSeason: Record<string, unknown>;
}

export interface TransformResult<T> {
  filename: string;
  data: T;
}

export type Transform<T> = () => Promise<TransformResult<T>>;
