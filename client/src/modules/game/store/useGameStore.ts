import { create } from 'zustand';
import {
  chooseBotCard,
  chooseBotHokmSuit,
  getTeamBySeat,
  HokmEngine,
  QUICK_MATCH_TIERS,
  type ClientGameState,
  type MatchConfig,
  type PlayedCard,
  type PlayerSlot,
  type QuickMatchTierConfig,
  type ReplayLog,
  type SeatIndex,
  type Suit,
} from '@hokm-master/shared';
import { useAppStore } from '../../../store/useAppStore';
import { playGameSfx, triggerHaptic } from '../../../utils/sound';
import { getRealtimeSocket, measureServerPing } from '../../../services/socket';
import { BOT_REACTION_PHRASES } from '../config/chatPresets';

export type MatchmakingStage = 'selecting' | 'searching' | 'connecting' | 'in_game';

export interface ActiveChatBubble {
  id: number;
  seat: SeatIndex;
  kind: 'phrase' | 'sticker';
  content: string;
}

interface GameStore {
  stage: MatchmakingStage;
  selectedTier: QuickMatchTierConfig;
  searchElapsedSec: number;
  foundPlayersCount: number;

  isOnlineMatch: boolean;
  isSpectating: boolean;
  activeMatchId: string | null;

  engine: HokmEngine | null;
  clientState: ClientGameState | null;
  displayedTrick: PlayedCard[];
  trickWinnerSeat: SeatIndex | null;
  isDealingAnimation: boolean;
  isResolvingTrick: boolean;
  turnSecondsLeft: number;
  spectatorCount: number;
  pingMs: number;

  soundEnabled: boolean;
  musicEnabled: boolean;
  muteOthersChat: boolean;
  chatBubbles: Partial<Record<SeatIndex, ActiveChatBubble>>;
  lastReplay: ReplayLog | null;
  lastRewardSummary: {
    won: boolean;
    coinsEarned: number;
    xpEarned: number;
  } | null;
  playerVotes: Partial<Record<SeatIndex, 'like' | 'dislike'>>;

  selectTier: (tierId: QuickMatchTierConfig['id']) => void;
  startMatchmaking: () => void;
  cancelMatchmaking: () => void;
  launchLocalMatch: (customConfig?: Partial<MatchConfig>, asSpectator?: boolean) => void;
  spectateMatch: (matchId: string, fallbackTierId?: QuickMatchTierConfig['id']) => void;
  selectHokmSuit: (suit: Suit) => void;
  playUserCard: (cardId: string) => void;
  useReshuffle: () => void;
  continueNextHand: () => void;
  sendChatBubble: (seat: SeatIndex, kind: 'phrase' | 'sticker', content: string) => void;
  toggleSound: () => void;
  toggleMusic: () => void;
  toggleMuteOthersChat: () => void;
  votePlayer: (seat: SeatIndex, vote: 'like' | 'dislike') => void;
  leaveTable: () => void;
  ensureRealtimeConnected: () => void;
  tickTimers: () => void;
}

const BOT_POOL = [
  { name: 'آرش کمانگیر', level: 6, vip: true, avatar: 'rostam', frame: 'gold', back: 'perspolis' },
  { name: 'تهمینه', level: 9, vip: false, avatar: 'tahmineh', frame: 'emerald', back: 'termeh' },
  { name: 'سهراب', level: 4, vip: false, avatar: 'sohrab', frame: 'rare', back: 'pomegranate' },
  { name: 'گردآفرید', level: 11, vip: true, avatar: 'gordafarid', frame: 'epic', back: 'emerald' },
  { name: 'سیاوش', level: 7, vip: false, avatar: 'siavash', frame: 'common', back: 'perspolis' },
  { name: 'کاوه آهنگر', level: 14, vip: true, avatar: 'kaveh', frame: 'legendary', back: 'termeh' },
];

let searchIntervalId: number | null = null;
let connectTimeoutId: number | null = null;
let botTimeoutId: number | null = null;
let resolveTimeoutId: number | null = null;
let dealTimeoutId: number | null = null;
let socketBound = false;

function clearAllGameTimers() {
  if (searchIntervalId) window.clearInterval(searchIntervalId);
  if (connectTimeoutId) window.clearTimeout(connectTimeoutId);
  if (botTimeoutId) window.clearTimeout(botTimeoutId);
  if (resolveTimeoutId) window.clearTimeout(resolveTimeoutId);
  if (dealTimeoutId) window.clearTimeout(dealTimeoutId);
  searchIntervalId = null;
  connectTimeoutId = null;
  botTimeoutId = null;
  resolveTimeoutId = null;
  dealTimeoutId = null;
}

