import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chooseBotCard,
  chooseBotHokmSuit,
  createSeededRandom,
  createStandardDeck,
  HokmEngine,
  shuffleDeck,
  type MatchConfig,
  type PlayerSlot,
  type SeatIndex,
} from '../index.js';

function createTestPlayers(): PlayerSlot[] {
  return [
    {
      seat: 0,
      userId: 'u0',
      username: 'آرش',
      level: 5,
      isBot: true,
      isVip: true,
      isConnected: true,
      avatarId: 'rostam',
      frameId: 'gold',
      cardBackId: 'perspolis',
      reshuffleUsedInMatch: false,
    },
    {
      seat: 1,
      userId: 'u1',
      username: 'سهراب',
      level: 12,
      isBot: true,
      isVip: false,
      isConnected: true,
      avatarId: 'sohrab',
      frameId: 'silver',
      cardBackId: 'termeh',
      reshuffleUsedInMatch: false,
    },
    {
      seat: 2,
      userId: 'u2',
      username: 'تهمینه',
      level: 8,
      isBot: true,
      isVip: false,
      isConnected: true,
      avatarId: 'tahmineh',
      frameId: 'emerald',
      cardBackId: 'pomegranate',
      reshuffleUsedInMatch: false,
    },
    {
      seat: 3,
      userId: 'u3',
      username: 'سیاوش',
      level: 3,
      isBot: true,
      isVip: false,
      isConnected: true,
      avatarId: 'siavash',
      frameId: 'default',
      cardBackId: 'default',
      reshuffleUsedInMatch: false,
    },
  ];
}

function createConfig(overrides: Partial<MatchConfig> = {}): MatchConfig {
  return {
    matchId: 'test_match_001',
    targetHands: 3,
    hakemMethod: 'first_ace',
    hostSeat: 0,
    entryFeeCoins: 500,
    turnTimeoutSec: 25,
    hokmTimeoutSec: 20,
    allowChat: true,
    allowVoice: false,
    mode: 'quick',
    tier: 'normal',
    ...overrides,
  };
}

test('۱. ساخت دسته ۵۲ کارتی و بر زدن Fisher-Yates بدون تکرار', () => {
  const deck = createStandardDeck();
  assert.equal(deck.length, 52);

  const shuffled = shuffleDeck(deck, createSeededRandom(42));
  assert.equal(shuffled.length, 52);
  const uniqueIds = new Set(shuffled.map((c) => c.id));
  assert.equal(uniqueIds.size, 52);
});

test('۲. تایید هر ۴ روش انتخاب حاکم اولیه', () => {
  const players = createTestPlayers();

  const rightEngine = new HokmEngine(
    createConfig({ hakemMethod: 'right_of_host', hostSeat: 0 }),
    players,
    { rng: createSeededRandom(1) }
  );
  assert.equal(rightEngine.startMatch().hakemSeat, 1);

  const levelEngine = new HokmEngine(
    createConfig({ hakemMethod: 'highest_level' }),
    players,
    { rng: createSeededRandom(2) }
  );
  assert.equal(levelEngine.startMatch().hakemSeat, 1);

  const aceEngine = new HokmEngine(
    createConfig({ hakemMethod: 'first_ace' }),
    players,
    { rng: createSeededRandom(99) }
  );
  const aceState = aceEngine.startMatch();
  assert.ok(aceState.firstAceDraws.length >= 1);
  const lastDraw = aceState.firstAceDraws[aceState.firstAceDraws.length - 1];
  assert.equal(lastDraw.card.rank, 14);
  assert.equal(aceState.hakemSeat, lastDraw.seat);

  const randomEngine = new HokmEngine(
    createConfig({ hakemMethod: 'random' }),
    players,
    { rng: createSeededRandom(7) }
  );
  const randHakem = randomEngine.startMatch().hakemSeat;
  assert.ok([0, 1, 2, 3].includes(randHakem));
});

