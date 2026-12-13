import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Coins,
  Eye,
  RefreshCw,
  Search,
  Trophy,
  Radio,
} from 'lucide-react';
import { useAppStore } from '../../../store/useAppStore';
import { useGameStore } from '../../game/store/useGameStore';
import { formatNumberFa, toPersianDigits } from '../../../utils/format';
import type { LiveMatchSummary, SpectateFilterId } from '../types';

const SPECTATE_FILTERS: Array<{ id: SpectateFilterId; label: string }> = [
  { id: 'newest', label: 'جدیدترین' },
  { id: 'friends', label: 'فقط دوستان' },
  { id: 'tournaments', label: 'مسابقات' },
  { id: 'casual', label: 'بازی‌های عادی' },
  { id: 'normal', label: 'عادی' },
  { id: 'advanced', label: 'پیشرفته' },
  { id: 'pro', label: 'حرفه‌ای' },
  { id: 'legendary', label: 'افسانه‌ای' },
];

const FALLBACK_LIVE_MATCHES: LiveMatchSummary[] = [
  {
    matchId: 'demo_live_1',
    mode: 'quick',
    tier: 'normal',
    tierLabelFa: 'عادی',
    entryFeeCoins: 500,
    targetHands: 2,
    handNumber: 1,
    matchScore: { A: 0, B: 1 },
    handTricks: { A: 4, B: 2 },
    spectatorCount: 6,
    startedAt: Date.now() - 45000,
    players: [
      { seat: 0, userId: 'b1', username: 'آرش کمانگیر', level: 12, avatarId: 'rostam', frameId: 'gold', isVip: true },
      { seat: 1, userId: 'b2', username: 'سهراب', level: 7, avatarId: 'sohrab', frameId: 'rare', isVip: false },
      { seat: 2, userId: 'b3', username: 'تهمینه', level: 9, avatarId: 'tahmineh', frameId: 'emerald', isVip: false },
      { seat: 3, userId: 'b4', username: 'سیاوش', level: 8, avatarId: 'siavash', frameId: 'common', isVip: false },
    ],
  },
  {
    matchId: 'demo_live_2',
    mode: 'tournament',
    tier: 'pro',
    tierLabelFa: 'حرفه‌ای',
    entryFeeCoins: 15000,
    targetHands: 5,
    handNumber: 3,
    matchScore: { A: 2, B: 1 },
    handTricks: { A: 5, B: 3 },
    spectatorCount: 19,
    startedAt: Date.now() - 180000,
    players: [
      { seat: 0, userId: 'b5', username: 'کاوه آهنگر', level: 18, avatarId: 'kaveh', frameId: 'legendary', isVip: true },
      { seat: 1, userId: 'b6', username: 'گردآفرید', level: 15, avatarId: 'gordafarid', frameId: 'epic', isVip: true },
      { seat: 2, userId: 'b7', username: 'زال دستان', level: 21, avatarId: 'hakem', frameId: 'legendary', isVip: true },
      { seat: 3, userId: 'b8', username: 'اسفندیار', level: 14, avatarId: 'rostam', frameId: 'epic', isVip: true },
    ],
  },
  {
    matchId: 'demo_live_3',
    mode: 'quick',
    tier: 'legendary',
    tierLabelFa: 'افسانه‌ای',
    entryFeeCoins: 50000,
    targetHands: 7,
    handNumber: 5,
    matchScore: { A: 4, B: 3 },
    handTricks: { A: 6, B: 5 },
    spectatorCount: 31,
    startedAt: Date.now() - 320000,
    players: [
      { seat: 0, userId: 'b9', username: 'بابک', level: 16, avatarId: 'kaveh', frameId: 'gold', isVip: true },
      { seat: 1, userId: 'b10', username: 'آتوسا', level: 11, avatarId: 'gordafarid', frameId: 'emerald', isVip: false },
      { seat: 2, userId: 'b11', username: 'سورنا', level: 10, avatarId: 'sohrab', frameId: 'rare', isVip: false },
      { seat: 3, userId: 'b12', username: 'رودابه', level: 6, avatarId: 'tahmineh', frameId: 'rare', isVip: false },
    ],
  },
];

const AVATAR_GLYPHS: Record<string, string> = {
  hakem: '👑',
  rostam: '🛡️',
  tahmineh: '🌙',
  sohrab: '⚔️',
  gordafarid: '🏹',
  siavash: '🔥',
  kaveh: '⚒️',
};

