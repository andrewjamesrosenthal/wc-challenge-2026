// Shared types across the World Cup Challenge app

export type { MatchRound, MatchStatus, TournamentStatus, EntryStatus, PoolStatus, PoolRole } from "@prisma/client";

export interface TeamWithGroup {
  id: string;
  name: string;
  shortName: string;
  flagEmoji?: string | null;
  groupId: string;
  groupName: string;
}

export interface GroupWithTeams {
  id: string;
  name: string;
  teams: Array<{
    id: string;
    name: string;
    shortName: string;
    flagEmoji?: string | null;
    fifaRanking?: number | null;
  }>;
  officialStandings?: Array<{
    position: number;
    teamId: string;
    points?: number;
    goalDiff?: number;
    goalsFor?: number;
    goalsAgainst?: number;
  }>;
}

export interface EntryGroupPick {
  groupId: string;
  groupName: string;
  position1TeamId?: string | null;
  position2TeamId?: string | null;
  position3TeamId?: string | null;
  position4TeamId?: string | null;
}

export interface KnockoutMatchWithPick {
  matchId: string;
  round: string;
  matchNumber: number;
  homeTeamSlot: string;
  awayTeamSlot: string;
  homeTeamId?: string | null;
  awayTeamId?: string | null;
  homeTeamName?: string | null;
  awayTeamName?: string | null;
  homeTeamFlag?: string | null;
  awayTeamFlag?: string | null;
  pickedTeamId?: string | null;
  isCorrect?: boolean | null;
  pointsEarned?: number;
  status: string;
  winnerId?: string | null;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  userName: string;
  userImage?: string | null;
  entryId: string;
  entryName: string;
  totalScore: number;
  correctPicks: number;
  maxPossible: number;
  championPickId?: string | null;
  championPickName?: string | null;
  championPickFlag?: string | null;
}

export interface PoolSummary {
  id: string;
  name: string;
  slug: string;
  isPublic: boolean;
  memberCount: number;
  entryCount: number;
  status: string;
  ownerName: string;
}

export interface EntryCompare {
  entryId: string;
  userName: string;
  entryName: string;
  totalScore: number;
  groupPredictions: EntryGroupPick[];
  thirdPlaceRankings: Array<{ teamId: string; rank: number }>;
  knockoutPicks: Array<{ matchId: string; pickedTeamId: string | null }>;
}