test('۳. الگوی پخش ۵-۴-۴ و بلیت بازچینش یک‌بار در مسابقه', () => {
  const engine = new HokmEngine(createConfig(), createTestPlayers(), {
    rng: createSeededRandom(123),
  });
  let state = engine.startMatch();

  assert.equal(state.phase, 'SELECTING_HOKM');
  for (const s of [0, 1, 2, 3] as SeatIndex[]) {
    assert.equal(state.hands[s].length, 5);
  }
  assert.equal(state.remainingDeck.length, 32);

  assert.equal(engine.canUseReshuffle(0), true);
  state = engine.useReshuffleTicket(0);
  assert.equal(engine.canUseReshuffle(0), false);
  assert.equal(state.phase, 'SELECTING_HOKM');

  const hokmSuit = chooseBotHokmSuit(state.hands[state.hakemSeat]);
  state = engine.selectHokm(state.hakemSeat, hokmSuit);
  assert.equal(state.phase, 'PLAYING');
  assert.equal(state.hokmSuit, hokmSuit);
  for (const s of [0, 1, 2, 3] as SeatIndex[]) {
    assert.equal(state.hands[s].length, 13);
  }
});

test('۴. ضدتقلب: مخفی‌سازی دست حریفان و جلوگیری از تخلف هم‌خال', () => {
  const engine = new HokmEngine(createConfig(), createTestPlayers(), {
    rng: createSeededRandom(555),
  });
  let state = engine.startMatch();
  state = engine.selectHokm(state.hakemSeat, 'spades');

  const viewer0 = engine.getSanitizedStateForViewer(0);
  assert.equal(viewer0.myHand.length, 13);
  assert.equal(viewer0.cardCounts[1], 13);

  const spectator = engine.getSanitizedStateForViewer('spectator');
  assert.equal(spectator.myHand.length, 0);
  assert.equal(spectator.legalCardIds.length, 0);

  const leadSeat = state.currentTurn;
  const firstCard = state.hands[leadSeat][0];
  engine.playCard(leadSeat, firstCard.id);

  const nextSeat = engine.getFullState().currentTurn;
  const nextHand = engine.getFullState().hands[nextSeat];
  const hasLeadSuit = nextHand.some((c) => c.suit === firstCard.suit);
  const wrongSuitCard = nextHand.find((c) => c.suit !== firstCard.suit);

  if (hasLeadSuit && wrongSuitCard) {
    const validation = engine.validatePlayCard(nextSeat, wrongSuitCard.id);
    assert.equal(validation.valid, false);
  }
});

test('۵. شبیه‌سازی کامل یک مسابقه ۷ دستی با ۴ ربات هوشمند + ثبت کامل Replay', () => {
  const engine = new HokmEngine(
    createConfig({ targetHands: 7, hakemMethod: 'first_ace' }),
    createTestPlayers(),
    { rng: createSeededRandom(2026) }
  );

  let state = engine.startMatch();
  let safetyCounter = 0;

  while (state.phase !== 'MATCH_OVER' && safetyCounter < 5000) {
    safetyCounter++;

    if (state.phase === 'SELECTING_HOKM') {
      const hokm = chooseBotHokmSuit(state.hands[state.hakemSeat]);
      state = engine.selectHokm(state.hakemSeat, hokm);
    } else if (state.phase === 'PLAYING') {
      const turn = state.currentTurn;
      const legal = engine.getLegalCards(turn);
      const chosen = chooseBotCard(state, turn, legal);
      state = engine.playCard(turn, chosen.id).state;
    } else if (state.phase === 'HAND_OVER') {
      state = engine.startNextHand();
    }
  }

  assert.equal(state.phase, 'MATCH_OVER');
  assert.ok(state.matchWinnerTeam === 'A' || state.matchWinnerTeam === 'B');
  assert.ok(state.matchScore.A >= 7 || state.matchScore.B >= 7);

  const replay = engine.getReplayLog();
  assert.ok(replay.finishedAt !== undefined);
  assert.ok(replay.events.some((e) => e.type === 'MATCH_START'));
  assert.ok(replay.events.some((e) => e.type === 'CARD_PLAYED'));
  assert.ok(replay.events.some((e) => e.type === 'MATCH_COMPLETED'));
});