export function SpectatePage() {
  const navigate = useAppStore((s) => s.navigate);
  const spectateMatch = useGameStore((s) => s.spectateMatch);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<SpectateFilterId>('newest');
  const [matches, setMatches] = useState<LiveMatchSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [isServerLive, setIsServerLive] = useState(false);

  const fetchMatches = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      params.set('filter', activeFilter);

      const res = await fetch(`/api/spectate/matches?${params.toString()}`);
      if (!res.ok) throw new Error('offline');
      const data = (await res.json()) as { matches: LiveMatchSummary[] };
      setMatches(data.matches ?? []);
      setIsServerLive(true);
    } catch {
      let list = [...FALLBACK_LIVE_MATCHES];
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        list = list.filter((m) =>
          m.players.some((p) => p.username.toLowerCase().includes(q))
        );
      }
      if (activeFilter === 'tournaments') list = list.filter((m) => m.mode === 'tournament');
      else if (activeFilter === 'casual') list = list.filter((m) => m.mode !== 'tournament');
      else if (['normal', 'advanced', 'pro', 'legendary'].includes(activeFilter)) {
        list = list.filter((m) => m.tier === activeFilter);
      }
      setMatches(list);
      setIsServerLive(false);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, activeFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchMatches();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [fetchMatches]);

  return (
    <div className="px-3.5 pt-3 space-y-3.5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-1.5 text-sm font-black text-slate-100 hover:text-[#F6CF5D]"
        >
          <ArrowRight className="w-5 h-5" />
          <span>تماشای زنده</span>
        </button>

        <div className="flex items-center gap-2">
          <span
            className={`px-2 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 border ${
              isServerLive
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
            }`}
          >
            <Radio className="w-3 h-3 animate-pulse" />
            {isServerLive ? 'سرور زنده' : 'حالت آفلاین'}
          </span>

          <button
            type="button"
            onClick={fetchMatches}
            className="w-8 h-8 rounded-xl bg-[#131A2C] border border-white/10 flex items-center justify-center text-slate-300 active:scale-95 transition"
            aria-label="تازه‌سازی"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#F6CF5D]' : ''}`} />
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="جست‌وجوی نام بازیکن در میزهای زنده..."
          className="w-full bg-[#131A2C] border border-white/10 focus:border-[#F6CF5D]/60 rounded-2xl pr-10 pl-4 py-2.5 text-xs font-semibold text-white placeholder:text-slate-500 outline-none transition"
        />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {SPECTATE_FILTERS.map((f) => {
          const active = activeFilter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveFilter(f.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold border transition ${
                active
                  ? 'bg-gradient-to-l from-[#F6CF5D] to-[#D9A226] text-[#1A1304] border-transparent shadow-gold'
                  : 'bg-[#131A2C] border-white/10 text-slate-300 hover:border-white/25'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        {matches.length === 0 && !loading && (
          <div className="hm-card rounded-2xl p-6 text-center space-y-2">
            <Eye className="w-8 h-8 text-slate-500 mx-auto" />
            <div className="text-sm font-bold text-slate-300">
              میز زنده‌ای با این فیلتر پیدا نشد
            </div>
            <p className="text-xs text-slate-500">
              فیلتر دیگری انتخاب کنید یا روی دکمه تازه‌سازی بزنید.
            </p>
          </div>
        )}

        {matches.map((match) => (
          <div
            key={match.matchId}
            className="hm-card-elevated rounded-2xl p-3.5 space-y-3 border border-white/10"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {match.mode === 'tournament' ? (
                  <span className="px-2 py-0.5 rounded-lg bg-purple-500/20 border border-purple-400/35 text-purple-300 text-[10px] font-black inline-flex items-center gap-1">
                    <Trophy className="w-3 h-3" />
                    تورنمنت
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-black">
                    {match.tierLabelFa}
                  </span>
                )}

                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#F6CF5D]">
                  <Coins className="w-3.5 h-3.5" />
                  {formatNumberFa(match.entryFeeCoins)}
                </span>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400">
                <span>
                  دست {toPersianDigits(match.handNumber)}/{toPersianDigits(match.targetHands)}
                </span>
                <span className="inline-flex items-center gap-1 text-sky-400">
                  <Eye className="w-3.5 h-3.5" />
                  {toPersianDigits(match.spectatorCount)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-[#0A0E1A]/75 rounded-xl p-2.5 border border-white/5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-emerald-400 font-bold">
                  <span>تیم الف</span>
                  <span>امتیاز: {toPersianDigits(match.matchScore.A)}</span>
                </div>
                {[match.players[0], match.players[2]].map((p) => (
                  <div key={p.seat} className="flex items-center gap-1.5">
                    <span className="w-6 h-6 rounded-full bg-[#1A233A] border border-[#F6CF5D]/40 flex items-center justify-center text-xs shrink-0">
                      {AVATAR_GLYPHS[p.avatarId] ?? '♠'}
                    </span>
                    <span className="text-[11px] font-bold text-slate-200 truncate">
                      {p.username}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 border-r border-white/10 pr-2">
                <div className="flex items-center justify-between text-[10px] text-rose-400 font-bold">
                  <span>تیم ب</span>
                  <span>امتیاز: {toPersianDigits(match.matchScore.B)}</span>
                </div>
                {[match.players[1], match.players[3]].map((p) => (
                  <div key={p.seat} className="flex items-center gap-1.5">
                    <span className="w-6 h-6 rounded-full bg-[#1A233A] border border-white/20 flex items-center justify-center text-xs shrink-0">
                      {AVATAR_GLYPHS[p.avatarId] ?? '♠'}
                    </span>
                    <span className="text-[11px] font-bold text-slate-200 truncate">
                      {p.username}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => spectateMatch(match.matchId, match.tier)}
              className="w-full hm-btn-gold rounded-xl py-2.5 text-xs flex items-center justify-center gap-1.5"
            >
              <Eye className="w-4 h-4" />
              <span>تماشا</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
