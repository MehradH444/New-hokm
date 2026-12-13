import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import type { QuickMatchTierConfig, Suit } from '@hokm-master/shared';
import { RealtimeMatchManager } from './modules/realtime/matchManager.js';
import type { SocketUserIdentity } from './modules/realtime/types.js';
import { createSpectateRouter } from './modules/spectate/routes.js';
import { createAuthRouter } from './modules/auth/routes.js';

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

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'hokm-master-server',
    liveMatches: matchManager.listLiveMatches().length,
    timestamp: Date.now(),
  });
});

app.use('/api/auth', createAuthRouter());
app.use('/api/spectate', createSpectateRouter(matchManager));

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
    matchManager.handleDisconnect(socket);
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Hokm Master Realtime Server running on http://0.0.0.0:${PORT}`);
});
