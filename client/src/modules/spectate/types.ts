import type { MatchConfig, QuickMatchTierConfig, SeatIndex } from '@hokm-master/shared';

export type SpectateFilterId =
  | 'newest'
  | 'friends'
  | 'tournaments'
  | 'casual'
  | 'normal'
  | 'advanced'
  | 'pro'
  | 'legendary';

export interface LiveMatchSummary {
  matchId: string;
  mode: MatchConfig['mode'];
  tier: QuickMatchTierConfig['id'];
  tierLabelFa: string;
  entryFeeCoins: number;
  targetHands: number;
  handNumber: number;
  matchScore: { A: number; B: number };
  handTricks: { A: number; B: number };
  spectatorCount: number;
  startedAt: number;
  players: Array<{
    seat: SeatIndex;
    userId: string;
    username: string;
    level: number;
    avatarId: string;
    frameId: string;
    isVip: boolean;
  }>;
}
