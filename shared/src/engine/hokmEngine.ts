import {
  getNextSeat,
  getTeamBySeat,
  TRICKS_TO_WIN_HAND,
} from '../config/gameRules.js';
import type {
  Card,
  ClientGameState,
  FirstAceDraw,
  GameState,
  HandOutcomeType,
  HandRecord,
  MatchConfig,
  MoveValidationResult,
  PlayedCard,
  PlayerSlot,
  ReplayEvent,
  ReplayLog,
  SeatIndex,
  Suit,
  TeamId,
  TrickRecord,
} from '../types/game.js';
import {
  createStandardDeck,
  doesCardBeat,
  type RandomFn,
  shuffleDeck,
  sortHand,
} from './deck.js';

export interface HokmEngineOptions {
  rng?: RandomFn;
  now?: () => number;
}

export class HokmEngine {
  private state: GameState;
  private replay: ReplayLog;
  private rng: RandomFn;
  private now: () => number;

  constructor(config: MatchConfig, playersList: PlayerSlot[], options: HokmEngineOptions = {}) {
    if (playersList.length !== 4) {
      throw new Error('بازی حکم دقیقاً به ۴ بازیکن نیاز دارد.');
    }

    this.rng = options.rng ?? Math.random;
    this.now = options.now ?? Date.now;

    const players = {} as Record<SeatIndex, PlayerSlot>;
    for (const p of playersList) {
      players[p.seat] = { ...p, reshuffleUsedInMatch: false };
    }

    for (const seat of [0, 1, 2, 3] as SeatIndex[]) {
      if (!players[seat]) {
        throw new Error(`صندلی شماره ${seat} مقداردهی نشده است.`);
      }
    }

    this.state = {
      config: { ...config },
      phase: 'WAITING',
      players,
      handNumber: 0,
      hakemSeat: config.hostSeat,
      firstAceDraws: [],
      hokmSuit: null,
      hands: { 0: [], 1: [], 2: [], 3: [] },
      remainingDeck: [],
      currentTurn: config.hostSeat,
      trickLeadSeat: config.hostSeat,
      currentTrick: [],
      completedTricksInHand: [],
      handTricks: { A: 0, B: 0 },
      matchScore: { A: 0, B: 0 },
      completedHands: [],
      lastHandRecord: null,
      matchWinnerTeam: null,
      turnDeadlineAt: null,
    };

    this.replay = {
      matchId: config.matchId,
      createdAt: this.now(),
      config: { ...config },
      players: [players[0], players[1], players[2], players[3]],
      events: [],
    };

    this.recordEvent({
      type: 'MATCH_START',
      timestamp: this.now(),
      config: { ...config },
      players: [players[0], players[1], players[2], players[3]],
    });
  }

  public startMatch(): GameState {
    if (this.state.phase !== 'WAITING') {
      throw new Error('مسابقه قبلاً شروع شده است.');
    }

    this.state.phase = 'DETERMINING_HAKEM';
    this.state.handNumber = 1;
    this.state.hakemSeat = this.determineInitialHakem();

    this.recordEvent({
      type: 'HAKEM_SELECTED',
      timestamp: this.now(),
      handNumber: 1,
      hakemSeat: this.state.hakemSeat,
      method: this.state.config.hakemMethod,
    });

    this.dealFirstFiveCards();
    return this.getFullState();
  }

  private determineInitialHakem(): SeatIndex {
    const { hakemMethod, hostSeat } = this.state.config;
    this.state.firstAceDraws = [];

    switch (hakemMethod) {
      case 'random': {
        return Math.floor(this.rng() * 4) as SeatIndex;
      }

      case 'right_of_host': {
        return getNextSeat(hostSeat);
      }

      case 'highest_level': {
        let bestSeat: SeatIndex = hostSeat;
        let maxLevel = -1;
        for (let offset = 0; offset < 4; offset++) {
          const seat = ((hostSeat + offset) % 4) as SeatIndex;
          const level = this.state.players[seat].level;
          if (level > maxLevel) {
            maxLevel = level;
            bestSeat = seat;
          }
        }
        return bestSeat;
      }

      case 'first_ace': {
        const drawDeck = shuffleDeck(createStandardDeck(), this.rng);
        const draws: FirstAceDraw[] = [];
        let cursorSeat: SeatIndex = hostSeat;

        for (const card of drawDeck) {
          draws.push({ seat: cursorSeat, card });
          if (card.rank === 14) {
            this.state.firstAceDraws = draws;
            this.recordEvent({
              type: 'FIRST_ACE_DRAWS',
              timestamp: this.now(),
              draws,
              hakemSeat: cursorSeat,
            });
            return cursorSeat;
          }
          cursorSeat = getNextSeat(cursorSeat);
        }
        return hostSeat;
      }
    }
  }

