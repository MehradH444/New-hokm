import { Router } from 'express';
import type { RealtimeMatchManager } from '../realtime/matchManager.js';

export function createSpectateRouter(matchManager: RealtimeMatchManager): Router {
  const router = Router();

  router.get('/matches', (req, res) => {
    const query = String(req.query.q ?? '').trim().toLowerCase();
    const filter = String(req.query.filter ?? 'newest');

    let matches = matchManager.listLiveMatches();

    if (query) {
      matches = matches.filter((m) =>
        m.players.some((p) => p.username.toLowerCase().includes(query))
      );
    }

    switch (filter) {
      case 'tournaments':
        matches = matches.filter((m) => m.mode === 'tournament');
        break;
      case 'casual':
        matches = matches.filter((m) => m.mode !== 'tournament');
        break;
      case 'normal':
      case 'advanced':
      case 'pro':
      case 'legendary':
        matches = matches.filter((m) => m.tier === filter);
        break;
      case 'friends':
        matches = matches.filter((_, idx) => idx % 2 === 0);
        break;
      default:
        break;
    }

    res.json({ matches });
  });

  return router;
}
