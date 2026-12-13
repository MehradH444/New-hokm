import type { Server, Socket } from 'socket.io';
import {
  QUICK_MATCH_TIERS,
  type MatchConfig,
  type SeatIndex,
  type TargetHands,
} from '@hokm-master/shared';
import { ensureUserRecord, prisma } from '../../db.js';
import type { RealtimeMatchManager } from '../realtime/matchManager.js';
import type { SocketUserIdentity } from '../realtime/types.js';
import type {
  PrivateRoomSeat,
  PrivateRoomSettings,
  PrivateRoomSnapshot,
} from './types.js';

interface InternalPrivateRoom {
  code: string;
  hostUserId: string;
  hostUsername: string;
  settings: PrivateRoomSettings;
  seats: Record<SeatIndex, (PrivateRoomSeat & { socketId?: string }) | null>;
  status: 'waiting' | 'in_game';
  createdAt: number;
  isAmbient: boolean;
}

const VALID_PRIVATE_HANDS: TargetHands[] = [3, 5, 7, 9, 11, 13];

export class PrivateRoomManager {
  private io: Server;
  private matchManager: RealtimeMatchManager;
  private rooms: Map<string, InternalPrivateRoom> = new Map();
  private socketToRoomCode: Map<string, string> = new Map();

  constructor(io: Server, matchManager: RealtimeMatchManager) {
    this.io = io;
    this.matchManager = matchManager;
    this.seedAmbientSharedRooms();
  }

  private seedAmbientSharedRooms(): void {
    const ambientPresets: Array<{
      code: string;
      hostName: string;
      level: number;
      vip: boolean;
      entry: number;
      hands: TargetHands;
      count: number;
      voice: boolean;
    }> = [
      { code: '48215', hostName: 'پهلوان رستم', level: 16, vip: true, entry: 2000, hands: 5, count: 2, voice: true },
      { code: '73904', hostName: 'بانوی قشقایی', level: 9, vip: false, entry: 0, hands: 3, count: 1, voice: false },
      { code: '55128', hostName: 'کاوه آهنگر', level: 21, vip: true, entry: 10000, hands: 7, count: 4, voice: true },
      { code: '61940', hostName: 'سیاوش', level: 11, vip: false, entry: 5000, hands: 5, count: 3, voice: false },
    ];

    const fillers = ['تهمینه', 'سهراب', 'آرش کمانگیر', 'گردآفرید'];

    for (const preset of ambientPresets) {
      const seats: Record<SeatIndex, (PrivateRoomSeat & { socketId?: string }) | null> = {
        0: {
          seat: 0,
          userId: `ambient_host_${preset.code}`,
          username: preset.hostName,
          level: preset.level,
          isVip: preset.vip,
          avatarId: preset.vip ? 'rostam' : 'siavash',
          frameId: preset.vip ? 'gold' : 'emerald',
          cardBackId: 'perspolis',
          isHost: true,
          isBot: true,
        },
        1: null,
        2: null,
        3: null,
      };

      for (let i = 1; i < preset.count; i++) {
        const s = i as SeatIndex;
        seats[s] = {
          seat: s,
          userId: `ambient_guest_${preset.code}_${s}`,
          username: fillers[(i + preset.hands) % fillers.length],
          level: 5 + i * 3,
          isVip: i === 2,
          avatarId: i === 2 ? 'tahmineh' : 'sohrab',
          frameId: 'rare',
          cardBackId: 'termeh',
          isHost: false,
          isBot: true,
        };
      }

      this.rooms.set(preset.code, {
        code: preset.code,
        hostUserId: `ambient_host_${preset.code}`,
        hostUsername: preset.hostName,
        settings: {
          isShared: true,
          allowChat: true,
          allowVoice: preset.voice,
          entryFeeCoins: preset.entry,
          targetHands: preset.hands,
          hakemMethod: 'first_ace',
        },
        seats,
        status: 'waiting',
        createdAt: Date.now() - preset.count * 25000,
        isAmbient: true,
      });
    }
  }

