import { create } from 'zustand';
import type { SeatIndex } from '@hokm-master/shared';
import { getRealtimeSocket } from '../../../services/socket';
import { useAppStore } from '../../../store/useAppStore';
import { useGameStore } from '../../game/store/useGameStore';
import type {
  PrivateRoomSettings,
  PrivateRoomSnapshot,
  PrivateRoomSubView,
} from '../types';

const FALLBACK_SHARED_ROOMS: PrivateRoomSnapshot[] = [
  {
    code: '48215',
    hostUserId: 'amb_1',
    hostUsername: 'پهلوان رستم',
    settings: {
      isShared: true,
      allowChat: true,
      allowVoice: true,
      entryFeeCoins: 2000,
      targetHands: 5,
      hakemMethod: 'first_ace',
    },
    seats: [
      {
        seat: 0,
        userId: 'amb_1',
        username: 'پهلوان رستم',
        level: 16,
        isVip: true,
        avatarId: 'rostam',
        frameId: 'gold',
        cardBackId: 'perspolis',
        isHost: true,
        isBot: true,
      },
      {
        seat: 1,
        userId: 'amb_1_b',
        username: 'تهمینه',
        level: 9,
        isVip: false,
        avatarId: 'tahmineh',
        frameId: 'emerald',
        cardBackId: 'termeh',
        isHost: false,
        isBot: true,
      },
      null,
      null,
    ],
    playerCount: 2,
    maxPlayers: 4,
    status: 'waiting',
    createdAt: Date.now() - 40000,
  },
  {
    code: '73904',
    hostUserId: 'amb_2',
    hostUsername: 'بانوی قشقایی',
    settings: {
      isShared: true,
      allowChat: true,
      allowVoice: false,
      entryFeeCoins: 0,
      targetHands: 3,
      hakemMethod: 'random',
    },
    seats: [
      {
        seat: 0,
        userId: 'amb_2',
        username: 'بانوی قشقایی',
        level: 9,
        isVip: false,
        avatarId: 'gordafarid',
        frameId: 'rare',
        cardBackId: 'pomegranate',
        isHost: true,
        isBot: true,
      },
      null,
      null,
      null,
    ],
    playerCount: 1,
    maxPlayers: 4,
    status: 'waiting',
    createdAt: Date.now() - 80000,
  },
  {
    code: '55128',
    hostUserId: 'amb_3',
    hostUsername: 'کاوه آهنگر',
    settings: {
      isShared: true,
      allowChat: true,
      allowVoice: true,
      entryFeeCoins: 10000,
      targetHands: 7,
      hakemMethod: 'highest_level',
    },
    seats: [
      {
        seat: 0,
        userId: 'amb_3',
        username: 'کاوه آهنگر',
        level: 21,
        isVip: true,
        avatarId: 'kaveh',
        frameId: 'legendary',
        cardBackId: 'perspolis',
        isHost: true,
        isBot: true,
      },
      {
        seat: 1,
        userId: 'amb_3_b',
        username: 'سهراب',
        level: 10,
        isVip: false,
        avatarId: 'sohrab',
        frameId: 'rare',
        cardBackId: 'termeh',
        isHost: false,
        isBot: true,
      },
      {
        seat: 2,
        userId: 'amb_3_c',
        username: 'آرش کمانگیر',
        level: 14,
        isVip: true,
        avatarId: 'rostam',
        frameId: 'gold',
        cardBackId: 'perspolis',
        isHost: false,
        isBot: true,
      },
      {
        seat: 3,
        userId: 'amb_3_d',
        username: 'سیاوش',
        level: 11,
        isVip: false,
        avatarId: 'siavash',
        frameId: 'common',
        cardBackId: 'default',
        isHost: false,
        isBot: true,
      },
    ],
    playerCount: 4,
    maxPlayers: 4,
    status: 'waiting',
    createdAt: Date.now() - 120000,
  },
];

interface PrivateRoomStore {
  subView: PrivateRoomSubView;
  activeRoom: PrivateRoomSnapshot | null;
  sharedRooms: PrivateRoomSnapshot[];
  loadingShared: boolean;
  isServerOnline: boolean;
  joinCodeInput: string;

  setSubView: (view: PrivateRoomSubView) => void;
  setJoinCodeInput: (code: string) => void;
  bindListeners: () => void;
  fetchSharedRooms: () => Promise<void>;
  createRoom: (settings: PrivateRoomSettings) => void;
  joinByCode: (code: string) => void;
  swapSeat: (seat: SeatIndex) => void;
  shareInviteToPublicChat: () => void;
  startRoomMatch: () => void;
  leaveRoom: () => void;
}

let listenersBound = false;

function buildIdentity() {
  const { user } = useAppStore.getState();
  return {
    userId: user.userId,
    username: user.username,
    level: user.level,
    isVip: user.isVip,
    avatarId: user.avatarId,
    frameId: user.frameId,
    cardBackId: user.cardBackId,
  };
}

