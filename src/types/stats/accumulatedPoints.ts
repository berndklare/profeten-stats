export interface AccumulatedPointsMatch {
  matchNumber: number;
  matchId: number;
  startDate: string;
  label: string;
  homeCode: string;
  awayCode: string;
}

export interface AccumulatedPointsRow {
  userId: number;
  matchNumber: number;
  cumulativePoints: number;
  fulltreffer: number;
}

export interface AccumulatedPointsData {
  matches: AccumulatedPointsMatch[];
  standings: AccumulatedPointsRow[];
}
