import type { Rank, SeatIndex, Suit, TargetHands, TeamId } from '../types/game.js';

export const SUITS: readonly Suit[] = ['spades', 'hearts', 'clubs', 'diamonds'] as const;

export const RANKS: readonly Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const;

export const VALID_TARGET_HANDS: readonly TargetHands[] = [2, 3, 5, 7, 9, 11, 13] as const;

export const SUIT_META: Record<
  Suit,
  { symbol: string; nameFa: string; nameEn: string; color: 'red' | 'black'; sortOrder: number }
> = {
  spades: { symbol: '♠', nameFa: 'پیک', nameEn: 'Spades', color: 'black', sortOrder: 0 },
  hearts: { symbol: '♥', nameFa: 'دل', nameEn: 'Hearts', color: 'red', sortOrder: 1 },
  clubs: { symbol: '♣', nameFa: 'گشنیز', nameEn: 'Clubs', color: 'black', sortOrder: 2 },
  diamonds: { symbol: '♦', nameFa: 'خشت', nameEn: 'Diamonds', color: 'red', sortOrder: 3 },
};

export const RANK_META: Record<Rank, { labelEn: string; labelFa: string }> = {
  2: { labelEn: '2', labelFa: '۲' },
  3: { labelEn: '3', labelFa: '۳' },
  4: { labelEn: '4', labelFa: '۴' },
  5: { labelEn: '5', labelFa: '۵' },
  6: { labelEn: '6', labelFa: '۶' },
  7: { labelEn: '7', labelFa: '۷' },
  8: { labelEn: '8', labelFa: '۸' },
  9: { labelEn: '9', labelFa: '۹' },
  10: { labelEn: '10', labelFa: '۱۰' },
  11: { labelEn: 'J', labelFa: 'سرباز' },
  12: { labelEn: 'Q', labelFa: 'بی‌بی' },
  13: { labelEn: 'K', labelFa: 'شاه' },
  14: { labelEn: 'A', labelFa: 'آس' },
};

export interface QuickMatchTierConfig {
  id: 'normal' | 'advanced' | 'pro' | 'legendary';
  nameFa: string;
  targetHands: TargetHands;
  entryFeeCoins: number;
  xpMultiplier: number;
  winRewardCoins: number;
}

export const QUICK_MATCH_TIERS: readonly QuickMatchTierConfig[] = [
  {
    id: 'normal',
    nameFa: 'عادی',
    targetHands: 2,
    entryFeeCoins: 500,
    xpMultiplier: 1,
    winRewardCoins: 1000,
  },
  {
    id: 'advanced',
    nameFa: 'پیشرفته',
    targetHands: 3,
    entryFeeCoins: 5000,
    xpMultiplier: 1.5,
    winRewardCoins: 10000,
  },
  {
    id: 'pro',
    nameFa: 'حرفه‌ای',
    targetHands: 5,
    entryFeeCoins: 15000,
    xpMultiplier: 2,
    winRewardCoins: 30000,
  },
  {
    id: 'legendary',
    nameFa: 'افسانه‌ای',
    targetHands: 7,
    entryFeeCoins: 50000,
    xpMultiplier: 3,
    winRewardCoins: 100000,
  },
] as const;

export const TRICKS_TO_WIN_HAND = 7;

export function getTeamBySeat(seat: SeatIndex): TeamId {
  return seat === 0 || seat === 2 ? 'A' : 'B';
}

export function getPartnerSeat(seat: SeatIndex): SeatIndex {
  return ((seat + 2) % 4) as SeatIndex;
}

export function getNextSeat(seat: SeatIndex): SeatIndex {
  return ((seat + 1) % 4) as SeatIndex;
}
