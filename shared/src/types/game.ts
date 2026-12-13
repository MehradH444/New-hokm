export type Suit = 'spades' | 'hearts' | 'clubs' | 'diamonds';

export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export type SeatIndex = 0 | 1 | 2 | 3;

export type TeamId = 'A' | 'B';

export type HakemMethod =
  | 'random'
  | 'right_of_host'
  | 'first_ace'
  | 'highest_level';

export type TargetHands = 2 | 3 | 5 | 7 | 9 | 11 | 13;

export type GamePhase =
  | 'WAITING'
  | 'DETERMINING_HAKEM'
  | 'DEALING_FIRST_5'
  | 'SELECTING_HOKM'
  | 'DEALING_REMAINING_8'
  | 'PLAYING'
  | 'HAND_OVER'
  | 'MATCH_OVER';

export type HandOutcomeType = 'NORMAL' | 'KOT' | 'HAKEM_KOT';

export interface PlayerSlot {
  seat: SeatIndex;
  userId: string;
  username: string;
  level: number;
  isBot: boolean;
  isVip: boolean;
  isConnected: boolean;
  avatarId: string;
  frameId: string;
  cardBackId: string;
  reshuffleUsedInMatch: boolean;
}

export interface MatchConfig {
  matchId: string;
  targetHands: TargetHands;
  hakemMethod: HakemMethod;
  hostSeat: SeatIndex;
  entryFeeCoins: number;
  turnTimeoutSec: number;
  hokmTimeoutSec: number;
  allowChat: boolean;
  allowVoice: boolean;
  mode: 'quick' | 'private' | 'tournament';
  tier?: 'normal' | 'advanced' | 'pro' | 'legendary';
}

export interface PlayedCard {
  seat: SeatIndex;
  card: Card;
  playedAt: number;
}

export interface TrickRecord {
  trickNumber: number;
  leadSeat: SeatIndex;
  leadSuit: Suit;
  plays: PlayedCard[];
  winnerSeat: SeatIndex;
  winnerTeam: TeamId;
}

export interface HandRecord {
  handNumber: number;
  hakemSeat: SeatIndex;
  hakemTeam: TeamId;
  hokmSuit: Suit;
  tricksWon: Record<TeamId, number>;
  winnerTeam: TeamId;
  outcome: HandOutcomeType;
  pointsAwarded: 1 | 2 | 3;
  tricks: TrickRecord[];
}

export interface FirstAceDraw {
  seat: SeatIndex;
  card: Card;
}

export type ReplayEvent =
  | { type: 'MATCH_START'; timestamp: number; config: MatchConfig; players: PlayerSlot[] }
  | { type: 'FIRST_ACE_DRAWS'; timestamp: number; draws: FirstAceDraw[]; hakemSeat: SeatIndex }
  | { type: 'HAKEM_SELECTED'; timestamp: number; handNumber: number; hakemSeat: SeatIndex; method: HakemMethod }
  | { type: 'DEAL_FIRST_5'; timestamp: number; handNumber: number; hands: Record<SeatIndex, Card[]> }
  | { type: 'RESHUFFLE_USED'; timestamp: number; handNumber: number; bySeat: SeatIndex }
  | { type: 'HOKM_CHOSEN'; timestamp: number; handNumber: number; hakemSeat: SeatIndex; suit: Suit }
  | { type: 'DEAL_REMAINING_8'; timestamp: number; handNumber: number; hands: Record<SeatIndex, Card[]> }
  | { type: 'CARD_PLAYED'; timestamp: number; handNumber: number; trickNumber: number; seat: SeatIndex; card: Card }
  | { type: 'TRICK_COMPLETED'; timestamp: number; handNumber: number; trick: TrickRecord }
  | { type: 'HAND_COMPLETED'; timestamp: number; hand: HandRecord; matchScore: Record<TeamId, number> }
  | { type: 'MATCH_COMPLETED'; timestamp: number; winnerTeam: TeamId; matchScore: Record<TeamId, number> };

export interface ReplayLog {
  matchId: string;
  createdAt: number;
  finishedAt?: number;
  config: MatchConfig;
  players: PlayerSlot[];
  events: ReplayEvent[];
}

export interface GameState {
  config: MatchConfig;
  phase: GamePhase;
  players: Record<SeatIndex, PlayerSlot>;
  handNumber: number;
  hakemSeat: SeatIndex;
  firstAceDraws: FirstAceDraw[];
  hokmSuit: Suit | null;
  hands: Record<SeatIndex, Card[]>;
  remainingDeck: Card[];
  currentTurn: SeatIndex;
  trickLeadSeat: SeatIndex;
  currentTrick: PlayedCard[];
  completedTricksInHand: TrickRecord[];
  handTricks: Record<TeamId, number>;
  matchScore: Record<TeamId, number>;
  completedHands: HandRecord[];
  lastHandRecord: HandRecord | null;
  matchWinnerTeam: TeamId | null;
  turnDeadlineAt: number | null;
}

export interface ClientGameState {
  config: MatchConfig;
  phase: GamePhase;
  players: Record<SeatIndex, PlayerSlot>;
  viewerSeat: SeatIndex | 'spectator';
  handNumber: number;
  hakemSeat: SeatIndex;
  firstAceDraws: FirstAceDraw[];
  hokmSuit: Suit | null;
  myHand: Card[];
  cardCounts: Record<SeatIndex, number>;
  legalCardIds: string[];
  currentTurn: SeatIndex;
  trickLeadSeat: SeatIndex;
  currentTrick: PlayedCard[];
  handTricks: Record<TeamId, number>;
  matchScore: Record<TeamId, number>;
  lastTrick: TrickRecord | null;
  lastHandRecord: HandRecord | null;
  matchWinnerTeam: TeamId | null;
  turnDeadlineAt: number | null;
  canUseReshuffle: boolean;
}

export interface MoveValidationResult {
  valid: boolean;
  reason?: string;
}