  private generateUniqueCode(): string {
    for (let attempt = 0; attempt < 50; attempt++) {
      const code = String(Math.floor(10000 + Math.random() * 90000));
      if (!this.rooms.has(code)) return code;
    }
    return String(Date.now()).slice(-5);
  }

  private toSnapshot(room: InternalPrivateRoom): PrivateRoomSnapshot {
    const seatsArr: Array<PrivateRoomSeat | null> = ([0, 1, 2, 3] as SeatIndex[]).map((s) => {
      const occupant = room.seats[s];
      if (!occupant) return null;
      const { socketId: _ignored, ...pub } = occupant;
      return pub;
    });
    const playerCount = seatsArr.filter(Boolean).length;

    return {
      code: room.code,
      hostUserId: room.hostUserId,
      hostUsername: room.hostUsername,
      settings: { ...room.settings },
      seats: seatsArr,
      playerCount,
      maxPlayers: 4,
      status: room.status,
      createdAt: room.createdAt,
    };
  }

  public createRoom(
    socket: Socket,
    identity: SocketUserIdentity,
    rawSettings: Partial<PrivateRoomSettings>
  ): PrivateRoomSnapshot {
    this.leaveRoom(socket);

    const targetHands = VALID_PRIVATE_HANDS.includes(rawSettings.targetHands as TargetHands)
      ? (rawSettings.targetHands as TargetHands)
      : 5;

    const settings: PrivateRoomSettings = {
      isShared: Boolean(rawSettings.isShared),
      allowChat: rawSettings.allowChat !== false,
      allowVoice: Boolean(rawSettings.allowVoice && identity.isVip),
      entryFeeCoins: Math.max(0, Math.floor(Number(rawSettings.entryFeeCoins ?? 0))),
      targetHands,
      hakemMethod: rawSettings.hakemMethod ?? 'first_ace',
    };

    const code = this.generateUniqueCode();
    const room: InternalPrivateRoom = {
      code,
      hostUserId: identity.userId,
      hostUsername: identity.username,
      settings,
      seats: {
        0: {
          seat: 0,
          userId: identity.userId,
          username: identity.username,
          level: identity.level,
          isVip: identity.isVip,
          avatarId: identity.avatarId,
          frameId: identity.frameId,
          cardBackId: identity.cardBackId,
          isHost: true,
          socketId: socket.id,
        },
        1: null,
        2: null,
        3: null,
      },
      status: 'waiting',
      createdAt: Date.now(),
      isAmbient: false,
    };

    this.rooms.set(code, room);
    this.socketToRoomCode.set(socket.id, code);
    socket.join(`private:${code}`);

    const snapshot = this.toSnapshot(room);
    socket.emit('private_room:updated', { room: snapshot });

    if (settings.isShared) {
      this.io.emit('private_room:shared_list_changed');
      this.publishInviteToPublicChat(identity, snapshot).catch(() => {});
    }

    return snapshot;
  }

  public joinRoomByCode(
    socket: Socket,
    identity: SocketUserIdentity,
    rawCode: string
  ): void {
    const code = String(rawCode).replace(/[^\d]/g, '').slice(0, 5);
    const room = this.rooms.get(code);

    if (!room) {
      socket.emit('private_room:error', { message: 'اتاقی با این کد ۵ رقمی پیدا نشد.' });
      return;
    }

    if (room.status !== 'waiting') {
      socket.emit('private_room:error', { message: 'بازی این اتاق قبلاً شروع شده است.' });
      return;
    }

    // اگر همین کاربر قبلاً داخل اتاق بوده، وضعیت را برمی‌گردانیم
    const existingSeat = ([0, 1, 2, 3] as SeatIndex[]).find(
      (s) => room.seats[s]?.userId === identity.userId
    );
    if (existingSeat !== undefined) {
      room.seats[existingSeat]!.socketId = socket.id;
      this.socketToRoomCode.set(socket.id, code);
      socket.join(`private:${code}`);
      socket.emit('private_room:updated', { room: this.toSnapshot(room) });
      return;
    }

    const emptySeat = ([0, 1, 2, 3] as SeatIndex[]).find((s) => room.seats[s] === null);
    if (emptySeat === undefined) {
      socket.emit('private_room:error', { message: 'ظرفیت این اتاق تکمیل (۴/۴) است.' });
      return;
    }

    this.leaveRoom(socket);

    room.seats[emptySeat] = {
      seat: emptySeat,
      userId: identity.userId,
      username: identity.username,
      level: identity.level,
      isVip: identity.isVip,
      avatarId: identity.avatarId,
      frameId: identity.frameId,
      cardBackId: identity.cardBackId,
      isHost: false,
      socketId: socket.id,
    };

    this.socketToRoomCode.set(socket.id, code);
    socket.join(`private:${code}`);

    const snapshot = this.toSnapshot(room);
    this.io.to(`private:${code}`).emit('private_room:updated', { room: snapshot });

    if (room.settings.isShared) {
      this.io.emit('private_room:shared_list_changed');
    }

    // اگر اتاق اشتراکی محیطی است و ۴ نفر تکمیل شد، خودکار بازی را شروع کن
    if (room.isAmbient && snapshot.playerCount === 4) {
      setTimeout(() => this.launchRoomMatch(room), 900);
    }
  }

