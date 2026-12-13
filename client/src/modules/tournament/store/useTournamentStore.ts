import { create } from 'zustand';
import { useAppStore } from '../../../store/useAppStore';
import { useGameStore } from '../../game/store/useGameStore';
import type {
  BracketMatch,
  ChampionHistoryItem,
  DailyTournament,
  MedalLeaderboardEntry,
  TournamentParticipant,
} from '../types';

function makeLocalBracket(participants: TournamentParticipant[]): BracketMatch[] {
  const list = [...participants];
  const humanIdx = list.findIndex((p) => !p.isBot);
  if (humanIdx > 0) {
    const [h] = list.splice(humanIdx, 1);
    list.unshift(h);
  }
  const padded = Array.from({ length: 64 }, (_, i) => list[i] ?? null);
  const matches: BracketMatch[] = [];
  for (let i = 0; i < 32; i++) {
    const a = padded[i * 2];
    const b = padded[i * 2 + 1];
    const isBye = Boolean((a && !b) || (!a && b) || (!a && !b));
    const winnerSide = a && !b ? 'A' : !a && b ? 'B' : null;
    matches.push({
      id: `r1_m${i}`,
      round: 1,
      matchIndex: i,
      playerA: a ? { userId: a.userId, username: a.username, level: a.level, isBot: a.isBot, checkedIn: a.checkedIn } : null,
      playerB: b ? { userId: b.userId, username: b.username, level: b.level, isBot: b.isBot, checkedIn: b.checkedIn } : null,
      isBye,
      winnerSide,
      winReason: winnerSide ? 'bye' : undefined,
      scoreA: winnerSide === 'A' ? 3 : 0,
      scoreB: winnerSide === 'B' ? 3 : 0,
      status: isBye ? 'finished' : 'live',
    });
  }
  const rounds: Array<{ round: 2 | 3 | 4 | 5 | 6; count: number }> = [
    { round: 2, count: 16 },
    { round: 3, count: 8 },
    { round: 4, count: 4 },
    { round: 5, count: 2 },
    { round: 6, count: 1 },
  ];
  for (const r of rounds) {
    for (let i = 0; i < r.count; i++) {
      matches.push({
        id: `r${r.round}_m${i}`,
        round: r.round,
        matchIndex: i,
        playerA: null,
        playerB: null,
        isBye: false,
        winnerSide: null,
        scoreA: 0,
        scoreB: 0,
        status: 'pending',
      });
    }
  }
  return matches;
}

function buildFallbackTournaments(): DailyTournament[] {
  const now = Date.now();
  const bots = ['رستم دستان', 'سهراب', 'تهمینه', 'گردآفرید', 'آرش کمانگیر', 'کاوه آهنگر', 'سیاوش', 'زال'];
  const mkBots = (id: string, count: number, minLvl: number, checked: boolean): TournamentParticipant[] =>
    Array.from({ length: count }, (_, i) => ({
      userId: `fb_${id}_${i}`,
      username: `${bots[i % bots.length]} ${i >= bots.length ? i + 1 : ''}`.trim(),
      level: minLvl + (i % 15),
      isVip: i % 4 === 0,
      avatarId: i % 2 === 0 ? 'rostam' : 'tahmineh',
      isBot: true,
      checkedIn: checked ? i % 10 !== 9 : false,
    }));

  const t1: DailyTournament = {
    id: 'fb_14',
    cupName: 'جام لنگرود',
    cityName: 'لنگرود',
    startHour: 14,
    scheduledAt: now + 40 * 60 * 1000,
    regClosesAt: now + 25 * 60 * 1000,
    checkinOpensAt: now + 25 * 60 * 1000,
    capacity: 64,
    entryTickets: 4,
    minLevel: 1,
    prizePoolCoins: 32000,
    status: 'registering',
    participants: mkBots('14', 48, 1, false),
    currentRound: 1,
    bracket: [],
    championName: null,
    silverName: null,
    bronzeName: null,
  };
  const t2: DailyTournament = {
    id: 'fb_18',
    cupName: 'جام دیلمان',
    cityName: 'دیلمان',
    startHour: 18,
    scheduledAt: now + 8 * 60 * 1000,
    regClosesAt: now - 5 * 60 * 1000,
    checkinOpensAt: now - 5 * 60 * 1000,
    capacity: 64,
    entryTickets: 6,
    minLevel: 3,
    prizePoolCoins: 64000,
    status: 'checkin',
    participants: mkBots('18', 56, 3, true),
    currentRound: 1,
    bracket: [],
    championName: null,
    silverName: null,
    bronzeName: null,
  };
  const t3Parts = mkBots('23', 60, 5, true);
  const t3: DailyTournament = {
    id: 'fb_23',
    cupName: 'جام بیستون',
    cityName: 'بیستون',
    startHour: 23,
    scheduledAt: now - 8 * 60 * 1000,
    regClosesAt: now - 23 * 60 * 1000,
    checkinOpensAt: now - 23 * 60 * 1000,
    capacity: 64,
    entryTickets: 10,
    minLevel: 5,
    prizePoolCoins: 120000,
    status: 'live',
    participants: t3Parts,
    currentRound: 1,
    bracket: makeLocalBracket(t3Parts),
    championName: null,
    silverName: null,
    bronzeName: null,
  };
  return [t1, t2, t3];
}

