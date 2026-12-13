import { motion } from 'framer-motion';
import {
  ArrowRight,
  Coins,
  Crown,
  Search,
  Sparkles,
  Users,
  Zap,
  Check,
  Shield,
} from 'lucide-react';
import { QUICK_MATCH_TIERS } from '@hokm-master/shared';
import { useGameStore } from '../store/useGameStore';
import { useAppStore } from '../../../store/useAppStore';
import { formatCountdownFa, formatNumberFa, toPersianDigits } from '../../../utils/format';

export function QuickMatchFlow() {
  const {
    stage,
    selectedTier,
    searchElapsedSec,
    foundPlayersCount,
    selectTier,
    startMatchmaking,
    cancelMatchmaking,
  } = useGameStore();

  const { user, navigate, toggleBooster } = useAppStore();

  // ۱. صفحه در حال اتصال به میز (لوگوی سپر و تاج طلایی + رینگ چرخان)
  if (stage === 'connecting') {
    return (
      <div className="min-h-[82vh] px-5 flex flex-col items-center justify-center text-center">
        <div className="relative w-32 h-32 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-4 border-[#F6CF5D]/15 border-t-[#F6CF5D] animate-spin" />
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-[#1B2540] to-[#0A0E1A] border-2 border-[#D9B44A] flex flex-col items-center justify-center shadow-gold">
            <Shield className="w-10 h-10 text-[#F6CF5D] fill-[#F6CF5D]/20" />
            <Crown className="w-5 h-5 text-[#F6CF5D] -mt-7" />
          </div>
        </div>

        <h2 className="mt-6 text-lg font-black text-white">در حال اتصال به میز...</h2>
        <p className="mt-1.5 text-xs text-slate-400">
          سطح {selectedTier.nameFa} • {toPersianDigits(selectedTier.targetHands)} دست • ورودی{' '}
          {formatNumberFa(selectedTier.entryFeeCoins)} سکه
        </p>
      </div>
    );
  }

  // ۲. صفحه در حال یافتن میز (۴ جایگاه بازیکن + تایمر + لغو جست‌وجو)
  if (stage === 'searching') {
    return (
      <div className="min-h-[82vh] px-4 pt-6 flex flex-col justify-between">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F6CF5D]/15 border border-[#F6CF5D]/35 text-xs font-extrabold text-[#F6CF5D]">
            <Search className="w-3.5 h-3.5 animate-pulse" />
            سطح {selectedTier.nameFa}
          </span>
          <h2 className="text-xl font-black text-white">در حال یافتن میز</h2>
          <div className="text-sm font-black text-[#F6CF5D] dir-ltr">
            {formatCountdownFa(searchElapsedSec)}
          </div>
        </div>

        {/* ۴ جایگاه بازیکن */}
        <div className="my-8 grid grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < foundPlayersCount;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0.4, scale: 0.94 }}
                animate={{ opacity: 1, scale: filled ? 1 : 0.96 }}
                className={`hm-card rounded-2xl p-4 flex flex-col items-center gap-2 border ${
                  filled ? 'border-emerald-500/45' : 'border-white/10'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-black ${
                    filled
                      ? 'bg-gradient-to-br from-[#F6CF5D] to-[#D9A226] text-[#1A1304]'
                      : 'bg-white/5 text-slate-500 animate-pulse'
                  }`}
                >
                  {filled ? (idx === 0 ? '👑' : '✓') : '?'}
                </div>
                <span className="text-xs font-bold text-slate-200">
                  {idx === 0
                    ? user.username
                    : filled
                    ? `بازیکن ${toPersianDigits(idx + 1)} آماده`
                    : 'در انتظار...'}
                </span>
              </motion.div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={cancelMatchmaking}
          className="w-full py-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-sm font-extrabold active:scale-95 transition"
        >
          لغو جست‌وجو
        </button>
      </div>
    );
  }

  // ۳. صفحه / مودال انتخاب سطح بازی سریع + تقویت‌کننده‌ها
  return (
    <div className="px-3.5 pt-3 space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-200 hover:text-[#F6CF5D]"
        >
          <ArrowRight className="w-5 h-5" />
          <span>بازی سریع</span>
        </button>

        <div className="px-2.5 py-1 rounded-full bg-[#131A2C] border border-white/10 flex items-center gap-1.5 text-xs font-extrabold text-[#F6CF5D]">
          <Coins className="w-3.5 h-3.5" />
          <span>{formatNumberFa(user.coins)}</span>
        </div>
      </div>

      {/* انتخاب یکی از ۴ سطح */}
      <div className="space-y-2.5">
        {QUICK_MATCH_TIERS.map((tier) => {
          const isSelected = selectedTier.id === tier.id;
          const canAfford = user.coins >= tier.entryFeeCoins;

          const accentMap: Record<typeof tier.id, string> = {
            normal: 'text-slate-300 border-slate-500/40',
            advanced: 'text-emerald-400 border-emerald-500/40',
            pro: 'text-sky-400 border-sky-500/40',
            legendary: 'text-[#F6CF5D] border-[#F6CF5D]/50',
          };

          return (
            <button
              key={tier.id}
              type="button"
              onClick={() => selectTier(tier.id)}
              className={`w-full text-right rounded-2xl p-3.5 transition-all relative overflow-hidden border ${
                isSelected
                  ? 'hm-card-elevated border-[#F6CF5D] shadow-gold'
                  : 'hm-card border-white/10 hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-black ${accentMap[tier.id].split(' ')[0]}`}>
                      {tier.nameFa}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-slate-300 font-bold">
                      {toPersianDigits(tier.targetHands)} دست
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 font-black">
                      {toPersianDigits(tier.xpMultiplier)}x XP
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1 text-[#F6CF5D] font-extrabold">
                      <Coins className="w-3.5 h-3.5" />
                      ورودی: {formatNumberFa(tier.entryFeeCoins)}
                    </span>
                    <span>•</span>
                    <span className="text-emerald-400 font-bold">
                      جایزه: {formatNumberFa(tier.winRewardCoins)}
                    </span>
                  </div>
                </div>

                <div
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-[#F6CF5D] border-[#F6CF5D] text-[#1A1304]'
                      : 'border-white/25'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
              </div>

              {!canAfford && (
                <div className="mt-2 text-[10px] font-bold text-rose-400">
                  موجودی سکه برای این سطح کافی نیست
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* تقویت‌کننده‌ها داخل مودال */}
      <div className="hm-card rounded-2xl p-3.5 space-y-2.5">
        <div className="text-xs font-extrabold text-slate-300 flex items-center gap-1.5">
          <Zap className="w-4 h-4 text-[#F6CF5D]" />
          <span>تقویت‌کننده‌ها</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => toggleBooster('xp')}
            className={`rounded-xl p-2.5 border text-right transition ${
              user.doubleXpActive
                ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                : 'bg-[#0A0E1A]/80 border-white/10 text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black">XP دوبل</span>
              <Sparkles className="w-4 h-4 text-sky-400" />
            </div>
            <div className="mt-1 text-[10px] font-bold text-slate-400">
              {user.doubleXpActive ? 'فعال است ✓' : 'فعال‌سازی (۵ الماس)'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => toggleBooster('coins')}
            className={`rounded-xl p-2.5 border text-right transition ${
              user.doubleCoinsActive
                ? 'bg-amber-500/20 border-[#F6CF5D] text-[#F6CF5D]'
                : 'bg-[#0A0E1A]/80 border-white/10 text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black">سکه دوبل</span>
              <Coins className="w-4 h-4 text-[#F6CF5D]" />
            </div>
            <div className="mt-1 text-[10px] font-bold text-slate-400">
              {user.doubleCoinsActive ? 'فعال است ✓' : 'فعال‌سازی (۱۰ الماس)'}
            </div>
          </button>
        </div>
      </div>

      {/* دکمه‌های پیدا کن و انصراف */}
      <div className="flex items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={startMatchmaking}
          className="flex-1 hm-btn-gold rounded-2xl py-3.5 text-sm flex items-center justify-center gap-2"
        >
          <Users className="w-4 h-4" />
          <span>پیدا کن</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('home')}
          className="px-5 py-3.5 rounded-2xl bg-[#131A2C] border border-white/10 text-slate-300 text-sm font-bold active:scale-95 transition"
        >
          انصراف
        </button>
      </div>
    </div>
  );
}