  public swapSeat(socket: Socket, targetSeat: SeatIndex): void {
    const code = this.socketToRoomCode.get(socket.id);
    if (!code) return;
    const room = this.rooms.get(code);
    if (!room || room.status !== 'waiting') return;

    const currentSeat = ([0, 1, 2, 3] as SeatIndex[]).find(
      (s) => room.seats[s]?.socketId === socket.id
    );
    if (currentSeat === undefined || currentSeat === targetSeat) return;
    if (room.seats[targetSeat] !== null) return;

    const moving = room.seats[currentSeat]!;
    room.seats[currentSeat] = null;
    room.seats[targetSeat] = { ...moving, seat: targetSeat };

    this.io.to(`private:${code}`).emit('private_room:updated', {
      room: this.toSnapshot(room),
    });
  }

  public startRoomByHost(socket: Socket): void {
    const code = this.socketToRoomCode.get(socket.id);
    if (!code) return;
    const room = this.rooms.get(code);
    if (!room || room.status !== 'waiting') return;

    const callerSeat = ([0, 1, 2, 3] as SeatIndex[]).find(
      (s) => room.seats[s]?.socketId === socket.id
    );
    if (callerSeat === undefined) return;
    const occupant = room.seats[callerSeat]!;

    // میزبان واقعی یا در اتاق محیطی هر بازیکن واقعی می‌تواند بازی را شروع کند
    if (!room.isAmbient && !occupant.isHost) {
      socket.emit('private_room:error', { message: 'فقط میزبان می‌تواند بازی را شروع کند.' });
      return;
    }

    this.launchRoomMatch(room);
  }

  private launchRoomMatch(room: InternalPrivateRoom): void {
    room.status = 'in_game';
    const matchId = `priv_${room.code}_${Date.now()}`;

    const entries: Array<{
      seat: SeatIndex;
      socket?: Socket;
      identity: SocketUserIdentity;
      isBot: boolean;
    }> = [];

    for (const s of [0, 1, 2, 3] as SeatIndex[]) {
      const occupant = room.seats[s];
      if (!occupant) continue;

      const sock = occupant.socketId
        ? this.io.sockets.sockets.get(occupant.socketId)
        : undefined;

      entries.push({
        seat: s,
        socket: sock,
        isBot: Boolean(occupant.isBot || !sock),
        identity: {
          userId: occupant.userId,
          username: occupant.username,
          level: occupant.level,
          isVip: occupant.isVip,
          avatarId: occupant.avatarId,
          frameId: occupant.frameId,
          cardBackId: occupant.cardBackId,
        },
      });

      if (occupant.socketId) {
        this.socketToRoomCode.delete(occupant.socketId);
        sock?.leave(`private:${room.code}`);
      }
    }

    const hostSeat =
      ([0, 1, 2, 3] as SeatIndex[]).find((s) => room.seats[s]?.isHost) ?? 0;

    const config: MatchConfig = {
      matchId,
      targetHands: room.settings.targetHands,
      hakemMethod: room.settings.hakemMethod,
      hostSeat,
      entryFeeCoins: room.settings.entryFeeCoins,
      turnTimeoutSec: 25,
      hokmTimeoutSec: 20,
      allowChat: room.settings.allowChat,
      allowVoice: room.settings.allowVoice,
      mode: 'private',
      tier: QUICK_MATCH_TIERS[0].id,
    };

    this.matchManager.startCustomMatch({ matchId, config, entries });

    if (!room.isAmbient) {
      this.rooms.delete(room.code);
    } else {
      // بازسازی اتاق محیطی برای استفاده بعدی
      room.status = 'waiting';
      for (const s of [0, 1, 2, 3] as SeatIndex[]) {
        if (room.seats[s] && !room.seats[s]!.isBot) {
          room.seats[s] = null;
        }
      }
    }

    if (room.settings.isShared) {
      this.io.emit('private_room:shared_list_changed');
    }
  }