const FALLBACK_CHAMPIONS: ChampionHistoryItem[] = [
  { id: 'c1', cupName: 'جام لنگرود', startHour: 23, jalaliDate: '۱۴۰۵/۰۹/۲۱', totalPrizeCoins: 120000, playerCount: 64, goldWinner: 'کاوه آهنگر', silverWinner: 'گردآفرید', bronzeWinner: 'رستم دستان' },
  { id: 'c2', cupName: 'جام دیلمان', startHour: 18, jalaliDate: '۱۴۰۵/۰۹/۲۱', totalPrizeCoins: 64000, playerCount: 64, goldWinner: 'آرش کمانگیر', silverWinner: 'تهمینه', bronzeWinner: 'سیاوش' },
  { id: 'c3', cupName: 'جام مهاباد', startHour: 14, jalaliDate: '۱۴۰۵/۰۹/۲۱', totalPrizeCoins: 32000, playerCount: 58, goldWinner: 'زال دستان', silverWinner: 'سهراب', bronzeWinner: 'آتوسا' },
];

const FALLBACK_MEDALS: MedalLeaderboardEntry[] = [
  { rank: 1, userId: 'm1', username: 'کاوه آهنگر', level: 24, isVip: true, avatarId: 'kaveh', gold: 9, silver: 4, bronze: 3 },
  { rank: 2, userId: 'm2', username: 'آرش کمانگیر', level: 21, isVip: true, avatarId: 'rostam', gold: 7, silver: 5, bronze: 2 },
  { rank: 2, userId: 'm3', username: 'گردآفرید', level: 19, isVip: true, avatarId: 'gordafarid', gold: 7, silver: 5, bronze: 2 },
  { rank: 4, userId: 'm4', username: 'زال دستان', level: 22, isVip: true, avatarId: 'hakem', gold: 6, silver: 3, bronze: 6 },
  { rank: 5, userId: 'm5', username: 'رستم دستان', level: 18, isVip: true, avatarId: 'rostam', gold: 5, silver: 6, bronze: 4 },
];

interface TournamentStore {
  tournaments: DailyTournament[];
  champions: ChampionHistoryItem[];
  medalEntries: MedalLeaderboardEntry[];
  userMedalEntry: MedalLeaderboardEntry | null;
  selectedTournamentId: string | null;
  activeMatchTournamentId: string | null;
  loading: boolean;

  fetchAll: () => Promise<void>;
  selectTournament: (id: string | null) => void;
  registerForTournament: (id: string) => Promise<void>;
  checkInTournament: (id: string) => Promise<void>;
  playMyMatch: (id: string) => void;
  resolveRound: (id: string, userWon: boolean) => Promise<void>;
}

let matchEndWatcherBound = false;

