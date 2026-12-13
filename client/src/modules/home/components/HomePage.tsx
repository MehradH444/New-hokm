import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldAlert,
  Gift,
  Coins,
  Play,
  Users,
  Trophy,
  Eye,
  ChevronLeft,
  Clock,
  Ticket,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useAppStore } from '../../../store/useAppStore';
import {
  FEATURED_BANNERS,
  getNextTournamentPreview,
} from '../config/homeData';
import { formatCountdownFa, formatNumberFa, toPersianDigits } from '../../../utils/format';
import { PhoneSecurityModal } from './PhoneSecurityModal';

export function HomePage() {
  const {
    user,
    missions,
    navigate,
    openPhoneModal,
    claimDailyQuickReward,
    claimMission,
  } = useAppStore();

  const [bannerIndex, setBannerIndex] = useState(0);
  const initialTournament = useMemo(() => getNextTournamentPreview(), []);
  const [remainingSec, setRemainingSec] = useState(
    initialTournament.secondsUntilRegistrationClose
  );

  // تایمر معکوس زنده برای تورنمنت نزدیک
  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // چرخش خودکار اسلایدر رویدادها
  useEffect(() => {
    const slider = window.setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % FEATURED_BANNERS.length);
    }, 5200);
    return () => window.clearInterval(slider);
  }, []);

  const topMissions = missions.slice(0, 3);
  const activeBanner = FEATURED_BANNERS[bannerIndex];

  return (
    <div className="px-3.5 pt-3 space-y-4">
      {/* ۱. بنر امنیت حساب (در صورت تایید نشدن شماره موبایل) */}
      {!user.isPhoneVerified && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.985 }}
          onClick={openPhoneModal}
          className="w-full text-right rounded-2xl p-3 bg-gradient-to-l from-amber-500/20 via-[#1A233A] to-[#131A2C] border border-[#F6CF5D]/35 flex items-center gap-3 shadow-card"
        >
          <div className="w-10 h-10 rounded-xl bg-[#F6CF5D]/15 border border-[#F6CF5D]/35 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5 text-[#F6CF5D]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-black text-[#F6CF5D]">حساب خود را ایمن کنید</div>
            <p className="text-[11px] text-slate-300 mt-0.5 leading-4">
              با اضافه کردن شماره موبایل پیشرفت بازی شما هرگز از بین نمی‌رود
            </p>
          </div>
          <ChevronLeft className="w-4 h-4 text-[#F6CF5D] shrink-0" />
        </motion.button>
      )}

      {/* ۲. ردیف پاداش‌های سریع (جوایز روزانه + پاداش) */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="hm-card rounded-2xl p-3 flex flex-col justify-between gap-2.5 relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-extrabold text-white block">جوایز روزانه</span>
              <span className="text-[11px] text-[#F6CF5D] font-bold flex items-center gap-1 mt-0.5">
                <Coins className="w-3.5 h-3.5" />
                {formatNumberFa(500)} سکه
              </span>
            </div>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#F6CF5D]/20 to-amber-600/10 border border-[#F6CF5D]/30 flex items-center justify-center">
              <Gift className="w-5 h-5 text-[#F6CF5D]" />
            </div>
          </div>

          <button
            type="button"
            onClick={claimDailyQuickReward}
            className={`w-full rounded-xl py-1.5 text-xs font-extrabold transition active:scale-95 ${
              user.dailyRewardClaimedToday
                ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-300'
                : 'hm-btn-gold'
            }`}
          >
            {user.dailyRewardClaimedToday ? 'مشاهده تقویم ۷ روزه' : 'دریافت جایزه'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate('free_coins')}
          className="hm-card rounded-2xl p-3 flex flex-col justify-between gap-2.5 text-right active:scale-[0.98] transition relative overflow-hidden"
        >
          <div className="flex items-start justify-between w-full">
            <div>
              <span className="text-xs font-extrabold text-white block">پاداش</span>
              <span className="text-[11px] text-emerald-400 font-bold mt-0.5 block">
                گردونه و سکه رایگان
              </span>
            </div>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-emerald-400" />
            </div>
          </div>

          <div className="w-full rounded-xl py-1.5 px-2.5 bg-white/5 border border-white/10 text-xs font-bold text-slate-200 flex items-center justify-between">
            <span>دریافت سکه</span>
            <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </button>
      </div>

      {/* ۳. کارت بزرگ بازی فوری (بازی سریع) */}
      <div className="relative rounded-3xl p-4 overflow-hidden border border-[#D9B44A]/45 bg-gradient-to-br from-[#0E4434] via-[#122142] to-[#131A2C] shadow-[0_14px_30px_-10px_rgba(14,68,52,0.75)]">
        {/* واترمارک چهار خال پس‌زمینه */}
        <div className="pointer-events-none select-none absolute -left-4 -top-4 text-7xl text-[#F6CF5D]/[0.07] font-serif">
          ♠♥
        </div>
        <div className="pointer-events-none select-none absolute left-10 bottom-1 text-5xl text-[#F6CF5D]/[0.06] font-serif">
          ♣♦
        </div>

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-[10px] font-bold text-emerald-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              آنلاین • ۴ نفره
            </span>
            <h2 className="text-lg font-black text-white mt-1.5">بازی سریع</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              همین الان به یک میز بپیوند
            </p>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => navigate('quick_match')}
            className="hm-btn-gold rounded-2xl px-6 py-3 text-sm flex items-center gap-1.5 shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>شروع</span>
          </motion.button>
        </div>
      </div>

      {/* ۴. سایر حالت‌های بازی (۳ کارت) */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => navigate('private_room')}
          className="hm-card rounded-2xl p-3 flex flex-col items-center text-center gap-2 hover:border-[#F6CF5D]/35 active:scale-95 transition"
        >
          <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center">
            <Users className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-white">اتاق خصوصی</div>
            <div className="text-[10px] text-slate-400 mt-0.5 leading-4">
              اتاق خصوصی با دوستانت
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('tournaments')}
          className="hm-card rounded-2xl p-3 flex flex-col items-center text-center gap-2 hover:border-[#F6CF5D]/35 active:scale-95 transition"
        >
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
            <Trophy className="w-5 h-5 text-[#F6CF5D]" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-white">تورنمنت‌ها</div>
            <div className="text-[10px] text-slate-400 mt-0.5 leading-4">
              مسابقات فعال و آینده
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('spectate')}
          className="hm-card rounded-2xl p-3 flex flex-col items-center text-center gap-2 hover:border-[#F6CF5D]/35 active:scale-95 transition"
        >
          <div className="w-10 h-10 rounded-2xl bg-purple-500/15 border border-purple-400/30 flex items-center justify-center">
            <Eye className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-white">تماشا</div>
            <div className="text-[10px] text-slate-400 mt-0.5 leading-4">
              میزهای زنده
            </div>
          </div>
        </button>
      </div>

      {/* ۵. بخش ماموریت‌ها */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-white">ماموریت‌ها</h3>
          <button
            type="button"
            onClick={() => navigate('missions')}
            className="text-xs font-bold text-[#F6CF5D] flex items-center gap-0.5"
          >
            <span>همه</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="hm-card rounded-2xl p-3.5 space-y-3">
          {topMissions.map((mission) => {
            const pct = Math.min(100, Math.round((mission.current / mission.target) * 100));
            const isReady = mission.current >= mission.target && !mission.claimed;

            return (
              <div key={mission.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-100">{mission.title}</span>
                    <span className="text-[11px] text-slate-400">
                      ({toPersianDigits(mission.current)}/{toPersianDigits(mission.target)})
                    </span>
                  </div>

                  {isReady ? (
                    <button
                      type="button"
                      onClick={() => claimMission(mission.id)}
                      className="px-2.5 py-0.5 rounded-lg hm-btn-gold text-[11px]"
                    >
                      دریافت
                    </button>
                  ) : mission.claimed ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      انجام شد
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-[#F6CF5D]">
                      +{formatNumberFa(mission.rewardCoins)} سکه
                    </span>
                  )}
                </div>

                <div className="h-1.5 rounded-full bg-[#0A0E1A] overflow-hidden">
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
            );
          })}
        </div>
      </section>

      {/* ۶. بخش ویژه‌ها: تورنمنت نزدیک + کاروسل بنرهای رویدادها */}
      <section className="space-y-2.5 pb-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-white">ویژه‌ها</h3>
          <button
            type="button"
            onClick={() => navigate('tournaments')}
            className="text-xs font-bold text-[#F6CF5D] flex items-center gap-0.5"
          >
            <span>همه</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* کارت تورنمنت نزدیک */}
        <button
          type="button"
          onClick={() => navigate('tournaments')}
          className="w-full text-right hm-card-elevated rounded-2xl p-3.5 border border-[#F6CF5D]/25 flex items-center justify-between gap-3 active:scale-[0.985] transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F6CF5D]/25 to-[#D9A226]/10 border border-[#F6CF5D]/35 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5 text-[#F6CF5D]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black text-white truncate">
                  {initialTournament.cupName}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/10 text-slate-300 font-bold">
                  ساعت {toPersianDigits(initialTournament.startHour)}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2.5 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1 text-[#F6CF5D] font-semibold">
                  <Ticket className="w-3.5 h-3.5" />
                  {toPersianDigits(initialTournament.entryTickets)} بلیت
                </span>
                <span>•</span>
                <span>
                  {toPersianDigits(initialTournament.registeredCount)}/
                  {toPersianDigits(initialTournament.capacity)} نفر
                </span>
              </div>
            </div>
          </div>

          <div className="text-left shrink-0">
            <div className="text-[10px] text-slate-400">پایان ثبت‌نام</div>
            <div className="mt-0.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0A0E1A] border border-[#F6CF5D]/30 text-xs font-black text-[#F6CF5D] dir-ltr">
              <Clock className="w-3 h-3" />
              <span>{formatCountdownFa(remainingSec)}</span>
            </div>
          </div>
        </button>

        {/* اسلایدر بنرهای رویدادها */}
        <div className="space-y-2">
          <div
            onClick={() => navigate(activeBanner.actionRoute)}
            style={{
              background: `linear-gradient(135deg, ${activeBanner.gradientFrom} 0%, ${activeBanner.gradientTo} 100%)`,
            }}
            className="rounded-2xl p-4 border border-white/15 cursor-pointer relative overflow-hidden min-h-[116px] flex flex-col justify-between transition-all"
          >
            <div>
              <span
                style={{
                  backgroundColor: `${activeBanner.accentColor}26`,
                  color: activeBanner.accentColor,
                  borderColor: `${activeBanner.accentColor}55`,
                }}
                className="inline-block px-2 py-0.5 rounded-full text-[10px] font-black border"
              >
                {activeBanner.badge}
              </span>
              <h4 className="text-sm font-black text-white mt-1.5">
                {activeBanner.title}
              </h4>
              <p className="text-[11px] text-slate-200/85 mt-1 leading-5">
                {activeBanner.subtitle}
              </p>
            </div>

            <div className="mt-2.5 flex items-center justify-end">
              <span className="text-[11px] font-extrabold text-[#F6CF5D] inline-flex items-center gap-0.5">
                {activeBanner.ctaLabel}
                <ChevronLeft className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          {/* نقاط ناوبری اسلایدر */}
          <div className="flex items-center justify-center gap-1.5">
            {FEATURED_BANNERS.map((banner, idx) => (
              <button
                key={banner.id}
                type="button"
                onClick={() => setBannerIndex(idx)}
                aria-label={banner.title}
                className={`h-1.5 rounded-full transition-all ${
                  idx === bannerIndex
                    ? 'w-6 bg-[#F6CF5D]'
                    : 'w-1.5 bg-white/20 hover:bg-white/40'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      <PhoneSecurityModal />
    </div>
  );
}
