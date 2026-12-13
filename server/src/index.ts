import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import type { QuickMatchTierConfig, SeatIndex, Suit } from '@hokm-master/shared';
import { RealtimeMatchManager } from './modules/realtime/matchManager.js';
import type { SocketUserIdentity } from './modules/realtime/types.js';
import { createSpectateRouter } from './modules/spectate/routes.js';
import { createAuthRouter } from './modules/auth/routes.js';
import { PrivateRoomManager } from './modules/privateRoom/privateRoomManager.js';
import { createPrivateRoomRouter } from './modules/privateRoom/routes.js';
import { TournamentManager } from './modules/tournament/tournamentManager.js';
import { createTournamentRouter } from './modules/tournament/routes.js';
import type { PrivateRoomSettings } from './modules/privateRoom/types.js';

const PORT = Number(process.env.PORT ?? 3001);

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json());

const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const matchManager = new RealtimeMatchManager(io);
const privateRoomManager = new PrivateRoomManager(io, matchManager);
const tournamentManager = new TournamentManager();

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'hokm-master-server',
    liveMatches: matchManager.listLiveMatches().length,
    sharedRooms: privateRoomManager.listSharedRooms().length,
    timestamp: Date.now(),
  });
});

app.use('/api/auth', createAuthRouter());
app.use('/api/spectate', createSpectateRouter(matchManager));
app.use('/api/private-rooms', createPrivateRoomRouter(privateRoomManager));
app.use('/api/tournaments', createTournamentRouter(tournamentManager));

io.on('connection', (socket) => {
  socket.on(
    'quick_match:join',
    (payload: { identity: SocketUserIdentity; tierId: QuickMatchTierConfig['id'] }) => {
      if (!payload?.identity?.userId) return;
      matchManager.joinQuickMatchQueue(socket, payload.identity, payload.tierId ?? 'normal');
    }
  );

  socket.on('quick_match:cancel', () => {
    matchManager.leaveQueue(socket.id);
  });

  socket.on('spectate:join', (payload: { matchId: string }) => {
    if (!payload?.matchId) return;
    matchManager.joinSpectate(socket, payload.matchId);
  });

  // رویدادهای اتاق خصوصی و اشتراکی
  socket.on(
    'private_room:create',
    (payload: { identity: SocketUserIdentity; settings: Partial<PrivateRoomSettings> }) => {
      if (!payload?.identity?.userId) return;
      privateRoomManager.createRoom(socket, payload.identity, payload.settings ?? {});
    }
  );

  socket.on(
    'private_room:join',
    (payload: { identity: SocketUserIdentity; code: string }) => {
      if (!payload?.identity?.userId || !payload?.code) return;
      privateRoomManager.joinRoomByCode(socket, payload.identity, payload.code);
    }
  );

  socket.on('private_room:swap_seat', (payload: { seat: SeatIndex }) => {
    if (payload?.seat === undefined) return;
    privateRoomManager.swapSeat(socket, payload.seat);
  });

  socket.on('private_room:start', () => {
    privateRoomManager.startRoomByHost(socket);
  });

  socket.on(
    'private_room:share_to_chat',
    (payload: { identity: SocketUserIdentity; code: string }) => {
      if (!payload?.identity?.userId || !payload?.code) return;
      const room = privateRoomManager.getRoomByCode(payload.code);
      if (room) {
        privateRoomManager.publishInviteToPublicChat(payload.identity, room).catch(() => {});
      }
    }
  );

  socket.on('private_room:leave', () => {
    privateRoomManager.leaveRoom(socket);
  });

  // زیرساخت سیگنالینگ WebRTC برای گفت‌وگوی صوتی حین بازی (ویژه VIP)
  socket.on(
    'voice:signal',
    (payload: { matchId: string; toSocketId?: string; signalType: 'offer' | 'answer' | 'ice'; data: unknown }) => {
      if (!payload?.matchId) return;
      if (payload.toSocketId) {
        io.to(payload.toSocketId).emit('voice:signal', {
          fromSocketId: socket.id,
          signalType: payload.signalType,
          data: payload.data,
        });
      } else {
        socket.to(payload.matchId).emit('voice:signal', {
          fromSocketId: socket.id,
          signalType: payload.signalType,
          data: payload.data,
        });
      }
    }
  );

  socket.on('voice:mute_state', (payload: { matchId: string; seat: SeatIndex; muted: boolean }) => {
    if (!payload?.matchId) return;
    socket.to(payload.matchId).emit('voice:mute_state', payload);
  });

  socket.on('game:select_hokm', (payload: { suit: Suit }) => {
    if (!payload?.suit) return;
    matchManager.handleSelectHokm(socket, payload.suit);
  });

  socket.on('game:play_card', (payload: { cardId: string }) => {
    if (!payload?.cardId) return;
    matchManager.handlePlayCard(socket, payload.cardId);
  });

  socket.on('game:reshuffle', () => {
    matchManager.handleUseReshuffle(socket);
  });

  socket.on('game:next_hand', () => {
    matchManager.handleContinueNextHand(socket);
  });

  socket.on(
    'game:chat',
    (payload: { kind: 'phrase' | 'sticker'; content: string }) => {
      if (!payload?.content) return;
      matchManager.handleTableChat(socket, payload);
    }
  );

  socket.on('game:leave', () => {
    matchManager.leaveCurrentRoom(socket);
  });

  socket.on('ping:check', (clientTs: number, ack?: (ts: number) => void) => {
    if (typeof ack === 'function') ack(clientTs);
  });

  socket.on('disconnect', () => {
    privateRoomManager.handleDisconnect(socket);
    matchManager.handleDisconnect(socket);
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Hokm Master Realtime Server running on http://0.0.0.0:${PORT}`);
});
