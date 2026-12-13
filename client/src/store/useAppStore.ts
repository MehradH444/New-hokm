import { create } from 'zustand';
import type { ReplayLog } from '@hokm-master/shared';
import type { AppRoute, MainTab } from '../modules/navigation/types';
import { INITIAL_MISSIONS, type MissionItem } from '../modules/home/config/homeData';

export interface UserProfileState {
  userId: string;
  username: string;
  phoneNumber: string | null;
  isPhoneVerified: boolean;
  level: number;
  title: string;
  xp: number;
  xpForNextLevel: number;
  isVip: boolean;
  vipDaysLeft: number;
  coins: number;
  diamonds: number;
  tournamentTickets: number;
  reshuffleTickets: number;
  doubleXpActive: boolean;
  doubleCoinsActive: boolean;
  dailyStreakDay: number;
  dailyRewardClaimedToday: boolean;
  unreadMessages: number;
  pendingFriendRequests: number;
  avatarId: string;
  frameId: string;
  cardBackId: string;
  tableId: string;
  wins: number;
  totalGames: number;
  likesReceived: number;
  dislikesReceived: number;
  medals: { gold: number; silver: number; bronze: number };
}

export interface ToastNotice {
  id: number;
  text: string;
  tone: 'success' | 'info' | 'warning';
}

interface AppStore {
  activeRoute: AppRoute;
  activeTab: MainTab;
  user: UserProfileState;
  missions: MissionItem[];
  recentReplays: ReplayLog[];
  activeReplay: ReplayLog | null;
  isPhoneModalOpen: boolean;
  toast: ToastNotice | null;

  navigate: (route: AppRoute) => void;
  openPhoneModal: () => void;
  closePhoneModal: () => void;
  verifyPhoneNumber: (phone: string) => void;
  claimDailyQuickReward: () => void;
  claimMission: (missionId: string) => void;
  spendCoins: (amount: number) => boolean;
  consumeReshuffleTicket: () => boolean;
  consumeTournamentTickets: (count: number) => boolean;
  awardTournamentReward: (params: { coins: number; medal?: 'gold' | 'silver' | 'bronze' }) => void;
  toggleBooster: (type: 'xp' | 'coins') => void;
  recordMatchOutcome: (params: {
    won: boolean;
    rewardCoins: number;
    xpEarned: number;
    tricksWonByUserTeam: number;
    handsPlayed: number;
    hakemHandsWon: number;
    didKot: boolean;
    replay: ReplayLog;
  }) => void;
  openReplay: (replay: ReplayLog) => void;
  closeReplay: () => void;
  showToast: (text: string, tone?: ToastNotice['tone']) => void;
  clearToast: () => void;
}

const DAILY_REWARD_COINS = [500, 700, 900, 1200, 1500, 1800, 2400];

const ROUTE_TO_TAB: Partial<Record<AppRoute, MainTab>> = {
  home: 'home',
  leaderboard: 'leaderboard',
  profile: 'profile',
  more: 'more',
};

