import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Coins,
  HelpCircle,
  Lock,
  Ticket,
  Trophy,
  Users,
} from 'lucide-react';
import { useAppStore } from '../../../store/useAppStore';
import { useTournamentStore } from '../store/useTournamentStore';
import { formatCountdownFa, formatNumberFa, toPersianDigits } from '../../../utils/format';
import { TournamentGuideModal } from './TournamentGuideModal';
import { TournamentBracketView } from './TournamentBracketView';
import { MedalLeaderboardView } from './MedalLeaderboardView';

export function TournamentsPage() {
  const { user, navigate } = useAppStore();
  const {
    tournaments,
    champions,
    medalEntries,
    userMedalEntry,
    selectedTournamentId,
    fetchAll,
    selectTournament,
    registerForTournament,
    checkInTournament,
    playMyMatch,
    resolveRound,
  } = useTournamentStore();

  const [activeTab, setActiveTab] = useState<'cups' | 'champions'>('cups');
  const [showMedals, setShowMedals] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const selectedTournament = tournaments.find((t) => t.id === selectedTournamentId);
  if (selectedTournament) {
    return (
      <TournamentBracketView
        tournament={selectedTournament}
        onBack={() => selectTournament(null)}
        onPlayMyMatch={() => playMyMatch(selectedTournament.id)}
        onSimulateRoundWin={() => resolveRound(selectedTournament.id, true)}
      />
    );
  }

  if (showMedals) {
    return (
      <MedalLeaderboardView
        entries={medalEntries}
        userEntry={userMedalEntry}
        onBack={() => setShowMedals(false)}
      />
    );
  }

  return (
    <div className="px-3.5 pt-3 space-y-4">
      {/* هدر */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-1.5 text-sm font-black text-slate-100 hover:text-[#F6CF5D]"
        >
          <ArrowRight className="w-5 h-5" />
          <span>تورنمنت‌ها</span>
        </button>

        <div className="flex items-center gap-1.5">
          <div className="px-2.5 py-1.5 rounded-xl bg-[#131A2C] border border-[#F6CF5D]/35 flex items-center gap-1 text-xs font-extrabold text-[#F6CF5D]">
            <Ticket className="w-3.5 h-3.5" />
            <span>{toPersianDigits(user.tournamentTickets)}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowMedals(true)}
            className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-[#F6CF5D]/40 text-[#F6CF5D] text-xs font-extrabold inline-flex items-center gap-1 active:scale-95 transition"
          >
            <Award className="w-3.5 h-3.5" />
            <span>مدال‌ها</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="w-8 h-8 rounded-xl bg-[#131A2C] border border-white/10 text-sky-400 flex items-center justify-center active:scale-95 transition"
            aria-label="راهنمای ۷ مرحله‌ای تورنمنت"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* تب‌های اصلی: جام‌های روزانه / قهرمانان */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#131A2C] border border-white/10">
        <button
          type="button"
          onClick={() => setActiveTab('cups')}
          className={`py-2 rounded-xl text-xs font-black transition ${
            activeTab === 'cups'
              ? 'bg-gradient-to-l from-[#F6CF5D] to-[#D9A226] text-[#1A1304] shadow-gold'
              : 'text-slate-400'
          }`}
        >
          مسابقات روزانه (۱۴، ۱۸، ۲۳)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('champions')}
          className={`py-2 rounded-xl text-xs font-black transition ${
            activeTab === 'champions'
              ? 'bg-gradient-to-l from-[#F6CF5D] to-[#D9A226] text-[#1A1304] shadow-gold'
              : 'text-slate-400'
          }`}
        >
          قهرمانان
        </button>
      </div>

      {activeTab === 'cups' ? (
        <div className="space-y-3">
          {tournaments.map((t) => {
            const myReg = t.participants.find((p) => p.userId === user.userId);
            const isRegistered = Boolean(myReg);
            const isCheckedIn = Boolean(myReg?.checkedIn);
            const levelLocked = user.level < t.minLevel;
            const secLeft = Math.max(0, Math.floor((t.scheduledAt - nowMs) / 1000));

            const statusMeta =
              t.status === 'registering'
                ? { label: 'ثبت‌نام باز', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' }
                : t.status === 'checkin'
                ? { label: 'زمان ثبت حضور', cls: 'bg-amber-500/20 text-[#F6CF5D] border-[#F6CF5D]/45' }
                : t.status === 'live'
                ? { label: 'زنده (در حال برگزاری)', cls: 'bg-purple-500/20 text-purple-300 border-purple-400/40' }
                : { label: 'پایان‌یافته', cls: 'bg-white/10 text-slate-400 border-white/15' };

            return (
              <div
                key={t.id}
                className="hm-card-elevated rounded-3xl p-4 border border-white/10 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F6CF5D]/25 to-[#D9A226]/10 border border-[#F6CF5D]/40 flex items-center justify-center shrink-0">
                      <Trophy className="w-6 h-6 text-[#F6CF5D]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-black text-white">{t.cupName}</h3>
                        <span className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-black text-slate-200">
                          ساعت {toPersianDigits(t.startHour)}
                        </span>
                      </div>
                      <span
                        className={`mt-1 inline-block px-2 py-0.5 rounded-full text-[10px] font-black border ${statusMeta.cls}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                  </div>

                  {t.status !== 'finished' && (
                    <div className="text-left">
                      <div className="text-[10px] text-slate-400">
                        {t.status === 'live' ? 'دور فعلی' : 'تا شروع'}
                      </div>
                      <div className="mt-0.5 px-2 py-1 rounded-lg bg-[#0A0E1A] border border-white/10 text-xs font-black text-[#F6CF5D] inline-flex items-center gap-1 dir-ltr">
                        <Clock className="w-3 h-3" />
                        <span>
                          {t.status === 'live'
                            ? `دور ${toPersianDigits(t.currentRound)}`
                            : formatCountdownFa(secLeft)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* جزئیات جام */}
                <div className="grid grid-cols-3 gap-2 bg-[#0A0E1A]/75 rounded-2xl p-2.5 border border-white/5 text-center">
                  <div>
                    <div className="text-[10px] text-slate-400">ورودی</div>
                    <div className="text-xs font-black text-[#F6CF5D] mt-0.5 inline-flex items-center gap-1">
                      <Ticket className="w-3 h-3" />
                      {toPersianDigits(t.entryTickets)} بلیت
                    </div>
                  </div>
                  <div className="border-x border-white/10">
                    <div className="text-[10px] text-slate-400">ظرفیت</div>
                    <div className="text-xs font-black text-white mt-0.5 inline-flex items-center gap-1">
                      <Users className="w-3 h-3 text-sky-400" />
                      {toPersianDigits(t.participants.length)}/۶۴
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">مجموع جایزه</div>
                    <div className="text-xs font-black text-emerald-400 mt-0.5 inline-flex items-center gap-1">
                      <Coins className="w-3 h-3" />
                      {formatNumberFa(t.prizePoolCoins)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>تک‌حذفی ۶۴ نفره</span>
                  <span className={levelLocked ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                    {t.minLevel === 1
                      ? 'آزاد برای همه سطوح'
                      : `حداقل سطح ${toPersianDigits(t.minLevel)}`}
                  </span>
                </div>

                {/* دکمه اقدام بر اساس چرخه حیات تورنمنت */}
                {t.status === 'finished' ? (
                  <button
                    type="button"
                    onClick={() => selectTournament(t.id)}
                    className="w-full py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-extrabold text-slate-200"
                  >
                    مشاهده نتیجه نهایی ({t.championName})
                  </button>
                ) : isCheckedIn || t.status === 'live' ? (
                  <button
                    type="button"
                    onClick={() => selectTournament(t.id)}
                    className="w-full hm-btn-gold rounded-xl py-2.5 text-xs flex items-center justify-center gap-1.5"
                  >
                    <Trophy className="w-4 h-4" />
                    <span>مشاهده براکت ۶۴ نفره و ورود به بازی</span>
                  </button>
                ) : isRegistered ? (
                  <button
                    type="button"
                    onClick={() => checkInTournament(t.id)}
                    className="w-full hm-btn-gold rounded-xl py-2.5 text-xs flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>ثبت حضور (Check-in) و شروع قرعه‌کشی</span>
                  </button>
                ) : levelLocked ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-500 flex items-center justify-center gap-1.5 cursor-not-allowed"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>قفل (نیاز به سطح {toPersianDigits(t.minLevel)})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => registerForTournament(t.id)}
                    className="w-full hm-btn-gold rounded-xl py-2.5 text-xs flex items-center justify-center gap-1.5"
                  >
                    <Ticket className="w-4 h-4" />
                    <span>ثبت‌نام ({toPersianDigits(t.entryTickets)} بلیت)</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* تب قهرمانان */
        <div className="space-y-2.5">
          {champions.map((item) => (
            <div
              key={item.id}
              className="hm-card rounded-2xl p-3.5 space-y-2.5 border border-white/10"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#F6CF5D]" />
                  <span className="text-sm font-black text-white">{item.cupName}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300 font-bold">
                    ساعت {toPersianDigits(item.startHour)}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-slate-400">{item.jalaliDate}</span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1 text-[#F6CF5D] font-extrabold">
                  <Coins className="w-3.5 h-3.5" />
                  جایزه کل: {formatNumberFa(item.totalPrizeCoins)} سکه
                </span>
                <span>{toPersianDigits(item.playerCount)} بازیکن</span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <div className="rounded-xl bg-[#F6CF5D]/15 border border-[#F6CF5D]/35 p-2 text-center">
                  <div className="text-sm">🥇</div>
                  <div className="text-[11px] font-black text-[#F6CF5D] truncate mt-0.5">
                    {item.goldWinner}
                  </div>
                </div>
                <div className="rounded-xl bg-white/5 border border-white/10 p-2 text-center">
                  <div className="text-sm">🥈</div>
                  <div className="text-[11px] font-bold text-slate-200 truncate mt-0.5">
                    {item.silverWinner}
                  </div>
                </div>
                <div className="rounded-xl bg-amber-900/20 border border-amber-700/30 p-2 text-center">
                  <div className="text-sm">🥉</div>
                  <div className="text-[11px] font-bold text-amber-300 truncate mt-0.5">
                    {item.bronzeWinner}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <TournamentGuideModal isOpen={showGuide} onClose={() => setShowGuide(false)} />
    </div>
  );
}