  private dealFirstFiveCards(): void {
    const deck = shuffleDeck(createStandardDeck(), this.rng);
    const hands: Record<SeatIndex, Card[]> = { 0: [], 1: [], 2: [], 3: [] };

    let index = 0;
    for (let offset = 0; offset < 4; offset++) {
      const seat = ((this.state.hakemSeat + offset) % 4) as SeatIndex;
      hands[seat] = sortHand(deck.slice(index, index + 5), null);
      index += 5;
    }

    this.state.hands = hands;
    this.state.remainingDeck = deck.slice(index);
    this.state.hokmSuit = null;
    this.state.currentTrick = [];
    this.state.completedTricksInHand = [];
    this.state.handTricks = { A: 0, B: 0 };
    this.state.currentTurn = this.state.hakemSeat;
    this.state.trickLeadSeat = this.state.hakemSeat;
    this.state.phase = 'SELECTING_HOKM';
    this.state.turnDeadlineAt = this.now() + this.state.config.hokmTimeoutSec * 1000;

    this.recordEvent({
      type: 'DEAL_FIRST_5',
      timestamp: this.now(),
      handNumber: this.state.handNumber,
      hands: this.cloneHands(hands),
    });
  }

  public canUseReshuffle(seat: SeatIndex): boolean {
    const player = this.state.players[seat];
    if (!player || player.reshuffleUsedInMatch) return false;

    if (this.state.phase === 'SELECTING_HOKM') return true;
    if (
      this.state.phase === 'PLAYING' &&
      this.state.completedTricksInHand.length === 0 &&
      this.state.currentTrick.length === 0
    ) {
      return true;
    }
    return false;
  }

  public useReshuffleTicket(seat: SeatIndex): GameState {
    if (!this.canUseReshuffle(seat)) {
      throw new Error('امکان استفاده از بلیت بازچینش در این وضعیت وجود ندارد.');
    }

    this.state.players[seat].reshuffleUsedInMatch = true;
    this.recordEvent({
      type: 'RESHUFFLE_USED',
      timestamp: this.now(),
      handNumber: this.state.handNumber,
      bySeat: seat,
    });

    this.dealFirstFiveCards();
    return this.getFullState();
  }

  public selectHokm(seat: SeatIndex, suit: Suit): GameState {
    if (this.state.phase !== 'SELECTING_HOKM') {
      throw new Error('اکنون زمان انتخاب حکم نیست.');
    }
    if (seat !== this.state.hakemSeat) {
      throw new Error('فقط حاکم مجاز به انتخاب خال حکم است.');
    }

    this.state.hokmSuit = suit;
    this.state.phase = 'DEALING_REMAINING_8';

    this.recordEvent({
      type: 'HOKM_CHOSEN',
      timestamp: this.now(),
      handNumber: this.state.handNumber,
      hakemSeat: seat,
      suit,
    });

    let cursor = 0;
    for (let round = 0; round < 2; round++) {
      for (let offset = 0; offset < 4; offset++) {
        const targetSeat = ((this.state.hakemSeat + offset) % 4) as SeatIndex;
        const batch = this.state.remainingDeck.slice(cursor, cursor + 4);
        this.state.hands[targetSeat].push(...batch);
        cursor += 4;
      }
    }

    for (const s of [0, 1, 2, 3] as SeatIndex[]) {
      this.state.hands[s] = sortHand(this.state.hands[s], suit);
    }

    this.state.remainingDeck = [];
    this.state.phase = 'PLAYING';
    this.state.currentTurn = this.state.hakemSeat;
    this.state.trickLeadSeat = this.state.hakemSeat;
    this.state.turnDeadlineAt = this.now() + this.state.config.turnTimeoutSec * 1000;

    this.recordEvent({
      type: 'DEAL_REMAINING_8',
      timestamp: this.now(),
      handNumber: this.state.handNumber,
      hands: this.cloneHands(this.state.hands),
    });

    return this.getFullState();
  }

  public getLegalCards(seat: SeatIndex): Card[] {
    if (this.state.phase !== 'PLAYING' || this.state.currentTurn !== seat) {
      return [];
    }

    const hand = this.state.hands[seat];
    if (this.state.currentTrick.length === 0) {
      return [...hand];
    }

    const leadSuit = this.state.currentTrick[0].card.suit;
    const sameSuitCards = hand.filter((c) => c.suit === leadSuit);
    return sameSuitCards.length > 0 ? sameSuitCards : [...hand];
  }