export const usePrivateRoomStore = create<PrivateRoomStore>((set, get) => ({
  subView: 'menu',
  activeRoom: null,
  sharedRooms: [],
  loadingShared: false,
  isServerOnline: false,
  joinCodeInput: '',

  setSubView: (view) => set({ subView: view }),
  setJoinCodeInput: (code) =>
    set({ joinCodeInput: code.replace(/[^\d]/g, '').slice(0, 5) }),

  bindListeners: () => {
    if (listenersBound) return;
    listenersBound = true;
    const socket = getRealtimeSocket();

    socket.on('private_room:updated', (payload: { room: PrivateRoomSnapshot }) => {
      set({
        activeRoom: payload.room,
        subView: 'lobby',
        isServerOnline: true,
      });
    });

    socket.on('private_room:error', (payload: { message: string }) => {
      useAppStore.getState().showToast(payload.message, 'warning');
    });

    socket.on('private_room:shared_list_changed', () => {
      if (get().subView === 'shared_list') {
        get().fetchSharedRooms();
      }
    });
  },

  fetchSharedRooms: async () => {
    set({ loadingShared: true });
    try {
      const res = await fetch('/api/private-rooms/shared');
      if (!res.ok) throw new Error('offline');
      const data = (await res.json()) as { rooms: PrivateRoomSnapshot[] };
      set({
        sharedRooms: data.rooms ?? [],
        isServerOnline: true,
        loadingShared: false,
      });
    } catch {
      set({
        sharedRooms: FALLBACK_SHARED_ROOMS,
        isServerOnline: false,
        loadingShared: false,
      });
    }
  },

  createRoom: (settings) => {
    const app = useAppStore.getState();
    if (settings.entryFeeCoins > 0 && app.user.coins < settings.entryFeeCoins) {
      app.showToast('موجودی سکه برای این ورودی کافی نیست!', 'warning');
      return;
    }

    get().bindListeners();
    const identity = buildIdentity();
    const socket = getRealtimeSocket();

    if (socket.connected) {
      socket.emit('private_room:create', { identity, settings });
      return;
    }

    // حالت محلی در نبود سرور بک‌اند
    const code = String(Math.floor(10000 + Math.random() * 90000));
    const localRoom: PrivateRoomSnapshot = {
      code,
      hostUserId: identity.userId,
      hostUsername: identity.username,
      settings: {
        ...settings,
        allowVoice: settings.allowVoice && identity.isVip,
      },
      seats: [
        {
          seat: 0,
          ...identity,
          isHost: true,
        },
        null,
        null,
        null,
      ],
      playerCount: 1,
      maxPlayers: 4,
      status: 'waiting',
      createdAt: Date.now(),
    };

    set({ activeRoom: localRoom, subView: 'lobby', isServerOnline: false });
    app.showToast(`اتاق خصوصی با کد ${code} ساخته شد!`, 'success');
  },

  joinByCode: (rawCode) => {
    const code = rawCode.replace(/[^\d]/g, '').slice(0, 5);
    if (code.length !== 5) {
      useAppStore.getState().showToast('لطفاً کد دعوت ۵ رقمی را کامل وارد کنید.', 'warning');
      return;
    }

    get().bindListeners();
    const identity = buildIdentity();
    const socket = getRealtimeSocket();

    if (socket.connected) {
      socket.emit('private_room:join', { identity, code });
      return;
    }

    // بررسی در لیست اتاق‌های آفلاین
    const target = FALLBACK_SHARED_ROOMS.find((r) => r.code === code);
    if (!target) {
      useAppStore.getState().showToast('اتاقی با این کد ۵ رقمی پیدا نشد.', 'warning');
      return;
    }
    const emptyIdx = target.seats.findIndex((s) => s === null);
    if (emptyIdx === -1) {
      useAppStore.getState().showToast('ظرفیت این اتاق تکمیل (۴/۴) است.', 'warning');
      return;
    }
    const nextSeats = [...target.seats];
    nextSeats[emptyIdx] = {
      seat: emptyIdx as SeatIndex,
      ...identity,
      isHost: false,
    };
    set({
      activeRoom: {
        ...target,
        seats: nextSeats,
        playerCount: nextSeats.filter(Boolean).length,
      },
      subView: 'lobby',
      isServerOnline: false,
    });
  },

  swapSeat: (seat) => {
    const { activeRoom } = get();
    if (!activeRoom) return;
    const socket = getRealtimeSocket();
    if (socket.connected) {
      socket.emit('private_room:swap_seat', { seat });
      return;
    }

    const { userId } = useAppStore.getState().user;
    const curIdx = activeRoom.seats.findIndex((s) => s?.userId === userId);
    if (curIdx === -1 || activeRoom.seats[seat] !== null) return;
    const nextSeats = [...activeRoom.seats];
    const moving = nextSeats[curIdx]!;
    nextSeats[curIdx] = null;
    nextSeats[seat] = { ...moving, seat };
    set({ activeRoom: { ...activeRoom, seats: nextSeats } });
  },

  shareInviteToPublicChat: () => {
    const { activeRoom } = get();
    if (!activeRoom) return;
    const socket = getRealtimeSocket();
    if (socket.connected) {
      socket.emit('private_room:share_to_chat', {
        identity: buildIdentity(),
        code: activeRoom.code,
      });
    }
    useAppStore
      .getState()
      .showToast(`دعوت‌نامه اتاق ${activeRoom.code} در چت عمومی ارسال شد!`, 'success');
  },

  startRoomMatch: () => {
    const { activeRoom } = get();
    if (!activeRoom) return;
    const app = useAppStore.getState();

    if (activeRoom.settings.entryFeeCoins > 0) {
      if (!app.spendCoins(activeRoom.settings.entryFeeCoins)) return;
    }

    const socket = getRealtimeSocket();
    if (socket.connected) {
      socket.emit('private_room:start');
      set({ activeRoom: null, subView: 'menu' });
      return;
    }

    useGameStore.getState().launchLocalMatch({
      mode: 'private',
      targetHands: activeRoom.settings.targetHands,
      hakemMethod: activeRoom.settings.hakemMethod,
      entryFeeCoins: activeRoom.settings.entryFeeCoins,
      allowChat: activeRoom.settings.allowChat,
      allowVoice: activeRoom.settings.allowVoice,
    });
    set({ activeRoom: null, subView: 'menu' });
  },

  leaveRoom: () => {
    const socket = getRealtimeSocket();
    if (socket.connected) {
      socket.emit('private_room:leave');
    }
    set({ activeRoom: null, subView: 'menu' });
  },
}));
