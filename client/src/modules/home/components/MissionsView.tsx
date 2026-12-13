import { ArrowRight, CheckCircle2, Coins, Sparkles, Target } from 'lucide-react';
import { useAppStore } from '../../../store/useAppStore';
import { formatNumberFa, toPersianDigits } from '../../../utils/format';

export function MissionsView() {
  const { missions, claimMission, navigate } = useAppStore();

  const completedCount = missions.filter((m) => m.claimed).length;

  return (
    <div className="px-3.5 pt-3 space-y-4">
      {/* هدر بازگشت */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="flex items-center gap-1.5 text-slate-200 hover:text-[#F6CF5D] text-sm font-bold"
        >
          <ArrowRight className="w-5 h-5" />
          <span>ماموریت‌ها</span>
        </button>
        <div className="px-2.5 py-1 rounded-full bg-[#131A2C] border border-white/10 text-xs font-bold text-[#F6CF5D]">
          {toPersianDigits(completedCount)} از {toPersianDigits(missions.length)} تکمیل شده
        </div>
      </div>

      {/* کارت راهنما */}
      <div className="hm-card-elevated rounded-2xl p-3.5 flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-[#F6CF5D]/15 border border-[#F6CF5D]/30 flex items-center justify-center shrink-0">
          <Target className="w-6 h-6 text-[#F6CF5D]" />
        </div>
        <div>
          <h2 className="text-sm font-black text-white">با انجام ماموریت سکه و XP بگیر</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            پیشرفت ماموریت‌ها در تمام بازی‌های سریع، خصوصی و تورنمنت محاسبه می‌شود.
          </p>
        </div>
      </div>

      {/* لیست کامل ماموریت‌ها */}
      <div className="space-y-2.5">
        {missions.map((mission) => {
          const pct = Math.min(100, Math.round((mission.current / mission.target) * 100));
          const isReady = mission.current >= mission.target && !mission.claimed;

          return (
            <div
              key={mission.id}
              className={`hm-card rounded-2xl p-3.5 transition ${
                isReady ? 'border-[#F6CF5D]/50 shadow-gold' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold text-white">{mission.title}</h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-slate-300 font-semibold">
                      {mission.category === 'daily' ? 'روزانه' : 'هفتگی'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{mission.description}</p>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#F6CF5D]">
                    <Coins className="w-3.5 h-3.5" />
                    {formatNumberFa(mission.rewardCoins)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-300">
                    <Sparkles className="w-3 h-3" />
                    {toPersianDigits(mission.rewardXp)} XP
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3">
                <div className="flex-1">
                  <div className="h-2 rounded-full bg-[#0A0E1A] overflow-hidden border border-white/5">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        mission.claimed
                          ? 'bg-emerald-500'
                          : 'bg-gradient-to-l from-[#F6CF5D] to-[#D9A226]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs font-bold text-slate-300 shrink-0">
                  {toPersianDigits(mission.current)}/{toPersianDigits(mission.target)}
                </span>
              </div>

              {isReady && (
                <button
                  type="button"
                  onClick={() => claimMission(mission.id)}
                  className="mt-3 w-full hm-btn-gold rounded-xl py-2 text-xs"
                >
                  دریافت جایزه
                </button>
              )}

              {mission.claimed && (
                <div className="mt-2.5 flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>جایزه دریافت شد</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