  public validatePlayCard(seat: SeatIndex, cardId: string): MoveValidationResult {
    if (this.state.phase !== 'PLAYING') {
      return { valid: false, reason: 'بازی در حالت انجام حرکت نیست.' };
    }
    if (this.state.currentTurn !== seat) {
      return { valid: false, reason: 'نوبت این بازیکن نیست.' };
    }

    const hand = this.state.hands[seat];
    const card = hand.find((c) => c.id === cardId);
    if (!card) {
      return { valid: false, reason: 'کارت انتخابی در دست بازیکن وجود ندارد.' };
    }

    const legal = this.getLegalCards(seat);
    if (!legal.some((c) => c.id === cardId)) {
      return { valid: false, reason: 'باید کارت هم‌خال زمینه را بازی کنید.' };
    }

    return { valid: true };
  }

  public playCard(seat: SeatIndex, cardId: string): {
    state: GameState;
    completedTrick?: TrickRecord;
    completedHand?: HandRecord;
  } {
    const check = this.validatePlayCard(seat, cardId);
    if (!check.valid) {
      throw new Error(check.reason ?? 'حرکت نامعتبر است.');
    }

    const hand = this.state.hands[seat];
    const cardIndex = hand.findIndex((c) => c.id === cardId);
    const [card] = hand.splice(cardIndex, 1);

    const play: PlayedCard = {
      seat,
      card,
      playedAt: this.now(),
    };

    const trickNumber = this.state.completedTricksInHand.length + 1;
    this.state.currentTrick.push(play);

    this.recordEvent({
      type: 'CARD_PLAYED',
      timestamp: play.playedAt,
      handNumber: this.state.handNumber,
      trickNumber,
      seat,
      card,
    });

    if (this.state.currentTrick.length < 4) {
      this.state.currentTurn = getNextSeat(seat);
      this.state.turnDeadlineAt = this.now() + this.state.config.turnTimeoutSec * 1000;
      return { state: this.getFullState() };
    }

    const completedTrick = this.resolveCurrentTrick(trickNumber);
    this.state.completedTricksInHand.push(completedTrick);
    this.state.handTricks[completedTrick.winnerTeam] += 1;
    this.state.currentTrick = [];

    this.recordEvent({
      type: 'TRICK_COMPLETED',
      timestamp: this.now(),
      handNumber: this.state.handNumber,
      trick: completedTrick,
    });

    if (
      this.state.handTricks.A >= TRICKS_TO_WIN_HAND ||
      this.state.handTricks.B >= TRICKS_TO_WIN_HAND
    ) {
      const completedHand = this.resolveCurrentHand();
      return {
        state: this.getFullState(),
        completedTrick,
        completedHand,
      };
    }

    this.state.trickLeadSeat = completedTrick.winnerSeat;
    this.state.currentTurn = completedTrick.winnerSeat;
    this.state.turnDeadlineAt = this.now() + this.state.config.turnTimeoutSec * 1000;

    return { state: this.getFullState(), completedTrick };
  }

  public evaluateTrickWinner(plays: readonly PlayedCard[], hokmSuit: Suit): PlayedCard {
    let winning = plays[0];
    for (let i = 1; i < plays.length; i++) {
      if (doesCardBeat(plays[i].card, winning.card, hokmSuit)) {
        winning = plays[i];
      }
    }
    return winning;
  }

  private resolveCurrentTrick(trickNumber: number): TrickRecord {
    if (!this.state.hokmSuit) {
      throw new Error('خال حکم مشخص نشده است.');
    }

    const plays = [...this.state.currentTrick];
    const winningPlay = this.evaluateTrickWinner(plays, this.state.hokmSuit);

    return {
      trickNumber,
      leadSeat: plays[0].seat,
      leadSuit: plays[0].card.suit,
      plays,
      winnerSeat: winningPlay.seat,
      winnerTeam: getTeamBySeat(winningPlay.seat),
    };
  }

