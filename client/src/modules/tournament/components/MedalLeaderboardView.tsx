import { ArrowRight, Award, Crown } from 'lucide-react';
import { toPersianDigits } from '../../../utils/format';
import { useAppStore } from '../../../store/useAppStore';
import type { MedalLeaderboardEntry } from '../types';

interface MedalLeaderboardViewProps {
  entries: MedalLeaderboardEntry[];
  userEntry: MedalLeaderboardEntry | null;
  onBack: () => void;
}

export function MedalLeaderboardView({
  entries,
  userEntry,
  onBack,
}: MedalLeaderboardViewProps) {
  const { user } = useAppStore();

  return (
    <div className="px-3.5 pt-3 pb-20 space-y-3.5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-black text-slate-100 hover:text-[#F6CF5D]"
        >
          <ArrowRight className="w-5 h-5" />
          <span>جدول مدال‌آوران</span>
        </button>

        <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-[#F6CF5D]/35 text-[10px] font-black text-[#F6CF5D] inline-flex items-center gap-1">
          <Award className="w-3.5 h-3.5" />
          اولویت: طلا ← نقره ← برنز
        </span>
      </div>

      {/* سرستون جدول */}
      <div className="grid grid-cols-[44px_1fr_36px_36px_36px] items-center px-3 py-2 rounded-xl bg-[#131A2C] border border-white/10 text-[11px] font-black text-slate-400 text-center">
        <span>رتبه</span>
        <span className="text-right pr-1">بازیکن</span>
        <span>🥇</span>
        <span>🥈</span>
        <span>🥉</span>
      </div>

      {/* لیست مدال‌آوران */}
      <div className="space-y-2">
        {entries.map((entry) => {
          const isMe = entry.userId === user.userId;
          const rankColor =
            entry.rank === 1
              ? 'bg-[#F6CF5D] text-[#1A1304]'
              : entry.rank === 2
              ? 'bg-slate-300 text-slate-900'
              : entry.rank === 3
              ? 'bg-amber-700 text-amber-100'
              : 'bg-white/10 text-slate-300';

          return (
            <div
              key={entry.userId}
              className={`grid grid-cols-[44px_1fr_36px_36px_36px] items-center px-3 py-2.5 rounded-2xl border text-center ${
                isMe
                  ? 'hm-card-elevated border-[#F6CF5D]/60 shadow-gold'
                  : 'hm-card border-white/[0.07]'
              }`}
            >
              <div className="flex justify-center">
                <span
                  className={`w-7 h-7 rounded-xl text-xs font-black flex items-center justify-center ${rankColor}`}
                >
                  {toPersianDigits(entry.rank)}
                </span>
              </div>

              <div className="text-right pr-1 min-w-0">
                <div className="flex items-center gap-1">
                  <span className="text-xs font-extrabold text-white truncate">
                    {entry.username}
                  </span>
                  {entry.isVip && <Crown className="w-3 h-3 text-[#F6CF5D] shrink-0" />}
                </div>
                <span className="text-[10px] text-slate-400">
                  سطح {toPersianDigits(entry.level)}
                </span>
              </div>

              <span className="text-xs font-black text-[#F6CF5D]">
                {toPersianDigits(entry.gold)}
              </span>
              <span className="text-xs font-black text-slate-300">
                {toPersianDigits(entry.silver)}
              </span>
              <span className="text-xs font-black text-amber-500">
                {toPersianDigits(entry.bronze)}
              </span>
            </div>
          );
        })}
      </div>

      {/* نوار پین‌شده پایین برای رتبه خود کاربر */}
      {userEntry && (
        <div className="fixed bottom-[74px] left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[406px] z-30">
          <div className="grid grid-cols-[44px_1fr_36px_36px_36px] items-center px-3 py-2.5 rounded-2xl bg-[#16213E]/95 backdrop-blur-md border-2 border-[#F6CF5D] shadow-2xl text-center">
            <span className="w-7 h-7 mx-auto rounded-xl bg-[#F6CF5D] text-[#1A1304] text-xs font-black flex items-center justify-center">
              {toPersianDigits(userEntry.rank)}
            </span>
            <div className="text-right pr-1 min-w-0">
              <div className="text-xs font-black text-[#F6CF5D] truncate">
                {userEntry.username} (شما)
              </div>
              <span className="text-[10px] text-slate-300">رتبه فعلی شما در مدال‌آوران</span>
            </div>
            <span className="text-xs font-black text-[#F6CF5D]">{toPersianDigits(userEntry.gold)}</span>
            <span className="text-xs font-black text-slate-200">{toPersianDigits(userEntry.silver)}</span>
            <span className="text-xs font-black text-amber-400">{toPersianDigits(userEntry.bronze)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