export const useGameStore = create<GameStore>((set, get) => {
  const ensureSocketListeners = () => {
    if (socketBound) return;
    socketBound = true;
    const socket = getRealtimeSocket();

    socket.on(
      'quick_match:status',
      (data: { foundCount: number; elapsedSec: number }) => {
        if (get().stage === 'searching') {
          set({
            foundPlayersCount: data.foundCount,
            searchElapsedSec: data.elapsedSec,
          });
        }
      }
    );

    socket.on('quick_match:found', (data: { matchId: string }) => {
      clearAllGameTimers();
      set({
        stage: 'connecting',
        isOnlineMatch: true,
        isSpectating: false,
        activeMatchId: data.matchId,
      });
    });

    socket.on(
      'game:state',
      (payload: {
        matchId: string;
        state: ClientGameState;
        displayedTrick: PlayedCard[];
        trickWinnerSeat: SeatIndex | null;
        isDealing: boolean;
        spectatorCount: number;
      }) => {
        const prev = get().clientState;
        const isNewMatchEntering = get().stage !== 'in_game';
        const spectating = payload.state.viewerSeat === 'spectator';

        if (payload.isDealing) {
          playGameSfx('card_deal', get().soundEnabled);
        } else if (payload.trickWinnerSeat !== null && get().trickWinnerSeat === null) {
          playGameSfx('trick_win', get().soundEnabled);
        } else if (
          prev &&
          payload.displayedTrick.length > prev.currentTrick.length
        ) {
          playGameSfx('card_play', get().soundEnabled);
        }

        const timeoutSec =
          payload.state.phase === 'SELECTING_HOKM'
            ? payload.state.config.hokmTimeoutSec
            : payload.state.config.turnTimeoutSec;

        set({
          stage: 'in_game',
          isOnlineMatch: true,
          isSpectating: spectating,
          activeMatchId: payload.matchId,
          clientState: payload.state,
          displayedTrick: payload.displayedTrick,
          trickWinnerSeat: payload.trickWinnerSeat,
          isDealingAnimation: payload.isDealing,
          isResolvingTrick: payload.trickWinnerSeat !== null,
          spectatorCount: payload.spectatorCount,
          turnSecondsLeft:
            prev?.currentTurn !== payload.state.currentTurn || prev?.phase !== payload.state.phase
              ? timeoutSec
              : get().turnSecondsLeft,
        });

        if (isNewMatchEntering) {
          useAppStore.getState().navigate('game_table');
        }
      }
    );

    socket.on('game:spectators', (data: { spectatorCount: number }) => {
      set({ spectatorCount: data.spectatorCount });
    });

    socket.on(
      'game:chat',
      (data: { id: number; seat: SeatIndex; kind: 'phrase' | 'sticker'; content: string }) => {
        const mySeat = get().clientState?.viewerSeat;
        if (mySeat !== data.seat && get().muteOthersChat) return;
        playGameSfx('chat', get().soundEnabled);

        set((state) => ({
          chatBubbles: {
            ...state.chatBubbles,
            [data.seat]: data,
          },
        }));

        window.setTimeout(() => {
          if (get().chatBubbles[data.seat]?.id === data.id) {
            set((state) => {
              const next = { ...state.chatBubbles };
              delete next[data.seat];
              return { chatBubbles: next };
            });
          }
        }, 2800);
      }
    );

    socket.on('game:replay', (data: { replay: ReplayLog }) => {
      const state = get().clientState;
      if (!state || state.viewerSeat === 'spectator') {
        set({ lastReplay: data.replay });
        return;
      }

      const myTeam = getTeamBySeat(state.viewerSeat);
      const userWon = state.matchWinnerTeam === myTeam;
      const tier = get().selectedTier;
      const appStore = useAppStore.getState();
      const vipBonus = appStore.user.isVip ? 1.1 : 1;
      const coinBooster = appStore.user.doubleCoinsActive ? 2 : 1;
      const xpBooster = appStore.user.doubleXpActive ? 2 : 1;

      const coinsEarned = userWon
        ? Math.round(tier.winRewardCoins * vipBonus * coinBooster)
        : 0;
      const xpEarned = Math.round((userWon ? 60 : 20) * tier.xpMultiplier * xpBooster);

      appStore.recordMatchOutcome({
        won: userWon,
        rewardCoins: coinsEarned,
        xpEarned,
        tricksWonByUserTeam: state.handTricks[myTeam],
        handsPlayed: state.handNumber,
        hakemHandsWon: userWon ? 1 : 0,
        didKot:
          state.lastHandRecord?.outcome === 'KOT' ||
          state.lastHandRecord?.outcome === 'HAKEM_KOT',
        replay: data.replay,
      });

      set({
        lastReplay: data.replay,
        lastRewardSummary: { won: userWon, coinsEarned, xpEarned },
      });
    });

    socket.on('game:error', (data: { message: string }) => {
      useAppStore.getState().showToast(data.message, 'warning');
    });
  };

  const scheduleBotStepIfNeeded = () => {
    if (get().isOnlineMatch) return;
    if (botTimeoutId) window.clearTimeout(botTimeoutId);

    const { engine, isDealingAnimation, isResolvingTrick } = get();
    if (!engine || isDealingAnimation || isResolvingTrick) return;

    const full = engine.getFullState();
    if (full.phase === 'MATCH_OVER' || full.phase === 'HAND_OVER') return;

    if (full.phase === 'SELECTING_HOKM') {
      const hakem = full.players[full.hakemSeat];
      if (!hakem.isBot) return;

      botTimeoutId = window.setTimeout(() => {
        const currentEngine = get().engine;
        if (!currentEngine) return;
        const st = currentEngine.getFullState();
        if (st.phase !== 'SELECTING_HOKM') return;
        const suit = chooseBotHokmSuit(st.hands[st.hakemSeat]);
        applyLocalHokmSelection(st.hakemSeat, suit);
      }, 1150);
      return;
    }

    if (full.phase === 'PLAYING') {
      const turnPlayer = full.players[full.currentTurn];
      if (!turnPlayer.isBot) return;

      botTimeoutId = window.setTimeout(() => {
        const currentEngine = get().engine;
        if (!currentEngine) return;
        const st = currentEngine.getFullState();
        if (st.phase !== 'PLAYING') return;
        const legal = currentEngine.getLegalCards(st.currentTurn);
        if (legal.length === 0) return;
        const card = chooseBotCard(st, st.currentTurn, legal);
        executeLocalCardPlay(st.currentTurn, card.id);
      }, get().isSpectating ? 1050 : 720);
    }
  };

  const triggerDealingBanner = (afterDone: () => void) => {
    set({ isDealingAnimation: true });
    playGameSfx('card_deal', get().soundEnabled);
    if (dealTimeoutId) window.clearTimeout(dealTimeoutId);
    dealTimeoutId = window.setTimeout(() => {
      set({ isDealingAnimation: false });
      afterDone();
    }, 950);
  };

  const applyLocalHokmSelection = (seat: SeatIndex, suit: Suit) => {
    const { engine, isSpectating } = get();
    if (!engine) return;
    engine.selectHokm(seat, suit);
    playGameSfx('hokm_select', get().soundEnabled);
    if (!isSpectating) triggerHaptic(18);

    const sanitized = engine.getSanitizedStateForViewer(isSpectating ? 'spectator' : 0);
    set({
      clientState: sanitized,
      displayedTrick: [],
      turnSecondsLeft: sanitized.config.turnTimeoutSec,
    });

    triggerDealingBanner(() => {
      scheduleBotStepIfNeeded();
    });
  };

  const finalizeLocalMatchRewards = (engine: HokmEngine) => {
    if (get().isSpectating) return;
    const full = engine.getFullState();
    const appStore = useAppStore.getState();
    const tier = get().selectedTier;
    const userWon = full.matchWinnerTeam === 'A';
    const vipBonus = appStore.user.isVip ? 1.1 : 1;
    const coinBooster = appStore.user.doubleCoinsActive ? 2 : 1;
    const xpBooster = appStore.user.doubleXpActive ? 2 : 1;

    const coinsEarned = userWon
      ? Math.round(tier.winRewardCoins * vipBonus * coinBooster)
      : 0;
    const baseXp = userWon ? 60 : 20;
    const xpEarned = Math.round(baseXp * tier.xpMultiplier * xpBooster);

    const tricksWonByUserTeam = full.completedHands.reduce(
      (sum, h) => sum + h.tricksWon.A,
      0
    );
    const hakemHandsWon = full.completedHands.filter(
      (h) => h.hakemTeam === 'A' && h.winnerTeam === 'A'
    ).length;
    const didKot = full.completedHands.some(
      (h) => h.winnerTeam === 'A' && (h.outcome === 'KOT' || h.outcome === 'HAKEM_KOT')
    );

    const replay = engine.getReplayLog();

    appStore.recordMatchOutcome({
      won: userWon,
      rewardCoins: coinsEarned,
      xpEarned,
      tricksWonByUserTeam,
      handsPlayed: full.completedHands.length,
      hakemHandsWon,
      didKot,
      replay,
    });

    set({
      lastReplay: replay,
      lastRewardSummary: {
        won: userWon,
        coinsEarned,
        xpEarned,
      },
    });
  };

  const executeLocalCardPlay = (seat: SeatIndex, cardId: string) => {
    const { engine, isSpectating } = get();
    if (!engine) return;

    const viewer = isSpectating ? 'spectator' : 0;
    const result = engine.playCard(seat, cardId);
    playGameSfx('card_play', get().soundEnabled);
    if (!isSpectating && seat === 0) triggerHaptic(12);

    if (result.completedTrick) {
      const winnerSeat = result.completedTrick.winnerSeat;
      set({
        displayedTrick: result.completedTrick.plays,
        trickWinnerSeat: winnerSeat,
        isResolvingTrick: true,
        clientState: {
          ...engine.getSanitizedStateForViewer(viewer),
          currentTrick: result.completedTrick.plays,
        },
      });

      playGameSfx(result.completedHand ? 'hand_win' : 'trick_win', get().soundEnabled);

      if (Math.random() < 0.25 && (isSpectating || winnerSeat !== 0)) {
        const phrase =
          BOT_REACTION_PHRASES[Math.floor(Math.random() * BOT_REACTION_PHRASES.length)];
        get().sendChatBubble(winnerSeat, 'phrase', phrase);
      }

      if (resolveTimeoutId) window.clearTimeout(resolveTimeoutId);
      resolveTimeoutId = window.setTimeout(() => {
        const latestEngine = get().engine;
        if (!latestEngine) return;
        const sanitized = latestEngine.getSanitizedStateForViewer(viewer);

        set({
          displayedTrick: [],
          trickWinnerSeat: null,
          isResolvingTrick: false,
          clientState: sanitized,
          turnSecondsLeft: sanitized.config.turnTimeoutSec,
        });

        if (sanitized.phase === 'MATCH_OVER') {
          finalizeLocalMatchRewards(latestEngine);
        } else if (sanitized.phase === 'HAND_OVER' && isSpectating) {
          window.setTimeout(() => {
            if (get().engine && get().clientState?.phase === 'HAND_OVER') {
              get().continueNextHand();
            }
          }, 2000);
        } else if (sanitized.phase === 'PLAYING') {
          scheduleBotStepIfNeeded();
        }
      }, 1150);
    } else {
      const sanitized = engine.getSanitizedStateForViewer(viewer);
      set({
        displayedTrick: sanitized.currentTrick,
        clientState: sanitized,
        turnSecondsLeft: sanitized.config.turnTimeoutSec,
      });
      scheduleBotStepIfNeeded();
    }
  };

  return {
    stage: 'selecting',
    selectedTier: QUICK_MATCH_TIERS[0],
    searchElapsedSec: 0,
    foundPlayersCount: 1,

    isOnlineMatch: false,
    isSpectating: false,
    activeMatchId: null,

    engine: null,
    clientState: null,
    displayedTrick: [],
    trickWinnerSeat: null,
    isDealingAnimation: false,
    isResolvingTrick: false,
    turnSecondsLeft: 25,
    spectatorCount: 3,
    pingMs: 36,

    soundEnabled: true,
    musicEnabled: false,
    muteOthersChat: false,
    chatBubbles: {},
    lastReplay: null,
    lastRewardSummary: null,
    playerVotes: {},

    ensureRealtimeConnected: () => {
      ensureSocketListeners();
    },

    selectTier: (tierId) => {
      const found = QUICK_MATCH_TIERS.find((t) => t.id === tierId) ?? QUICK_MATCH_TIERS[0];
      set({ selectedTier: found });
    },

    startMatchmaking: () => {
      const tier = get().selectedTier;
      const app = useAppStore.getState();
      if (!app.spendCoins(tier.entryFeeCoins)) {
        return;
      }

      clearAllGameTimers();
      ensureSocketListeners();

      set({
        stage: 'searching',
        searchElapsedSec: 0,
        foundPlayersCount: 1,
        isSpectating: false,
      });
      app.navigate('quick_match');

      const socket = getRealtimeSocket();
      if (socket.connected) {
        socket.emit('quick_match:join', {
          tierId: tier.id,
          identity: {
            userId: app.user.userId,
            username: app.user.username,
            level: app.user.level,
            isVip: app.user.isVip,
            avatarId: app.user.avatarId,
            frameId: app.user.frameId,
            cardBackId: app.user.cardBackId,
          },
        });

        searchIntervalId = window.setInterval(() => {
          set((s) => ({ searchElapsedSec: s.searchElapsedSec + 1 }));
        }, 1000);
        return;
      }

      let tick = 0;
      searchIntervalId = window.setInterval(() => {
        tick += 1;
        set({
          searchElapsedSec: tick,
          foundPlayersCount: Math.min(4, 1 + tick),
        });

        if (tick >= 3) {
          if (searchIntervalId) window.clearInterval(searchIntervalId);
          searchIntervalId = null;
          set({ stage: 'connecting' });
          connectTimeoutId = window.setTimeout(() => {
            get().launchLocalMatch();
          }, 950);
        }
      }, 800);
    },

    cancelMatchmaking: () => {
      const { stage, selectedTier } = get();
      clearAllGameTimers();
      const socket = getRealtimeSocket();
      if (socket.connected) {
        socket.emit('quick_match:cancel');
      }

      if (stage === 'searching' || stage === 'connecting') {
        useAppStore.setState((s) => ({
          user: { ...s.user, coins: s.user.coins + selectedTier.entryFeeCoins },
        }));
      }
      set({ stage: 'selecting', searchElapsedSec: 0, foundPlayersCount: 1 });
    },

    spectateMatch: (matchId, fallbackTierId = 'normal') => {
      clearAllGameTimers();
      ensureSocketListeners();
      const socket = getRealtimeSocket();

      if (socket.connected) {
        set({
          isOnlineMatch: true,
          isSpectating: true,
          activeMatchId: matchId,
          chatBubbles: {},
          lastReplay: null,
          lastRewardSummary: null,
        });
        socket.emit('spectate:join', { matchId });
        return;
      }

      const tier = QUICK_MATCH_TIERS.find((t) => t.id === fallbackTierId) ?? QUICK_MATCH_TIERS[0];
      set({ selectedTier: tier });
      get().launchLocalMatch({ targetHands: tier.targetHands, tier: tier.id }, true);
    },

    launchLocalMatch: (customConfig = {}, asSpectator = false) => {
      clearAllGameTimers();
      const app = useAppStore.getState();
      const tier = get().selectedTier;

      const shuffledBots = [...BOT_POOL].sort(() => Math.random() - 0.5).slice(0, 4);
      const players: PlayerSlot[] = [
        asSpectator
          ? {
              seat: 0,
              userId: 'bot_0',
              username: shuffledBots[3].name,
              level: shuffledBots[3].level,
              isBot: true,
              isVip: shuffledBots[3].vip,
              isConnected: true,
              avatarId: shuffledBots[3].avatar,
              frameId: shuffledBots[3].frame,
              cardBackId: shuffledBots[3].back,
              reshuffleUsedInMatch: false,
            }
          : {
              seat: 0,
              userId: app.user.userId,
              username: app.user.username,
              level: app.user.level,
              isBot: false,
              isVip: app.user.isVip,
              isConnected: true,
              avatarId: app.user.avatarId,
              frameId: app.user.frameId,
              cardBackId: app.user.cardBackId,
              reshuffleUsedInMatch: false,
            },
        {
          seat: 1,
          userId: 'bot_1',
          username: shuffledBots[0].name,
          level: shuffledBots[0].level,
          isBot: true,
          isVip: shuffledBots[0].vip,
          isConnected: true,
          avatarId: shuffledBots[0].avatar,
          frameId: shuffledBots[0].frame,
          cardBackId: shuffledBots[0].back,
          reshuffleUsedInMatch: false,
        },
        {
          seat: 2,
          userId: 'bot_2',
          username: shuffledBots[1].name,
          level: shuffledBots[1].level,
          isBot: true,
          isVip: shuffledBots[1].vip,
          isConnected: true,
          avatarId: shuffledBots[1].avatar,
          frameId: shuffledBots[1].frame,
          cardBackId: shuffledBots[1].back,
          reshuffleUsedInMatch: false,
        },
        {
          seat: 3,
          userId: 'bot_3',
          username: shuffledBots[2].name,
          level: shuffledBots[2].level,
          isBot: true,
          isVip: shuffledBots[2].vip,
          isConnected: true,
          avatarId: shuffledBots[2].avatar,
          frameId: shuffledBots[2].frame,
          cardBackId: shuffledBots[2].back,
          reshuffleUsedInMatch: false,
        },
      ];

      const config: MatchConfig = {
        matchId: `local_${Date.now()}`,
        targetHands: tier.targetHands,
        hakemMethod: 'first_ace',
        hostSeat: 0,
        entryFeeCoins: tier.entryFeeCoins,
        turnTimeoutSec: 25,
        hokmTimeoutSec: 20,
        allowChat: true,
        allowVoice: false,
        mode: 'quick',
        tier: tier.id,
        ...customConfig,
      };

      const engine = new HokmEngine(config, players);
      engine.startMatch();
      const sanitized = engine.getSanitizedStateForViewer(asSpectator ? 'spectator' : 0);

      set({
        stage: 'in_game',
        isOnlineMatch: false,
        isSpectating: asSpectator,
        activeMatchId: config.matchId,
        engine,
        clientState: sanitized,
        displayedTrick: [],
        trickWinnerSeat: null,
        isResolvingTrick: false,
        turnSecondsLeft: config.hokmTimeoutSec,
        spectatorCount: 3 + Math.floor(Math.random() * 7),
        pingMs: 28 + Math.floor(Math.random() * 20),
        chatBubbles: {},
        lastReplay: null,
        lastRewardSummary: null,
        playerVotes: {},
      });

      app.navigate('game_table');

      triggerDealingBanner(() => {
        scheduleBotStepIfNeeded();
      });
    },

    selectHokmSuit: (suit) => {
      const { isOnlineMatch, clientState, isDealingAnimation } = get();
      if (!clientState || isDealingAnimation || clientState.viewerSeat === 'spectator') return;
      if (clientState.phase !== 'SELECTING_HOKM' || clientState.hakemSeat !== clientState.viewerSeat) {
        return;
      }

      if (isOnlineMatch) {
        playGameSfx('hokm_select', get().soundEnabled);
        triggerHaptic(18);
        getRealtimeSocket().emit('game:select_hokm', { suit });
        return;
      }
      applyLocalHokmSelection(0, suit);
    },

    playUserCard: (cardId) => {
      const { isOnlineMatch, engine, clientState, isDealingAnimation, isResolvingTrick } = get();
      if (!clientState || isDealingAnimation || isResolvingTrick || clientState.viewerSeat === 'spectator') {
        return;
      }
      if (clientState.phase !== 'PLAYING' || clientState.currentTurn !== clientState.viewerSeat) {
        return;
      }

      if (isOnlineMatch) {
        triggerHaptic(12);
        getRealtimeSocket().emit('game:play_card', { cardId });
        return;
      }

      if (!engine) return;
      const check = engine.validatePlayCard(0, cardId);
      if (!check.valid) {
        useAppStore.getState().showToast(check.reason ?? 'این کارت مجاز نیست.', 'warning');
        return;
      }
      executeLocalCardPlay(0, cardId);
    },

    useReshuffle: () => {
      const { isOnlineMatch, engine, clientState, isDealingAnimation } = get();
      if (!clientState || isDealingAnimation || !clientState.canUseReshuffle) return;

      const ok = useAppStore.getState().consumeReshuffleTicket();
      if (!ok) return;

      if (isOnlineMatch) {
        getRealtimeSocket().emit('game:reshuffle');
        useAppStore.getState().showToast('بلیت بازچینش استفاده شد!', 'info');
        return;
      }

      if (!engine) return;
      if (botTimeoutId) window.clearTimeout(botTimeoutId);
      engine.useReshuffleTicket(0);
      const sanitized = engine.getSanitizedStateForViewer(0);
      set({
        clientState: sanitized,
        displayedTrick: [],
        turnSecondsLeft: sanitized.config.hokmTimeoutSec,
      });
      useAppStore.getState().showToast('بلیت بازچینش استفاده شد! کارت‌ها دوباره پخش شدند.', 'info');
      triggerDealingBanner(() => {
        scheduleBotStepIfNeeded();
      });
    },

    continueNextHand: () => {
      const { isOnlineMatch, engine, clientState, isSpectating } = get();
      if (!clientState || clientState.phase !== 'HAND_OVER') return;

      if (isOnlineMatch) {
        getRealtimeSocket().emit('game:next_hand');
        return;
      }

      if (!engine) return;
      engine.startNextHand();
      const sanitized = engine.getSanitizedStateForViewer(isSpectating ? 'spectator' : 0);
      set({
        clientState: sanitized,
        displayedTrick: [],
        turnSecondsLeft: sanitized.config.hokmTimeoutSec,
      });
      triggerDealingBanner(() => {
        scheduleBotStepIfNeeded();
      });
    },

    sendChatBubble: (seat, kind, content) => {
      const { isOnlineMatch, clientState } = get();
      if (isOnlineMatch && clientState?.viewerSeat === seat) {
        getRealtimeSocket().emit('game:chat', { kind, content });
        return;
      }

      if (seat !== 0 && get().muteOthersChat) return;

      const id = Date.now() + Math.floor(Math.random() * 1000);
      playGameSfx('chat', get().soundEnabled);

      set((state) => ({
        chatBubbles: {
          ...state.chatBubbles,
          [seat]: { id, seat, kind, content },
        },
      }));

      window.setTimeout(() => {
        if (get().chatBubbles[seat]?.id === id) {
          set((state) => {
            const next = { ...state.chatBubbles };
            delete next[seat];
            return { chatBubbles: next };
          });
        }
      }, 2800);
    },

    toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
    toggleMusic: () => set((s) => ({ musicEnabled: !s.musicEnabled })),

    toggleMuteOthersChat: () => {
      const next = !get().muteOthersChat;
      set({ muteOthersChat: next });
      useAppStore
        .getState()
        .showToast(
          next ? 'چت سایر بازیکنان بی‌صدا شد' : 'چت سایر بازیکنان فعال شد',
          'info'
        );
    },

    votePlayer: (seat, vote) => {
      set((s) => ({
        playerVotes: { ...s.playerVotes, [seat]: vote },
      }));
    },

    leaveTable: () => {
      const wasSpectating = get().isSpectating;
      clearAllGameTimers();
      if (get().isOnlineMatch) {
        getRealtimeSocket().emit('game:leave');
      }
      set({
        stage: 'selecting',
        isOnlineMatch: false,
        isSpectating: false,
        activeMatchId: null,
        engine: null,
        clientState: null,
        displayedTrick: [],
        trickWinnerSeat: null,
        isDealingAnimation: false,
        isResolvingTrick: false,
        chatBubbles: {},
      });
      useAppStore.getState().navigate(wasSpectating ? 'spectate' : 'home');
    },

    tickTimers: () => {
      const { isOnlineMatch, clientState, isDealingAnimation, isResolvingTrick, engine } = get();
      if (!clientState) return;

      if (isOnlineMatch) {
        measureServerPing((ms) => set({ pingMs: ms }));
      } else if (Math.random() < 0.3) {
        set({ pingMs: 24 + Math.floor(Math.random() * 28) });
      }

      if (isDealingAnimation || isResolvingTrick) return;
      if (clientState.phase !== 'SELECTING_HOKM' && clientState.phase !== 'PLAYING') return;

      const nextSec = Math.max(0, get().turnSecondsLeft - 1);
      set({ turnSecondsLeft: nextSec });

      if (isOnlineMatch || nextSec > 0 || !engine || get().isSpectating) return;

      const full = engine.getFullState();
      if (full.phase === 'SELECTING_HOKM' && full.hakemSeat === 0) {
        const autoSuit = chooseBotHokmSuit(full.hands[0]);
        useAppStore.getState().showToast('زمان تمام شد! خال حکم خودکار انتخاب شد.', 'warning');
        applyLocalHokmSelection(0, autoSuit);
      } else if (full.phase === 'PLAYING' && full.currentTurn === 0) {
        const legal = engine.getLegalCards(0);
        if (legal.length > 0) {
          const autoCard = chooseBotCard(full, 0, legal);
          executeLocalCardPlay(0, autoCard.id);
        }
      }
    },
  };
});
