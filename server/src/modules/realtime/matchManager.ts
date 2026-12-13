import type { Server, Socket } from 'socket.io';
import {
  chooseBotCard,
  chooseBotHokmSuit,
  HokmEngine,
  QUICK_MATCH_TIERS,
  type MatchConfig,
  type PlayedCard,
  type PlayerSlot,
  type QuickMatchTierConfig,
  type SeatIndex,
  type Suit,
} from '@hokm-master/shared';
import { ensureUserRecord, prisma } from '../../db.js';
import type { LiveMatchSummary, SocketUserIdentity } from './types.js';

interface QueueEntry {
  socket: Socket;
  identity: SocketUserIdentity;
  tier: QuickMatchTierConfig;
  joinedAt: number;
  fillTimer?: ReturnType<typeof setTimeout>;
}

interface LiveMatchRoom {
  matchId: string;
  engine: HokmEngine;
  tier: QuickMatchTierConfig;
  startedAt: number;
  isAmbient: boolean;
  seatSockets: Partial<Record<SeatIndex, string>>;
  spectatorSockets: Set<string>;
  isResolvingTrick: boolean;
  displayedTrick: PlayedCard[];
  trickWinnerSeat: SeatIndex | null;
  actionTimer?: ReturnType<typeof setTimeout>;
  resolveTimer?: ReturnType<typeof setTimeout>;
  nextHandTimer?: ReturnType<typeof setTimeout>;
}

const BOT_NAMES = [
  { name: 'آرش کمانگیر', level: 12, vip: true, avatar: 'rostam', frame: 'gold', back: 'perspolis' },
  { name: 'تهمینه', level: 9, vip: false, avatar: 'tahmineh', frame: 'emerald', back: 'termeh' },
  { name: 'سهراب', level: 7, vip: false, avatar: 'sohrab', frame: 'rare', back: 'pomegranate' },
  { name: 'گردآفرید', level: 15, vip: true, avatar: 'gordafarid', frame: 'epic', back: 'emerald' },
  { name: 'سیاوش', level: 8, vip: false, avatar: 'siavash', frame: 'common', back: 'perspolis' },
  { name: 'کاوه آهنگر', level: 18, vip: true, avatar: 'kaveh', frame: 'legendary', back: 'termeh' },
  { name: 'رودابه', level: 6, vip: false, avatar: 'tahmineh', frame: 'rare', back: 'pomegranate' },
  { name: 'زال دستان', level: 21, vip: true, avatar: 'hakem', frame: 'legendary', back: 'perspolis' },
  { name: 'اسفندیار', level: 14, vip: true, avatar: 'rostam', frame: 'epic', back: 'termeh' },
  { name: 'آتوسا', level: 11, vip: false, avatar: 'gordafarid', frame: 'emerald', back: 'emerald' },
  { name: 'بابک', level: 16, vip: true, avatar: 'kaveh', frame: 'gold', back: 'perspolis' },
  { name: 'سورنا', level: 10, vip: false, avatar: 'sohrab', frame: 'rare', back: 'default' },
];

export class RealtimeMatchManager {
  private io: Server;
  private queues: Map<QuickMatchTierConfig['id'], QueueEntry[]> = new Map();
  private rooms: Map<string, LiveMatchRoom> = new Map();
  private socketToRoom: Map<string, { matchId: string; role: SeatIndex | 'spectator' }> = new Map();

  constructor(io: Server) {
    this.io = io;
    for (const tier of QUICK_MATCH_TIERS) {
      this.queues.set(tier.id, []);
    }
    this.seedAmbientLiveMatches();
  }

  private seedAmbientLiveMatches(): void {
    const presets: Array<{ tier: QuickMatchTierConfig; mode: MatchConfig['mode'] }> = [
      { tier: QUICK_MATCH_TIERS[0], mode: 'quick' },
      { tier: QUICK_MATCH_TIERS[1], mode: 'quick' },
      { tier: QUICK_MATCH_TIERS[2], mode: 'tournament' },
      { tier: QUICK_MATCH_TIERS[3], mode: 'quick' },
    ];

    presets.forEach((preset, idx) => {
      setTimeout(() => {
        this.spawnAmbientMatch(preset.tier, preset.mode, idx);
      }, idx * 450);
    });
  }