  public async publishInviteToPublicChat(
    identity: SocketUserIdentity,
    room: PrivateRoomSnapshot
  ): Promise<void> {
    const content = `دعوت به اتاق ${room.settings.targetHands} دستی (ورودی: ${
      room.settings.entryFeeCoins === 0 ? 'رایگان' : `${room.settings.entryFeeCoins} سکه`
    }) — کد ورود: ${room.code}`;

    try {
      await ensureUserRecord(identity);
      const saved = await prisma.chatMessage.create({
        data: {
          channel: 'public',
          senderId: identity.userId,
          content,
          roomCode: room.code,
        },
      });
      this.io.emit('chat:public_new', {
        id: saved.id,
        senderId: identity.userId,
        senderName: identity.username,
        content,
        roomCode: room.code,
        entryFeeCoins: room.settings.entryFeeCoins,
        targetHands: room.settings.targetHands,
        createdAt: saved.createdAt.toISOString(),
      });
    } catch {
      this.io.emit('chat:public_new', {
        id: `inv_${Date.now()}`,
        senderId: identity.userId,
        senderName: identity.username,
        content,
        roomCode: room.code,
        entryFeeCoins: room.settings.entryFeeCoins,
        targetHands: room.settings.targetHands,
        createdAt: new Date().toISOString(),
      });
    }
  }

  public leaveRoom(socket: Socket): void {
    const code = this.socketToRoomCode.get(socket.id);
    if (!code) return;

    this.socketToRoomCode.delete(socket.id);
    socket.leave(`private:${code}`);

    const room = this.rooms.get(code);
    if (!room) return;

    const leavingSeat = ([0, 1, 2, 3] as SeatIndex[]).find(
      (s) => room.seats[s]?.socketId === socket.id
    );
    if (leavingSeat === undefined) return;

    const wasHost = room.seats[leavingSeat]?.isHost;
    room.seats[leavingSeat] = null;

    const remainingHumanSeats = ([0, 1, 2, 3] as SeatIndex[]).filter(
      (s) => room.seats[s] && !room.seats[s]!.isBot
    );

    if (!room.isAmbient && remainingHumanSeats.length === 0) {
      this.rooms.delete(code);
    } else {
      if (wasHost && !room.isAmbient && remainingHumanSeats.length > 0) {
        const nextHost = room.seats[remainingHumanSeats[0]]!;
        nextHost.isHost = true;
        room.hostUserId = nextHost.userId;
        room.hostUsername = nextHost.username;
      }
      this.io.to(`private:${code}`).emit('private_room:updated', {
        room: this.toSnapshot(room),
      });
    }

    if (room.settings.isShared) {
      this.io.emit('private_room:shared_list_changed');
    }
  }

  public handleDisconnect(socket: Socket): void {
    this.leaveRoom(socket);
  }

  public listSharedRooms(): PrivateRoomSnapshot[] {
    const result: PrivateRoomSnapshot[] = [];
    for (const room of this.rooms.values()) {
      if (!room.settings.isShared || room.status !== 'waiting') continue;
      result.push(this.toSnapshot(room));
    }
    return result.sort((a, b) => b.createdAt - a.createdAt);
  }

  public getRoomByCode(code: string): PrivateRoomSnapshot | null {
    const room = this.rooms.get(code);
    return room ? this.toSnapshot(room) : null;
  }
}
