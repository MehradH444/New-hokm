import { useState } from 'react';
import { ArrowRight, CheckCircle2, Play, Trophy, Zap } from 'lucide-react';
import { toPersianDigits } from '../../../utils/format';
import { useAppStore } from '../../../store/useAppStore';
import type { BracketMatch, DailyTournament } from '../types';

const ROUND_LABELS: Record<BracketMatch['round'], string> = {
  1: '۱/۳۲ (۶۴ نفر)',
  2: '۱/۱۶ (۳۲ نفر)',
  3: '۱/۸ (۱۶ نفر)',
  4: 'یک‌چهارم',
  5: 'نیمه‌نهایی',
  6: 'فینال 🏆',
};

interface TournamentBracketViewProps {
  tournament: DailyTournament;
  onBack: () => void;
  onPlayMyMatch: () => void;
  onSimulateRoundWin: () => void;
}

export function TournamentBracketView({
  tournament,
  onBack,
  onPlayMyMatch,
  onSimulateRoundWin,
}: TournamentBracketViewProps) {
  const { user } = useAppStore();
  const [selectedRound, setSelectedRound] = useState<BracketMatch['round']>(
    tournament.currentRound
  );

  const roundMatches = tournament.bracket.filter((m) => m.round === selectedRound);
  const myActiveMatch = tournament.bracket.find(
    (m) =>
      m.round === tournament.currentRound &&
      m.status !== 'finished' &&
      (m.playerA?.userId === user.userId || m.playerB?.userId === user.userId)
  );

  return (
    <div className="px-3.5 pt-3 space-y-3.5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-black text-slate-100 hover:text-[#F6CF5D]"
        >
          <ArrowRight className="w-5 h-5" />
          <span>جدول {tournament.cupName}</span>
        </button>

        <span className="px-2.5 py-1 rounded-full bg-purple-500/20 border border-purple-400/35 text-[11px] font-black text-purple-200">
          {tournament.status === 'finished'
            ? 'پایان‌یافته'
            : `دور فعلی: ${ROUND_LABELS[tournament.currentRound]}`}
        </span>
      </div>

      {/* کارت قهرمان در صورت پایان جام */}
      {tournament.status === 'finished' && tournament.championName && (
        <div className="hm-card-elevated rounded-2xl p-4 border border-[#F6CF5D]/50 text-center space-y-1.5">
          <Trophy className="w-8 h-8 text-[#F6CF5D] mx-auto" />
          <div className="text-xs text-slate-400 font-bold">قهرمان {tournament.cupName}</div>
          <div className="text-lg font-black text-[#F6CF5D]">{tournament.championName}</div>
          <div className="text-[11px] text-slate-300">
            🥈 {tournament.silverName} • 🥉 {tournament.bronzeName}
          </div>
        </div>
      )}

      {/* کارت مسابقه فعال کاربر در این دور */}
      {myActiveMatch && tournament.status === 'live' && (
        <div className="rounded-2xl p-3.5 bg-gradient-to-l from-[#0E4434] via-[#122142] to-[#131A2C] border border-[#F6CF5D]/60 space-y-2.5 shadow-gold">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#F6CF5D]">
              مسابقه تو در دور {ROUND_LABELS[tournament.currentRound]} آماده است!
            </span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          </div>

          <div className="flex items-center justify-between bg-[#0A0E1A]/80 rounded-xl px-3 py-2 text-xs font-extrabold">
            <span className="text-emerald-300">{myActiveMatch.playerA?.username ?? '—'}</span>
            <span className="text-[#F6CF5D]">VS</span>
            <span className="text-rose-300">{myActiveMatch.playerB?.username ?? '—'}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onPlayMyMatch}
              className="hm-btn-gold rounded-xl py-2.5 text-xs flex items-center justify-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>ورود به بازی</span>
            </button>
            <button
              type="button"
              onClick={onSimulateRoundWin}
              className="rounded-xl py-2.5 bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold flex items-center justify-center gap-1"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>تست صعود سریع</span>
            </button>
          </div>
        </div>
      )}

      {/* تب‌های ۶ مرحله براکت ۶۴ نفره */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {([1, 2, 3, 4, 5, 6] as BracketMatch['round'][]).map((r) => {
          const active = selectedRound === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => setSelectedRound(r)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                active
                  ? 'bg-[#F6CF5D] text-[#1A1304] border-transparent shadow-gold'
                  : 'bg-[#131A2C] border-white/10 text-slate-300'
              }`}
            >
              {ROUND_LABELS[r]}
            </button>
          );
        })}
      </div>

      {/* لیست مسابقات مرحله انتخابی */}
      <div className="space-y-2">
        {roundMatches.map((m) => {
          const hasUser =
            m.playerA?.userId === user.userId || m.playerB?.userId === user.userId;

          return (
            <div
              key={m.id}
              className={`hm-card rounded-2xl p-3 space-y-2 border ${
                hasUser ? 'border-[#F6CF5D]/60 bg-[#1A2542]' : 'border-white/10'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                <span>مسابقه #{toPersianDigits(m.matchIndex + 1)}</span>
                <span
                  className={
                    m.winReason === 'bye'
                      ? 'text-sky-400'
                      : m.winReason === 'forfeit'
                      ? 'text-amber-400'
                      : m.status === 'live'
                      ? 'text-emerald-400'
                      : 'text-slate-400'
                  }
                >
                  {m.winReason === 'bye'
                    ? 'استراحت (Bye)'
                    : m.winReason === 'forfeit'
                    ? 'صعود با غیبت حریف'
                    : m.status === 'live'
                    ? 'در حال برگزاری'
                    : m.status === 'finished'
                    ? 'پایان‌یافته'
                    : 'در انتظار'}
                </span>
              </div>

              <div className="space-y-1.5">
                <BracketRow
                  slot={m.playerA}
                  score={m.scoreA}
                  isWinner={m.winnerSide === 'A'}
                  isMe={m.playerA?.userId === user.userId}
                />
                <BracketRow
                  slot={m.playerB}
                  score={m.scoreB}
                  isWinner={m.winnerSide === 'B'}
                  isMe={m.playerB?.userId === user.userId}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function BracketRow({
  slot,
  score,
  isWinner,
  isMe,
}: {
  slot: BracketMatch['playerA'];
  score: number;
  isWinner: boolean;
  isMe: boolean;
}) {
  return (
    <div
      className={`px-2.5 py-1.5 rounded-xl flex items-center justify-between text-xs ${
        isWinner
          ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 font-black'
          : 'bg-[#0A0E1A]/75 border border-white/5 text-slate-300 font-semibold'
      }`}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        {isWinner && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
        <span className={`truncate ${isMe ? 'text-[#F6CF5D] font-black' : ''}`}>
          {slot ? slot.username : 'استراحت / نامشخص'}
        </span>
        {slot && (
          <span className="text-[10px] text-slate-500 shrink-0">
            (سطح {toPersianDigits(slot.level)})
          </span>
        )}
      </div>
      <span className="font-black text-xs shrink-0">{toPersianDigits(score)}</span>
    </div>
  );
}