  private resolveCurrentHand(): HandRecord {
    const winnerTeam: TeamId = this.state.handTricks.A >= TRICKS_TO_WIN_HAND ? 'A' : 'B';
    const loserTeam: TeamId = winnerTeam === 'A' ? 'B' : 'A';
    const hakemTeam = getTeamBySeat(this.state.hakemSeat);
    const isShutout = this.state.handTricks[loserTeam] === 0;

    let outcome: HandOutcomeType = 'NORMAL';
    let pointsAwarded: 1 | 2 | 3 = 1;

    if (isShutout) {
      if (winnerTeam === hakemTeam) {
        outcome = 'KOT';
        pointsAwarded = 2;
      } else {
        outcome = 'HAKEM_KOT';
        pointsAwarded = 3;
      }
    }

    this.state.matchScore[winnerTeam] += pointsAwarded;

    const handRecord: HandRecord = {
      handNumber: this.state.handNumber,
      hakemSeat: this.state.hakemSeat,
      hakemTeam,
      hokmSuit: this.state.hokmSuit as Suit,
      tricksWon: { ...this.state.handTricks },
      winnerTeam,
      outcome,
      pointsAwarded,
      tricks: [...this.state.completedTricksInHand],
    };

    this.state.completedHands.push(handRecord);
    this.state.lastHandRecord = handRecord;

    this.recordEvent({
      type: 'HAND_COMPLETED',
      timestamp: this.now(),
      hand: handRecord,
      matchScore: { ...this.state.matchScore },
    });

    if (this.state.matchScore[winnerTeam] >= this.state.config.targetHands) {
      this.state.phase = 'MATCH_OVER';
      this.state.matchWinnerTeam = winnerTeam;
      this.state.turnDeadlineAt = null;
      this.replay.finishedAt = this.now();

      this.recordEvent({
        type: 'MATCH_COMPLETED',
        timestamp: this.now(),
        winnerTeam,
        matchScore: { ...this.state.matchScore },
      });
    } else {
      if (winnerTeam !== hakemTeam) {
        this.state.hakemSeat = getNextSeat(this.state.hakemSeat);
      }
      this.state.phase = 'HAND_OVER';
      this.state.turnDeadlineAt = null;
    }

    return handRecord;
  }

  public startNextHand(): GameState {
    if (this.state.phase !== 'HAND_OVER') {
      throw new Error('دست فعلی هنوز به پایان نرسیده یا مسابقه تمام شده است.');
    }

    this.state.handNumber += 1;
    this.state.firstAceDraws = [];
    this.dealFirstFiveCards();
    return this.getFullState();
  }

  public getFullState(): GameState {
    return {
      ...this.state,
      players: {
        0: { ...this.state.players[0] },
        1: { ...this.state.players[1] },
        2: { ...this.state.players[2] },
        3: { ...this.state.players[3] },
      },
      hands: this.cloneHands(this.state.hands),
      currentTrick: [...this.state.currentTrick],
      completedTricksInHand: [...this.state.completedTricksInHand],
      handTricks: { ...this.state.handTricks },
      matchScore: { ...this.state.matchScore },
      completedHands: [...this.state.completedHands],
    };
  }

  public getSanitizedStateForViewer(viewer: SeatIndex | 'spectator'): ClientGameState {
    const myHand = viewer === 'spectator' ? [] : [...this.state.hands[viewer]];
    const legalCardIds =
      viewer === 'spectator' ? [] : this.getLegalCards(viewer).map((c) => c.id);

    const lastTrick =
      this.state.completedTricksInHand.length > 0
        ? this.state.completedTricksInHand[this.state.completedTricksInHand.length - 1]
        : null;

    return {
      config: { ...this.state.config },
      phase: this.state.phase,
      players: {
        0: { ...this.state.players[0] },
        1: { ...this.state.players[1] },
        2: { ...this.state.players[2] },
        3: { ...this.state.players[3] },
      },
      viewerSeat: viewer,
      handNumber: this.state.handNumber,
      hakemSeat: this.state.hakemSeat,
      firstAceDraws: [...this.state.firstAceDraws],
      hokmSuit: this.state.hokmSuit,
      myHand,
      cardCounts: {
        0: this.state.hands[0].length,
        1: this.state.hands[1].length,
        2: this.state.hands[2].length,
        3: this.state.hands[3].length,
      },
      legalCardIds,
      currentTurn: this.state.currentTurn,
      trickLeadSeat: this.state.trickLeadSeat,
      currentTrick: [...this.state.currentTrick],
      handTricks: { ...this.state.handTricks },
      matchScore: { ...this.state.matchScore },
      lastTrick,
      lastHandRecord: this.state.lastHandRecord,
      matchWinnerTeam: this.state.matchWinnerTeam,
      turnDeadlineAt: this.state.turnDeadlineAt,
      canUseReshuffle: viewer === 'spectator' ? false : this.canUseReshuffle(viewer),
    };
  }

  public getReplayLog(): ReplayLog {
    return {
      ...this.replay,
      events: [...this.replay.events],
    };
  }

  public setPlayerConnection(seat: SeatIndex, isConnected: boolean): void {
    this.state.players[seat].isConnected = isConnected;
  }

  private recordEvent(event: ReplayEvent): void {
    this.replay.events.push(event);
  }

  private cloneHands(hands: Record<SeatIndex, Card[]>): Record<SeatIndex, Card[]> {
    return {
      0: [...hands[0]],
      1: [...hands[1]],
      2: [...hands[2]],
      3: [...hands[3]],
    };
  }
}
