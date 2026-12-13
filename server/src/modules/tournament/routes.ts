import { Router } from 'express';
import type { TournamentManager } from './tournamentManager.js';

export function createTournamentRouter(manager: TournamentManager): Router {
  const router = Router();

  router.get('/list', (_req, res) => {
    res.json({ tournaments: manager.listTournaments() });
  });

  router.get('/champions', (_req, res) => {
    res.json({ champions: manager.listChampions() });
  });

  router.get('/medals', (req, res) => {
    const userId = req.query.userId ? String(req.query.userId) : undefined;
    const username = req.query.username ? String(req.query.username) : 'Guest3178';
    const level = Number(req.query.level ?? 1);
    const isVip = req.query.isVip === 'true';
    const avatarId = req.query.avatarId ? String(req.query.avatarId) : 'hakem';
    const gold = Number(req.query.gold ?? 0);
    const silver = Number(req.query.silver ?? 0);
    const bronze = Number(req.query.bronze ?? 0);

    const data = manager.getMedalLeaderboard(
      userId
        ? { userId, username, level, isVip, avatarId, gold, silver, bronze }
        : undefined
    );
    res.json(data);
  });

  router.post('/:id/register', (req, res) => {
    const { userId, username, level, isVip, avatarId } = req.body ?? {};
    if (!userId || !username) {
      res.status(400).json({ error: 'اطلاعات کاربر ناقص است.' });
      return;
    }
    const result = manager.registerUser(req.params.id, {
      userId: String(userId),
      username: String(username),
      level: Number(level ?? 1),
      isVip: Boolean(isVip),
      avatarId: avatarId ? String(avatarId) : 'hakem',
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ tournament: result.tournament });
  });

  router.post('/:id/checkin', (req, res) => {
    const { userId } = req.body ?? {};
    if (!userId) {
      res.status(400).json({ error: 'شناسه کاربر الزامی است.' });
      return;
    }
    const result = manager.checkInUser(req.params.id, String(userId));
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ tournament: result.tournament });
  });

  router.post('/:id/resolve-round', (req, res) => {
    const { userId, userWon } = req.body ?? {};
    if (!userId) {
      res.status(400).json({ error: 'شناسه کاربر الزامی است.' });
      return;
    }
    const result = manager.resolveUserRound(
      req.params.id,
      String(userId),
      Boolean(userWon)
    );
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ tournament: result.tournament, medalAwarded: result.medalAwarded });
  });

  return router;
}