  private spawnAmbientMatch(
    tier: QuickMatchTierConfig,
    mode: MatchConfig['mode'],
    offsetIdx = 0
  ): void {
    const shuffled = [...BOT_NAMES].sort(() => Math.random() - 0.5);
    const chosen = shuffled.slice(0, 4);
    const matchId = `live_${tier.id}_${Date.now()}_${offsetIdx}`;

    const players: PlayerSlot[] = chosen.map((b, i) => ({
      seat: i as SeatIndex,
      userId: `bot_live_${matchId}_${i}`,
      username: b.name,
      level: b.level,
      isBot: true,
      isVip: b.vip,
      isConnected: true,
      avatarId: b.avatar,
      frameId: b.frame,
      cardBackId: b.back,
      reshuffleUsedInMatch: false,
    }));

    const config: MatchConfig = {
      matchId,
      targetHands: tier.targetHands,
      hakemMethod: 'first_ace',
      hostSeat: 0,
      entryFeeCoins: tier.entryFeeCoins,
      turnTimeoutSec: 25,
      hokmTimeoutSec: 20,
      allowChat: true,
      allowVoice: false,
      mode,
      tier: tier.id,
    };

    const engine = new HokmEngine(config, players);
    engine.startMatch();

    const room: LiveMatchRoom = {
      matchId,
      engine,
      tier,
      startedAt: Date.now(),
      isAmbient: true,
      seatSockets: {},
      spectatorSockets: new Set(),
      isResolvingTrick: false,
      displayedTrick: [],
      trickWinnerSeat: null,
    };

    this.rooms.set(matchId, room);
    this.scheduleNextAction(room);
  }

  public joinQuickMatchQueue(
    socket: Socket,
    identity: SocketUserIdentity,
    tierId: QuickMatchTierConfig['id']
  ): void {
    this.leaveQueue(socket.id);
    this.leaveCurrentRoom(socket);

    const tier = QUICK_MATCH_TIERS.find((t) => t.id === tierId) ?? QUICK_MATCH_TIERS[0];
    const queue = this.queues.get(tier.id)!;

    ensureUserRecord(identity).catch(() => {});

    const entry: QueueEntry = {
      socket,
      identity,
      tier,
      joinedAt: Date.now(),
    };

    queue.push(entry);

    queue.forEach((q) => {
      q.socket.emit('quick_match:status', {
        tierId: tier.id,
        foundCount: queue.length,
        elapsedSec: Math.floor((Date.now() - q.joinedAt) / 1000),
      });
    });

    if (queue.length >= 4) {
      const batch = queue.splice(0, 4);
      batch.forEach((e) => e.fillTimer && clearTimeout(e.fillTimer));
      this.createMatchFromQueue(batch, tier);
      return;
    }

    entry.fillTimer = setTimeout(() => {
      const currentQueue = this.queues.get(tier.id)!;
      if (!currentQueue.includes(entry)) return;
      const batch = currentQueue.splice(0, Math.min(4, currentQueue.length));
      batch.forEach((e) => e.fillTimer && clearTimeout(e.fillTimer));
      this.createMatchFromQueue(batch, tier);
    }, 2600);
  }

  public leaveQueue(socketId: string): void {
    for (const queue of this.queues.values()) {
      const idx = queue.findIndex((e) => e.socket.id === socketId);
      if (idx !== -1) {
        const [removed] = queue.splice(idx, 1);
        if (removed.fillTimer) clearTimeout(removed.fillTimer);
      }
    }
  }

