import { create } from 'zustand';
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
  dailyStreakDay: number;
  dailyRewardClaimedToday: boolean;
  unreadMessages: number;
  pendingFriendRequests: number;
  avatarId: string;
  frameId: string;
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
  isPhoneModalOpen: boolean;
  toast: ToastNotice | null;

  navigate: (route: AppRoute) => void;
  openPhoneModal: () => void;
  closePhoneModal: () => void;
  verifyPhoneNumber: (phone: string) => void;
  claimDailyQuickReward: () => void;
  claimMission: (missionId: string) => void;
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
    tournamentTickets: 2,
    reshuffleTickets: 1,
    dailyStreakDay: 1,
    dailyRewardClaimedToday: false,
    unreadMessages: 2,
    pendingFriendRequests: 1,
    avatarId: 'hakem',
    frameId: 'default',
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
