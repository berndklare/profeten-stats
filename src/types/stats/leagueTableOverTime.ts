export interface OverTimeMatch {
  matchNumber: number;
  matchId: number;
  startDate: string;
  label: string;
  homeCode: string;
  awayCode: string;
}

export interface OverTimeStanding {
  userId: number;
  matchNumber: number;
  cumulativePoints: number;
  fulltreffer: number;
  rank: number;
}

export interface LeagueTableOverTimeData {
  matches: OverTimeMatch[];
  standings: OverTimeStanding[];
}