  private createMatchFromQueue(entries: QueueEntry[], tier: QuickMatchTierConfig): void {
    const matchId = `qm_${tier.id}_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    const usedNames = new Set(entries.map((e) => e.identity.username));
    const availableBots = [...BOT_NAMES]
      .filter((b) => !usedNames.has(b.name))
      .sort(() => Math.random() - 0.5);

    const players: PlayerSlot[] = [];
    const seatSockets: Partial<Record<SeatIndex, string>> = {};

    for (let i = 0; i < 4; i++) {
      const seat = i as SeatIndex;
      const human = entries[i];
      if (human) {
        seatSockets[seat] = human.socket.id;
        players.push({
          seat,
          userId: human.identity.userId,
          username: human.identity.username,
          level: human.identity.level,
          isBot: false,
          isVip: human.identity.isVip,
          isConnected: true,
          avatarId: human.identity.avatarId,
          frameId: human.identity.frameId,
          cardBackId: human.identity.cardBackId,
          reshuffleUsedInMatch: false,
        });
      } else {
        const bot = availableBots.pop() ?? BOT_NAMES[i];
        players.push({
          seat,
          userId: `bot_${matchId}_${seat}`,
          username: bot.name,
          level: bot.level,
          isBot: true,
          isVip: bot.vip,
          isConnected: true,
          avatarId: bot.avatar,
          frameId: bot.frame,
          cardBackId: bot.back,
          reshuffleUsedInMatch: false,
        });
      }
    }

    const config: MatchConfig = {
      matchId,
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
    };

    const engine = new HokmEngine(config, players);
    engine.startMatch();

    const room: LiveMatchRoom = {
      matchId,
      engine,
      tier,
      startedAt: Date.now(),
      isAmbient: false,
      seatSockets,
      spectatorSockets: new Set(),
      isResolvingTrick: false,
      displayedTrick: [],
      trickWinnerSeat: null,
    };

    this.rooms.set(matchId, room);

    entries.forEach((entry, idx) => {
      const seat = idx as SeatIndex;
      this.socketToRoom.set(entry.socket.id, { matchId, role: seat });
      entry.socket.join(matchId);
      entry.socket.emit('quick_match:found', {
        matchId,
        seat,
        tierId: tier.id,
      });
    });

    setTimeout(() => {
      this.broadcastRoomState(room, { isDealing: true });
      setTimeout(() => {
        this.broadcastRoomState(room, { isDealing: false });
        this.scheduleNextAction(room);
      }, 950);
    }, 650);
  }


  public startCustomMatch(params: {
    matchId: string;
    config: MatchConfig;
    entries: Array<{
      seat: SeatIndex;
      socket?: Socket;
      identity: SocketUserIdentity;
      isBot: boolean;
    }>;
  }): void {
    const usedNames = new Set(params.entries.map((e) => e.identity.username));
    const availableBots = [...BOT_NAMES]
      .filter((b) => !usedNames.has(b.name))
      .sort(() => Math.random() - 0.5);

    const entryBySeat = new Map(params.entries.map((e) => [e.seat, e]));
    const players: PlayerSlot[] = [];
    const seatSockets: Partial<Record<SeatIndex, string>> = {};

    for (const seat of [0, 1, 2, 3] as SeatIndex[]) {
      const entry = entryBySeat.get(seat);
      if (entry) {
        if (entry.socket && !entry.isBot) {
          seatSockets[seat] = entry.socket.id;
        }
        players.push({
          seat,
          userId: entry.identity.userId,
          username: entry.identity.username,
          level: entry.identity.level,
          isBot: entry.isBot,
          isVip: entry.identity.isVip,
          isConnected: true,
          avatarId: entry.identity.avatarId,
          frameId: entry.identity.frameId,
          cardBackId: entry.identity.cardBackId,
          reshuffleUsedInMatch: false,
        });
      } else {
        const bot = availableBots.pop() ?? BOT_NAMES[seat];
        players.push({
          seat,
          userId: `bot_${params.matchId}_${seat}`,
          username: bot.name,
          level: bot.level,
          isBot: true,
          isVip: bot.vip,
          isConnected: true,
          avatarId: bot.avatar,
          frameId: bot.frame,
          cardBackId: bot.back,
          reshuffleUsedInMatch: false,
        });
      }
    }

    const tier =
      QUICK_MATCH_TIERS.find((t) => t.id === params.config.tier) ?? QUICK_MATCH_TIERS[0];

    const engine = new HokmEngine(params.config, players);
    engine.startMatch();

    const room: LiveMatchRoom = {
      matchId: params.matchId,
      engine,
      tier,
      startedAt: Date.now(),
      isAmbient: false,
      seatSockets,
      spectatorSockets: new Set(),
      isResolvingTrick: false,
      displayedTrick: [],
      trickWinnerSeat: null,
    };

    this.rooms.set(params.matchId, room);

    for (const entry of params.entries) {
      if (!entry.socket || entry.isBot) continue;
      this.leaveQueue(entry.socket.id);
      this.leaveCurrentRoom(entry.socket);
      this.socketToRoom.set(entry.socket.id, { matchId: params.matchId, role: entry.seat });
      entry.socket.join(params.matchId);
      entry.socket.emit("quick_match:found", {
        matchId: params.matchId,
        seat: entry.seat,
        tierId: tier.id,
      });
    }

    setTimeout(() => {
      this.broadcastRoomState(room, { isDealing: true });
      setTimeout(() => {
        this.broadcastRoomState(room, { isDealing: false });
        this.scheduleNextAction(room);
      }, 950);
    }, 550);
  }

  public joinSpectate(socket: Socket, matchId: string): boolean {
    const room = this.rooms.get(matchId);
    if (!room) {
      socket.emit('game:error', { message: 'این میز دیگر فعال نیست.' });
      return false;
    }

    this.leaveQueue(socket.id);
    this.leaveCurrentRoom(socket);

    room.spectatorSockets.add(socket.id);
    this.socketToRoom.set(socket.id, { matchId, role: 'spectator' });
    socket.join(matchId);

    this.emitStateToSocket(room, socket, 'spectator');
    this.broadcastSpectatorCount(room);
    return true;
  }

  public handleSelectHokm(socket: Socket, suit: Suit): void {
    const membership = this.socketToRoom.get(socket.id);
    if (!membership || membership.role === 'spectator') return;
    const room = this.rooms.get(membership.matchId);
    if (!room) return;

    try {
      this.clearRoomTimers(room);
      room.engine.selectHokm(membership.role, suit);
      this.broadcastRoomState(room, { isDealing: true });

      room.actionTimer = setTimeout(() => {
        this.broadcastRoomState(room, { isDealing: false });
        this.scheduleNextAction(room);
      }, 950);
    } catch (err) {
      socket.emit('game:error', {
        message: err instanceof Error ? err.message : 'خطا در انتخاب حکم',
      });
    }
  }

  public handlePlayCard(socket: Socket, cardId: string): void {
    const membership = this.socketToRoom.get(socket.id);
    if (!membership || membership.role === 'spectator') return;
    const room = this.rooms.get(membership.matchId);
    if (!room || room.isResolvingTrick) return;

    this.executeCardPlay(room, membership.role, cardId, socket);
  }

  public handleUseReshuffle(socket: Socket): void {
    const membership = this.socketToRoom.get(socket.id);
    if (!membership || membership.role === 'spectator') return;
    const room = this.rooms.get(membership.matchId);
    if (!room) return;

    try {
      this.clearRoomTimers(room);
      room.engine.useReshuffleTicket(membership.role);
      this.broadcastRoomState(room, { isDealing: true });
      room.actionTimer = setTimeout(() => {
        this.broadcastRoomState(room, { isDealing: false });
        this.scheduleNextAction(room);
      }, 950);
    } catch (err) {
      socket.emit('game:error', {
        message: err instanceof Error ? err.message : 'امکان بازچینش وجود ندارد',
      });
    }
  }

  public handleContinueNextHand(socket: Socket): void {
    const membership = this.socketToRoom.get(socket.id);
    if (!membership || membership.role === 'spectator') return;
    const room = this.rooms.get(membership.matchId);
    if (!room) return;

    const full = room.engine.getFullState();
    if (full.phase !== 'HAND_OVER') return;
    this.startNextHand(room);
  }

  public handleTableChat(
    socket: Socket,
    payload: { kind: 'phrase' | 'sticker'; content: string }
  ): void {
    const membership = this.socketToRoom.get(socket.id);
    if (!membership || membership.role === 'spectator') return;
    const room = this.rooms.get(membership.matchId);
    if (!room) return;

    this.io.to(room.matchId).emit('game:chat', {
      seat: membership.role,
      kind: payload.kind,
      content: payload.content,
      id: Date.now(),
    });
  }

  public leaveCurrentRoom(socket: Socket): void {
    const membership = this.socketToRoom.get(socket.id);
    if (!membership) return;

    const room = this.rooms.get(membership.matchId);
    this.socketToRoom.delete(socket.id);
    socket.leave(membership.matchId);

    if (!room) return;

    if (membership.role === 'spectator') {
      room.spectatorSockets.delete(socket.id);
      this.broadcastSpectatorCount(room);
    } else {
      const seat = membership.role;
      delete room.seatSockets[seat];
      room.engine.setPlayerConnection(seat, false);
      this.broadcastRoomState(room);

      const hasAnyHumansLeft =
        Object.keys(room.seatSockets).length > 0 || room.spectatorSockets.size > 0;

      if (!hasAnyHumansLeft && !room.isAmbient) {
        this.destroyRoom(room.matchId);
      } else {
        this.scheduleNextAction(room);
      }
    }
  }

  public handleDisconnect(socket: Socket): void {
    this.leaveQueue(socket.id);
    this.leaveCurrentRoom(socket);
  }

  private executeCardPlay(
    room: LiveMatchRoom,
    seat: SeatIndex,
    cardId: string,
    originSocket?: Socket
  ): void {
    try {
      this.clearRoomTimers(room);
      const result = room.engine.playCard(seat, cardId);

      if (result.completedTrick) {
        room.isResolvingTrick = true;
        room.displayedTrick = result.completedTrick.plays;
        room.trickWinnerSeat = result.completedTrick.winnerSeat;
        this.broadcastRoomState(room);

        room.resolveTimer = setTimeout(() => {
          room.isResolvingTrick = false;
          room.displayedTrick = [];
          room.trickWinnerSeat = null;
          this.broadcastRoomState(room);

          const full = room.engine.getFullState();
          if (full.phase === 'MATCH_OVER') {
            this.onMatchFinished(room);
          } else if (full.phase === 'HAND_OVER') {
            const hasHumans = Object.keys(room.seatSockets).length > 0;
            room.nextHandTimer = setTimeout(
              () => {
                if (room.engine.getFullState().phase === 'HAND_OVER') {
                  this.startNextHand(room);
                }
              },
              hasHumans ? 5500 : 2200
            );
          } else {
            this.scheduleNextAction(room);
          }
        }, 1150);
      } else {
        room.displayedTrick = room.engine.getFullState().currentTrick;
        room.trickWinnerSeat = null;
        this.broadcastRoomState(room);
        this.scheduleNextAction(room);
      }
    } catch (err) {
      if (originSocket) {
        originSocket.emit('game:error', {
          message: err instanceof Error ? err.message : 'حرکت نامعتبر است',
        });
      }
    }
  }

  private startNextHand(room: LiveMatchRoom): void {
    this.clearRoomTimers(room);
    room.engine.startNextHand();
    room.displayedTrick = [];
    room.trickWinnerSeat = null;
    this.broadcastRoomState(room, { isDealing: true });

    room.actionTimer = setTimeout(() => {
      this.broadcastRoomState(room, { isDealing: false });
      this.scheduleNextAction(room);
    }, 950);
  }

  private scheduleNextAction(room: LiveMatchRoom): void {
    if (room.isResolvingTrick) return;
    if (room.actionTimer) clearTimeout(room.actionTimer);

    const full = room.engine.getFullState();
    if (full.phase === 'MATCH_OVER' || full.phase === 'HAND_OVER') return;

    if (full.phase === 'SELECTING_HOKM') {
      const hakem = full.players[full.hakemSeat];
      const isBotControlled = hakem.isBot || !hakem.isConnected;
      const delayMs = isBotControlled ? 1100 : full.config.hokmTimeoutSec * 1000;

      room.actionTimer = setTimeout(() => {
        const st = room.engine.getFullState();
        if (st.phase !== 'SELECTING_HOKM') return;
        const suit = chooseBotHokmSuit(st.hands[st.hakemSeat]);
        room.engine.selectHokm(st.hakemSeat, suit);
        this.broadcastRoomState(room, { isDealing: true });

        room.actionTimer = setTimeout(() => {
          this.broadcastRoomState(room, { isDealing: false });
          this.scheduleNextAction(room);
        }, 950);
      }, delayMs);
      return;
    }

    if (full.phase === 'PLAYING') {
      const currentPlayer = full.players[full.currentTurn];
      const isBotControlled = currentPlayer.isBot || !currentPlayer.isConnected;
      const delayMs = isBotControlled
        ? room.isAmbient
          ? 1250
          : 780
        : full.config.turnTimeoutSec * 1000;

      room.actionTimer = setTimeout(() => {
        const st = room.engine.getFullState();
        if (st.phase !== 'PLAYING') return;
        const legal = room.engine.getLegalCards(st.currentTurn);
        if (legal.length === 0) return;
        const chosen = chooseBotCard(st, st.currentTurn, legal);
        this.executeCardPlay(room, st.currentTurn, chosen.id);
      }, delayMs);
    }
  }

  private async onMatchFinished(room: LiveMatchRoom): Promise<void> {
    const full = room.engine.getFullState();
    const replay = room.engine.getReplayLog();

    this.io.to(room.matchId).emit('game:replay', { replay });

    if (!room.isAmbient) {
      try {
        await prisma.matchHistory.create({
          data: {
            id: room.matchId,
            mode: full.config.mode,
            tier: full.config.tier ?? null,
            targetHands: full.config.targetHands,
            entryFee: full.config.entryFeeCoins,
            winnerTeam: full.matchWinnerTeam,
            scoreA: full.matchScore.A,
            scoreB: full.matchScore.B,
            playersJson: JSON.stringify(Object.values(full.players)),
            replayJson: JSON.stringify(replay),
            finishedAt: new Date(),
          },
        });
      } catch {
        // جلوگیری از خطای تکراری در دیتابیس
      }
    }

    if (room.isAmbient) {
      const { tier } = room;
      const mode = full.config.mode;
      setTimeout(() => {
        this.destroyRoom(room.matchId);
        this.spawnAmbientMatch(tier, mode);
      }, 4500);
    }
  }

  private broadcastRoomState(
    room: LiveMatchRoom,
    extra: { isDealing?: boolean } = {}
  ): void {
    for (const [seatKey, socketId] of Object.entries(room.seatSockets)) {
      if (!socketId) continue;
      const sock = this.io.sockets.sockets.get(socketId);
      if (sock) {
        this.emitStateToSocket(room, sock, Number(seatKey) as SeatIndex, extra);
      }
    }

    for (const specId of room.spectatorSockets) {
      const sock = this.io.sockets.sockets.get(specId);
      if (sock) {
        this.emitStateToSocket(room, sock, 'spectator', extra);
      }
    }
  }

  private emitStateToSocket(
    room: LiveMatchRoom,
    socket: Socket,
    role: SeatIndex | 'spectator',
    extra: { isDealing?: boolean } = {}
  ): void {
    const sanitized = room.engine.getSanitizedStateForViewer(role);
    socket.emit('game:state', {
      matchId: room.matchId,
      state: sanitized,
      displayedTrick: room.displayedTrick.length > 0 ? room.displayedTrick : sanitized.currentTrick,
      trickWinnerSeat: room.trickWinnerSeat,
      isDealing: extra.isDealing ?? false,
      spectatorCount: room.spectatorSockets.size + (room.isAmbient ? 4 : 1),
    });
  }

  private broadcastSpectatorCount(room: LiveMatchRoom): void {
    this.io.to(room.matchId).emit('game:spectators', {
      spectatorCount: room.spectatorSockets.size + (room.isAmbient ? 4 : 1),
    });
  }

  private clearRoomTimers(room: LiveMatchRoom): void {
    if (room.actionTimer) clearTimeout(room.actionTimer);
    if (room.resolveTimer) clearTimeout(room.resolveTimer);
    if (room.nextHandTimer) clearTimeout(room.nextHandTimer);
    room.actionTimer = undefined;
    room.resolveTimer = undefined;
    room.nextHandTimer = undefined;
  }

  private destroyRoom(matchId: string): void {
    const room = this.rooms.get(matchId);
    if (!room) return;
    this.clearRoomTimers(room);
    this.rooms.delete(matchId);
  }

  public listLiveMatches(): LiveMatchSummary[] {
    const list: LiveMatchSummary[] = [];

    for (const room of this.rooms.values()) {
      const full = room.engine.getFullState();
      if (full.phase === 'MATCH_OVER') continue;

      list.push({
        matchId: room.matchId,
        mode: full.config.mode,
        tier: room.tier.id,
        tierLabelFa: room.tier.nameFa,
        entryFeeCoins: full.config.entryFeeCoins,
        targetHands: full.config.targetHands,
        handNumber: full.handNumber,
        matchScore: { ...full.matchScore },
        handTricks: { ...full.handTricks },
        spectatorCount: room.spectatorSockets.size + (room.isAmbient ? 4 : 1),
        startedAt: room.startedAt,
        players: ([0, 1, 2, 3] as SeatIndex[]).map((seat) => {
          const p = full.players[seat];
          return {
            seat,
            userId: p.userId,
            username: p.username,
            level: p.level,
            avatarId: p.avatarId,
            frameId: p.frameId,
            isVip: p.isVip,
          };
        }),
      });
    }

    return list.sort((a, b) => b.startedAt - a.startedAt);
  }
}
