import { getPartnerSeat, SUITS } from '../config/gameRules.js';
import type { Card, GameState, PlayedCard, SeatIndex, Suit } from '../types/game.js';
import { doesCardBeat } from './deck.js';

export function chooseBotHokmSuit(firstFiveCards: readonly Card[]): Suit {
  let bestSuit: Suit = SUITS[0];
  let bestScore = -1;

  for (const suit of SUITS) {
    const suitCards = firstFiveCards.filter((c) => c.suit === suit);
    if (suitCards.length === 0) continue;

    let score = suitCards.length * 14;
    for (const card of suitCards) {
      if (card.rank === 14) score += 16;
      else if (card.rank === 13) score += 11;
      else if (card.rank === 12) score += 7;
      else if (card.rank === 11) score += 4;
      else score += card.rank * 0.25;
    }

    if (score > bestScore) {
      bestScore = score;
      bestSuit = suit;
    }
  }

  return bestSuit;
}

export function chooseBotCard(
  state: GameState,
  seat: SeatIndex,
  legalCards: readonly Card[]
): Card {
  if (legalCards.length === 0) {
    throw new Error('هیچ کارت مجازی برای ربات وجود ندارد.');
  }
  if (legalCards.length === 1) {
    return legalCards[0];
  }

  const hokmSuit = state.hokmSuit as Suit;
  const partnerSeat = getPartnerSeat(seat);
  const trick = state.currentTrick;

  if (trick.length === 0) {
    return chooseLeadCard(legalCards, hokmSuit, state);
  }

  const currentWinning = getCurrentTrickWinner(trick, hokmSuit);
  const partnerIsWinning = currentWinning.seat === partnerSeat;
  const isLastToAct = trick.length === 3;
  const leadSuit = trick[0].card.suit;
  const isFollowingSuit = legalCards[0].suit === leadSuit;

  if (isFollowingSuit) {
    const sortedAsc = [...legalCards].sort((a, b) => a.rank - b.rank);

    if (
      partnerIsWinning &&
      (isLastToAct ||
        currentWinning.card.suit === hokmSuit ||
        currentWinning.card.rank >= 13)
    ) {
      return sortedAsc[0];
    }

    const winningCandidates = sortedAsc.filter((c) =>
      doesCardBeat(c, currentWinning.card, hokmSuit)
    );

    if (winningCandidates.length > 0) {
      return isLastToAct
        ? winningCandidates[0]
        : winningCandidates[winningCandidates.length - 1];
    }

    return sortedAsc[0];
  }

  const trumps = legalCards
    .filter((c) => c.suit === hokmSuit)
    .sort((a, b) => a.rank - b.rank);
  const nonTrumps = legalCards
    .filter((c) => c.suit !== hokmSuit)
    .sort((a, b) => a.rank - b.rank);

  if (
    partnerIsWinning &&
    (isLastToAct ||
      currentWinning.card.suit === hokmSuit ||
      currentWinning.card.rank >= 13)
  ) {
    return nonTrumps.length > 0 ? nonTrumps[0] : trumps[0];
  }

  const winningTrumps = trumps.filter((c) =>
    doesCardBeat(c, currentWinning.card, hokmSuit)
  );

  if (winningTrumps.length > 0) {
    return winningTrumps[0];
  }

  return nonTrumps.length > 0 ? nonTrumps[0] : trumps[0];
}

function chooseLeadCard(
  legalCards: readonly Card[],
  hokmSuit: Suit,
  state: GameState
): Card {
  const nonTrumps = legalCards.filter((c) => c.suit !== hokmSuit);
  const trumps = legalCards
    .filter((c) => c.suit === hokmSuit)
    .sort((a, b) => b.rank - a.rank);

  const nonTrumpAces = nonTrumps.filter((c) => c.rank === 14);
  if (nonTrumpAces.length > 0) {
    return nonTrumpAces[0];
  }

  if (trumps.length >= 4 && trumps[0].rank >= 13) {
    return trumps[0];
  }

  const playedCardIds = new Set(
    state.completedTricksInHand.flatMap((t) => t.plays.map((p) => p.card.id))
  );
  const safeKings = nonTrumps.filter(
    (c) => c.rank === 13 && playedCardIds.has(`${c.suit}_14`)
  );
  if (safeKings.length > 0) {
    return safeKings[0];
  }

  if (nonTrumps.length > 0) {
    const sortedWeak = [...nonTrumps].sort((a, b) => a.rank - b.rank);
    return sortedWeak[0];
  }

  return trumps[trumps.length - 1];
}

function getCurrentTrickWinner(trick: readonly PlayedCard[], hokmSuit: Suit): PlayedCard {
  let winner = trick[0];
  for (let i = 1; i < trick.length; i++) {
    if (doesCardBeat(trick[i].card, winner.card, hokmSuit)) {
      winner = trick[i];
    }
  }
  return winner;
}
