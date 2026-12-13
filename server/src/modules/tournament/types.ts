export type TournamentStatus = 'registering' | 'checkin' | 'live' | 'finished';

export interface TournamentParticipant {
  userId: string;
  username: string;
  level: number;
  isVip: boolean;
  avatarId: string;
  isBot: boolean;
  checkedIn: boolean;
}

export interface BracketSlot {
  userId: string;
  username: string;
  level: number;
  isBot: boolean;
  checkedIn: boolean;
}

export interface BracketMatch {
  id: string;
  round: 1 | 2 | 3 | 4 | 5 | 6; // ۱: یک‌سی‌ودوم (۶۴) تا ۶: فینال (۲)
  matchIndex: number;
  playerA: BracketSlot | null;
  playerB: BracketSlot | null;
  isBye: boolean;
  winnerSide: 'A' | 'B' | null;
  winReason?: 'played' | 'bye' | 'forfeit';
  scoreA: number;
  scoreB: number;
  status: 'pending' | 'ready' | 'live' | 'finished';
}

export interface DailyTournament {
  id: string;
  cupName: string;
  cityName: string;
  startHour: 14 | 18 | 23;
  scheduledAt: number;
  regClosesAt: number;
  checkinOpensAt: number;
  capacity: 64;
  entryTickets: number;
  minLevel: number;
  prizePoolCoins: number;
  status: TournamentStatus;
  participants: TournamentParticipant[];
  currentRound: 1 | 2 | 3 | 4 | 5 | 6;
  bracket: BracketMatch[];
  championName: string | null;
  silverName: string | null;
  bronzeName: string | null;
}

export interface ChampionHistoryItem {
  id: string;
  cupName: string;
  startHour: 14 | 18 | 23;
  jalaliDate: string;
  totalPrizeCoins: number;
  playerCount: number;
  goldWinner: string;
  silverWinner: string;
  bronzeWinner: string;
}

export interface MedalLeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  level: number;
  isVip: boolean;
  avatarId: string;
  gold: number;
  silver: number;
  bronze: number;
}
