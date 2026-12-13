import { RANKS, SUIT_META, SUITS } from '../config/gameRules.js';
import type { Card, Suit } from '../types/game.js';

export type RandomFn = () => number;

export function createSeededRandom(seed: number): RandomFn {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createStandardDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${suit}_${rank}`,
        suit,
        rank,
      });
    }
  }
  return deck;
}

export function shuffleDeck(cards: readonly Card[], rng: RandomFn = Math.random): Card[] {
  const deck = [...cards];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = deck[i];
    deck[i] = deck[j];
    deck[j] = temp;
  }
  return deck;
}

export function sortHand(hand: readonly Card[], hokmSuit: Suit | null = null): Card[] {
  return [...hand].sort((a, b) => {
    if (hokmSuit) {
      if (a.suit === hokmSuit && b.suit !== hokmSuit) return -1;
      if (b.suit === hokmSuit && a.suit !== hokmSuit) return 1;
    }
    const suitDiff = SUIT_META[a.suit].sortOrder - SUIT_META[b.suit].sortOrder;
    if (suitDiff !== 0) return suitDiff;
    return b.rank - a.rank;
  });
}

export function doesCardBeat(candidate: Card, currentWinning: Card, hokmSuit: Suit): boolean {
  if (candidate.suit === currentWinning.suit) {
    return candidate.rank > currentWinning.rank;
  }
  if (candidate.suit === hokmSuit && currentWinning.suit !== hokmSuit) {
    return true;
  }
  return false;
}
