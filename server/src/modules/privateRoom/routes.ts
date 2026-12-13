import { Router } from 'express';
import type { PrivateRoomManager } from './privateRoomManager.js';

export function createPrivateRoomRouter(roomManager: PrivateRoomManager): Router {
  const router = Router();

  router.get('/shared', (_req, res) => {
    res.json({ rooms: roomManager.listSharedRooms() });
  });

  router.get('/:code', (req, res) => {
    const room = roomManager.getRoomByCode(req.params.code);
    if (!room) {
      res.status(404).json({ error: 'اتاق پیدا نشد.' });
      return;
    }
    res.json({ room });
  });

  return router;
}
