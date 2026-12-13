import { Router } from 'express';
import { ensureUserRecord, prisma } from '../../db.js';

export function createAuthRouter(): Router {
  const router = Router();

  router.post('/sync', async (req, res) => {
    try {
      const { userId, username, level, isVip, avatarId, frameId, cardBackId } = req.body ?? {};
      if (!userId || !username) {
        res.status(400).json({ error: 'userId و username الزامی هستند.' });
        return;
      }
      const user = await ensureUserRecord({
        userId: String(userId),
        username: String(username),
        level: Number(level ?? 1),
        isVip: Boolean(isVip),
        avatarId: avatarId ? String(avatarId) : 'hakem',
        frameId: frameId ? String(frameId) : 'gold',
        cardBackId: cardBackId ? String(cardBackId) : 'perspolis',
      });
      res.json({ user });
    } catch {
      res.status(500).json({ error: 'خطا در همگام‌سازی کاربر' });
    }
  });

  router.get('/replays', async (_req, res) => {
    try {
      const rows = await prisma.matchHistory.findMany({
        orderBy: { createdAt: 'desc' },
        take: 15,
      });
      res.json({
        replays: rows.map((r) => ({
          id: r.id,
          mode: r.mode,
          tier: r.tier,
          scoreA: r.scoreA,
          scoreB: r.scoreB,
          winnerTeam: r.winnerTeam,
          finishedAt: r.finishedAt,
          replay: JSON.parse(r.replayJson),
        })),
      });
    } catch {
      res.status(500).json({ error: 'خطا در دریافت بازپخش‌ها' });
    }
  });

  return router;
}