export const useTournamentStore = create<TournamentStore>((set, get) => ({
  tournaments: [],
  champions: [],
  medalEntries: [],
  userMedalEntry: null,
  selectedTournamentId: null,
  activeMatchTournamentId: null,
  loading: false,

  fetchAll: async () => {
    set({ loading: true });
    const { user } = useAppStore.getState();

    if (!matchEndWatcherBound) {
      matchEndWatcherBound = true;
      useGameStore.subscribe((state, prev) => {
        const pendingId = get().activeMatchTournamentId;
        if (!pendingId) return;
        if (state.clientState?.phase === 'MATCH_OVER' && prev.clientState?.phase !== 'MATCH_OVER') {
          const won = state.clientState.matchWinnerTeam === 'A';
          set({ activeMatchTournamentId: null });
          get().resolveRound(pendingId, won);
        }
      });
    }

    try {
      const q = new URLSearchParams({
        userId: user.userId,
        username: user.username,
        level: String(user.level),
        isVip: String(user.isVip),
        avatarId: user.avatarId,
        gold: String(user.medals.gold),
        silver: String(user.medals.silver),
        bronze: String(user.medals.bronze),
      });
      const [tRes, cRes, mRes] = await Promise.all([
        fetch('/api/tournaments/list'),
        fetch('/api/tournaments/champions'),
        fetch(`/api/tournaments/medals?${q.toString()}`),
      ]);
      if (!tRes.ok || !cRes.ok || !mRes.ok) throw new Error('offline');
      const tData = (await tRes.json()) as { tournaments: DailyTournament[] };
      const cData = (await cRes.json()) as { champions: ChampionHistoryItem[] };
      const mData = (await mRes.json()) as { entries: MedalLeaderboardEntry[]; userEntry: MedalLeaderboardEntry | null };

      set({
        tournaments: tData.tournaments,
        champions: cData.champions,
        medalEntries: mData.entries,
        userMedalEntry: mData.userEntry,
        loading: false,
      });
    } catch {
      const existing = get().tournaments;
      const myEntry: MedalLeaderboardEntry = {
        rank: FALLBACK_MEDALS.length + 1,
        userId: user.userId,
        username: user.username,
        level: user.level,
        isVip: user.isVip,
        avatarId: user.avatarId,
        gold: user.medals.gold,
        silver: user.medals.silver,
        bronze: user.medals.bronze,
      };
      set({
        tournaments: existing.length > 0 ? existing : buildFallbackTournaments(),
        champions: FALLBACK_CHAMPIONS,
        medalEntries: [...FALLBACK_MEDALS, myEntry],
        userMedalEntry: myEntry,
        loading: false,
      });
    }
  },

  selectTournament: (id) => set({ selectedTournamentId: id }),

  registerForTournament: async (id) => {
    const app = useAppStore.getState();
    const target = get().tournaments.find((t) => t.id === id);
    if (!target) return;

    if (app.user.level < target.minLevel) {
      app.showToast(`برای این جام حداقل سطح ${target.minLevel} لازم است.`, 'warning');
      return;
    }
    if (!app.consumeTournamentTickets(target.entryTickets)) return;

    try {
      const res = await fetch(`/api/tournaments/${id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: app.user.userId,
          username: app.user.username,
          level: app.user.level,
          isVip: app.user.isVip,
          avatarId: app.user.avatarId,
        }),
      });
      if (!res.ok) throw new Error('offline');
      const data = (await res.json()) as { tournament: DailyTournament };
      set((s) => ({
        tournaments: s.tournaments.map((t) => (t.id === id ? data.tournament : t)),
      }));
    } catch {
      set((s) => ({
        tournaments: s.tournaments.map((t) =>
          t.id === id
            ? {
                ...t,
                participants: [
                  ...t.participants,
                  {
                    userId: app.user.userId,
                    username: app.user.username,
                    level: app.user.level,
                    isVip: app.user.isVip,
                    avatarId: app.user.avatarId,
                    isBot: false,
                    checkedIn: false,
                  },
                ],
              }
            : t
        ),
      }));
    }

    app.showToast(`ثبت‌نام در ${target.cupName} با موفقیت انجام شد!`, 'success');
  },

  checkInTournament: async (id) => {
    const app = useAppStore.getState();
    try {
      const res = await fetch(`/api/tournaments/${id}/checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: app.user.userId }),
      });
      if (!res.ok) throw new Error('offline');
      const data = (await res.json()) as { tournament: DailyTournament };
      set((s) => ({
        tournaments: s.tournaments.map((t) => (t.id === id ? data.tournament : t)),
        selectedTournamentId: id,
      }));
    } catch {
      set((s) => ({
        tournaments: s.tournaments.map((t) => {
          if (t.id !== id) return t;
          const nextParts = t.participants.map((p) =>
            p.userId === app.user.userId ? { ...p, checkedIn: true } : p
          );
          return {
            ...t,
            status: 'live',
            participants: nextParts,
            bracket: t.bracket.length > 0 ? t.bracket : makeLocalBracket(nextParts),
          };
        }),
        selectedTournamentId: id,
      }));
    }
    app.showToast('حضور شما ثبت شد و قرعه‌کشی انجام گرفت!', 'success');
  },

  playMyMatch: (id) => {
    set({ activeMatchTournamentId: id });
    useGameStore.getState().launchLocalMatch({
      mode: 'tournament',
      targetHands: 2,
      entryFeeCoins: 0,
      hakemMethod: 'first_ace',
    });
  },

  resolveRound: async (id, userWon) => {
    const app = useAppStore.getState();
    const target = get().tournaments.find((t) => t.id === id);
    if (!target) return;

    try {
      const res = await fetch(`/api/tournaments/${id}/resolve-round`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: app.user.userId, userWon }),
      });
      if (!res.ok) throw new Error('offline');
      const data = (await res.json()) as {
        tournament: DailyTournament;
        medalAwarded?: 'gold' | 'silver' | 'bronze';
      };
      set((s) => ({
        tournaments: s.tournaments.map((t) => (t.id === id ? data.tournament : t)),
      }));
      if (data.medalAwarded) {
        const reward =
          data.medalAwarded === 'gold'
            ? Math.round(target.prizePoolCoins * 0.5)
            : data.medalAwarded === 'silver'
            ? Math.round(target.prizePoolCoins * 0.25)
            : Math.round(target.prizePoolCoins * 0.15);
        app.awardTournamentReward({ coins: reward, medal: data.medalAwarded });
      } else if (userWon) {
        app.showToast('تبریک! به مرحله بعدی تورنمنت صعود کردی!', 'success');
      } else {
        app.showToast('متاسفانه از این جام حذف شدی.', 'info');
      }
      await get().fetchAll();
    } catch {
      if (userWon) {
        app.showToast('صعود به مرحله بعدی ثبت شد!', 'success');
      }
    }
  },
}));