export const useAppStore = create<AppStore>((set, get) => ({
  activeRoute: 'home',
  activeTab: 'home',
  isPhoneModalOpen: false,
  toast: null,
  recentReplays: [],
  activeReplay: null,

  user: {
    userId: 'guest_3178',
    username: 'Guest3178',
    phoneNumber: null,
    isPhoneVerified: false,
    level: 1,
    title: 'تازه کار',
    xp: 35,
    xpForNextLevel: 100,
    isVip: false,
    vipDaysLeft: 0,
    coins: 2500,
    diamonds: 40,
    tournamentTickets: 10,
    reshuffleTickets: 2,
    doubleXpActive: false,
    doubleCoinsActive: false,
    dailyStreakDay: 1,
    dailyRewardClaimedToday: false,
    unreadMessages: 2,
    pendingFriendRequests: 1,
    avatarId: 'hakem',
    frameId: 'gold',
    cardBackId: 'perspolis',
    tableId: 'default',
    wins: 4,
    totalGames: 7,
    likesReceived: 9,
    dislikesReceived: 1,
    medals: { gold: 0, silver: 0, bronze: 0 },
  },

  missions: INITIAL_MISSIONS,

  navigate: (route) => {
    const tab = ROUTE_TO_TAB[route];
    set((state) => ({
      activeRoute: route,
      activeTab: tab ?? state.activeTab,
    }));
  },

  openPhoneModal: () => set({ isPhoneModalOpen: true }),
  closePhoneModal: () => set({ isPhoneModalOpen: false }),

  verifyPhoneNumber: (phone) => {
    set((state) => ({
      isPhoneModalOpen: false,
      user: {
        ...state.user,
        phoneNumber: phone,
        isPhoneVerified: true,
        coins: state.user.coins + 1000,
      },
    }));
    get().showToast('حساب شما ایمن شد و ۱,۰۰۰ سکه هدیه دریافت کردید!', 'success');
  },

  claimDailyQuickReward: () => {
    const { user } = get();
    if (user.dailyRewardClaimedToday) {
      get().navigate('daily_rewards');
      return;
    }
    const dayIndex = Math.min(user.dailyStreakDay - 1, DAILY_REWARD_COINS.length - 1);
    const reward = DAILY_REWARD_COINS[dayIndex];

    set((state) => ({
      user: {
        ...state.user,
        coins: state.user.coins + reward,
        dailyRewardClaimedToday: true,
      },
    }));
    get().showToast(`جایزه روز ${user.dailyStreakDay} (+${reward} سکه) به کیف پول اضافه شد!`, 'success');
  },

  claimMission: (missionId) => {
    const targetMission = get().missions.find((m) => m.id === missionId);
    if (!targetMission || targetMission.claimed || targetMission.current < targetMission.target) {
      return;
    }

    set((state) => {
      const nextXp = state.user.xp + targetMission.rewardXp;
      const leveledUp = nextXp >= state.user.xpForNextLevel;
      const newLevel = leveledUp ? state.user.level + 1 : state.user.level;

      return {
        missions: state.missions.map((m) =>
          m.id === missionId ? { ...m, claimed: true } : m
        ),
        user: {
          ...state.user,
          coins: state.user.coins + targetMission.rewardCoins,
          xp: leveledUp ? nextXp - state.user.xpForNextLevel : nextXp,
          level: newLevel,
          xpForNextLevel: leveledUp
            ? Math.round(state.user.xpForNextLevel * 1.4)
            : state.user.xpForNextLevel,
          title: newLevel >= 5 ? 'استاد حکم' : newLevel >= 3 ? 'بازیکن ماهر' : 'تازه کار',
        },
      };
    });

    get().showToast(
      `جایزه ماموریت «${targetMission.title}» دریافت شد (+${targetMission.rewardCoins} سکه)`,
      'success'
    );
  },

  spendCoins: (amount) => {
    const { user } = get();
    if (user.coins < amount) {
      get().showToast('موجودی سکه برای ورود به این میز کافی نیست!', 'warning');
      return false;
    }
    set((state) => ({
      user: { ...state.user, coins: state.user.coins - amount },
    }));
    return true;
  },

  consumeReshuffleTicket: () => {
    const { user } = get();
    if (user.reshuffleTickets <= 0) {
      get().showToast('بلیت بازچینش نداری! از بخش بازار تهیه کن.', 'warning');
      return false;
    }
    set((state) => ({
      user: { ...state.user, reshuffleTickets: state.user.reshuffleTickets - 1 },
    }));
    return true;
  },

  consumeTournamentTickets: (count) => {
    const { user } = get();
    if (user.tournamentTickets < count) {
      get().showToast(`به ${count} بلیت تورنمنت نیاز داری! از بخش بازار تهیه کن.`, "warning");
      return false;
    }
    set((state) => ({
      user: { ...state.user, tournamentTickets: state.user.tournamentTickets - count },
    }));
    return true;
  },

  awardTournamentReward: ({ coins, medal }) => {
    set((state) => ({
      user: {
        ...state.user,
        coins: state.user.coins + coins,
        medals: medal
          ? { ...state.user.medals, [medal]: state.user.medals[medal] + 1 }
          : state.user.medals,
      },
    }));
    get().showToast(`جایزه تورنمنت (+${coins} سکه) و مدال افتخار به حسابت اضافه شد!`, "success");
  },

  toggleBooster: (type) => {
    const { user } = get();
    if (type === 'xp') {
      if (user.doubleXpActive) {
        set((state) => ({ user: { ...state.user, doubleXpActive: false } }));
        return;
      }
      if (user.diamonds < 5) {
        get().showToast('برای فعال‌سازی XP دوبل حداقل ۵ الماس نیاز است.', 'warning');
        return;
      }
      set((state) => ({
        user: { ...state.user, diamonds: state.user.diamonds - 5, doubleXpActive: true },
      }));
      get().showToast('تقویت‌کننده XP دوبل فعال شد!', 'success');
    } else {
      if (user.doubleCoinsActive) {
        set((state) => ({ user: { ...state.user, doubleCoinsActive: false } }));
        return;
      }
      if (user.diamonds < 10) {
        get().showToast('برای فعال‌سازی سکه دوبل حداقل ۱۰ الماس نیاز است.', 'warning');
        return;
      }
      set((state) => ({
        user: { ...state.user, diamonds: state.user.diamonds - 10, doubleCoinsActive: true },
      }));
      get().showToast('تقویت‌کننده سکه دوبل فعال شد!', 'success');
    }
  },

  recordMatchOutcome: ({
    won,
    rewardCoins,
    xpEarned,
    tricksWonByUserTeam,
    handsPlayed,
    hakemHandsWon,
    didKot,
    replay,
  }) => {
    set((state) => {
      let nextXp = state.user.xp + xpEarned;
      let newLevel = state.user.level;
      let nextXpReq = state.user.xpForNextLevel;
      while (nextXp >= nextXpReq) {
        nextXp -= nextXpReq;
        newLevel += 1;
        nextXpReq = Math.round(nextXpReq * 1.35);
      }

      const updatedMissions = state.missions.map((m) => {
        if (m.claimed) return m;
        if (m.id === 'dast_chin') {
          return { ...m, current: Math.min(m.target, m.current + tricksWonByUserTeam) };
        }
        if (m.id === 'dast_be_dast') {
          return { ...m, current: Math.min(m.target, m.current + handsPlayed) };
        }
        if (m.id === 'hokm_dorost') {
          return { ...m, current: Math.min(m.target, m.current + hakemHandsWon) };
        }
        if (m.id === 'kot_master' && didKot) {
          return { ...m, current: Math.min(m.target, m.current + 1) };
        }
        return m;
      });

      return {
        recentReplays: [replay, ...state.recentReplays].slice(0, 15),
        missions: updatedMissions,
        user: {
          ...state.user,
          coins: state.user.coins + (won ? rewardCoins : 0),
          xp: nextXp,
          level: newLevel,
          xpForNextLevel: nextXpReq,
          title: newLevel >= 5 ? 'استاد حکم' : newLevel >= 3 ? 'بازیکن ماهر' : 'تازه کار',
          wins: state.user.wins + (won ? 1 : 0),
          totalGames: state.user.totalGames + 1,
        },
      };
    });
  },

  openReplay: (replay) => set({ activeReplay: replay, activeRoute: 'replay' }),
  closeReplay: () => set({ activeReplay: null, activeRoute: 'home' }),

  showToast: (text, tone = 'info') => {
    const id = Date.now();
    set({ toast: { id, text, tone } });
    window.setTimeout(() => {
      if (get().toast?.id === id) {
        set({ toast: null });
      }
    }, 3200);
  },

  clearToast: () => set({ toast: null }),
}));
