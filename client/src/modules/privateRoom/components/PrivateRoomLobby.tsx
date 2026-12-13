import {
  Check,
  Coins,
  Copy,
  Crown,
  LogOut,
  MessageSquare,
  Mic,
  Play,
  Send,
  Share2,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import type { HakemMethod, SeatIndex } from '@hokm-master/shared';
import { useAppStore } from '../../../store/useAppStore';
import { usePrivateRoomStore } from '../store/usePrivateRoomStore';
import { formatNumberFa, toPersianDigits } from '../../../utils/format';

const HAKEM_LABELS: Record<HakemMethod, string> = {
  right_of_host: 'سمت راست',
  random: 'تصادفی',
  first_ace: 'اولین آس',
  highest_level: 'بالاترین سطح',
};

const AVATAR_GLYPHS: Record<string, string> = {
  hakem: '👑',
  rostam: '🛡️',
  tahmineh: '🌙',
  sohrab: '⚔️',
  gordafarid: '🏹',
  siavash: '🔥',
  kaveh: '⚒️',
};

export function PrivateRoomLobby() {
  const { user, showToast } = useAppStore();
  const {
    activeRoom,
    swapSeat,
    shareInviteToPublicChat,
    startRoomMatch,
    leaveRoom,
  } = usePrivateRoomStore();

  const [copied, setCopied] = useState(false);

  if (!activeRoom) return null;

  const isHost =
    activeRoom.hostUserId === user.userId ||
    activeRoom.seats.every((s) => !s || s.isBot || s.userId === user.userId);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard?.writeText(activeRoom.code);
      setCopied(true);
      showToast(`کد اتاق (${toPersianDigits(activeRoom.code)}) کپی شد!`, 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast(`کد دعوت اتاق: ${toPersianDigits(activeRoom.code)}`, 'info');
    }
  };

  const handleShareNative = async () => {
    const shareText = `بیا در حکم مستر با هم بازی کنیم! کد ورود به اتاق خصوصی: ${activeRoom.code}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: 'دعوت به اتاق حکم مستر', text: shareText });
        return;
      } catch {
        // کاربر اشتراک‌گذاری را بست
      }
    }
    await handleCopyCode();
  };

  return (
    <div className="px-3.5 pt-3 space-y-4">
      {/* هدر لابی */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-black text-white flex items-center gap-1.5">
            <Users className="w-5 h-5 text-[#F6CF5D]" />
            <span>لابی اتاق خصوصی</span>
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            میزبان: <span className="text-slate-200 font-bold">{activeRoom.hostUsername}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={leaveRoom}
          className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-extrabold flex items-center gap-1 active:scale-95 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>خروج</span>
        </button>
      </div>

      {/* کارت کد دعوت ۵ رقمی */}
      <div className="hm-card-elevated rounded-3xl p-4 border border-[#F6CF5D]/40 text-center space-y-3">
        <span className="text-[11px] font-bold text-slate-400">کد دعوت ۵ رقمی اتاق</span>
        <div
          dir="ltr"
          className="text-3xl font-black tracking-[0.35em] text-[#F6CF5D] bg-[#0A0E1A] border border-[#F6CF5D]/30 rounded-2xl py-3 select-all"
        >
          {toPersianDigits(activeRoom.code)}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleCopyCode}
            className="py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-100 flex items-center justify-center gap-1 active:scale-95 transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#F6CF5D]" />}
            <span>{copied ? 'کپی شد' : 'کپی کد'}</span>
          </button>

          <button
            type="button"
            onClick={handleShareNative}
            className="py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-100 flex items-center justify-center gap-1 active:scale-95 transition"
          >
            <Share2 className="w-3.5 h-3.5 text-sky-400" />
            <span>اشتراک</span>
          </button>

          <button
            type="button"
            onClick={shareInviteToPublicChat}
            className="py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-extrabold text-emerald-300 flex items-center justify-center gap-1 active:scale-95 transition"
          >
            <Send className="w-3.5 h-3.5" />
            <span>چت عمومی</span>
          </button>
        </div>
      </div>

      {/* خلاصه تنظیمات اتاق */}
      <div className="hm-card rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-300">
        <span className="inline-flex items-center gap-1 text-[#F6CF5D]">
          <Coins className="w-3.5 h-3.5" />
          {activeRoom.settings.entryFeeCoins === 0
            ? 'رایگان'
            : `${formatNumberFa(activeRoom.settings.entryFeeCoins)} سکه`}
        </span>
        <span>{toPersianDigits(activeRoom.settings.targetHands)} دست</span>
        <span className="inline-flex items-center gap-1">
          <Crown className="w-3.5 h-3.5 text-[#F6CF5D]" />
          {HAKEM_LABELS[activeRoom.settings.hakemMethod]}
        </span>
        <div className="flex items-center gap-1.5">
          {activeRoom.settings.allowChat && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 inline-flex items-center gap-0.5 text-[10px]">
              <MessageSquare className="w-3 h-3" /> چت
            </span>
          )}
          {activeRoom.settings.allowVoice && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-[#F6CF5D] inline-flex items-center gap-0.5 text-[10px]">
              <Mic className="w-3 h-3" /> صوتی VIP
            </span>
          )}
        </div>
      </div>

      {/* ۴ جایگاه میز (امکان لمس صندلی خالی برای تغییر تیم/یار) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-slate-400">
          <span>تیم الف (صندلی ۱ و ۳) در برابر تیم ب (صندلی ۲ و ۴)</span>
          <span className="text-[#F6CF5D]">
            {toPersianDigits(activeRoom.playerCount)}/۴ نفر
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {([0, 2, 1, 3] as SeatIndex[]).map((seat) => {
            const occupant = activeRoom.seats[seat];
            const isTeamA = seat === 0 || seat === 2;

            return (
              <button
                key={seat}
                type="button"
                disabled={Boolean(occupant)}
                onClick={() => !occupant && swapSeat(seat)}
                className={`rounded-2xl p-3 border text-right transition flex items-center gap-2.5 ${
                  occupant
                    ? isTeamA
                      ? 'hm-card border-emerald-500/35'
                      : 'hm-card border-rose-500/35'
                    : 'bg-[#0A0E1A]/60 border-dashed border-white/20 hover:border-[#F6CF5D]/60 active:scale-95'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-lg shrink-0 ${
                    occupant
                      ? 'bg-gradient-to-br from-[#F6CF5D]/30 to-[#1A233A] border border-[#F6CF5D]/60'
                      : 'bg-white/5 text-slate-500 text-sm font-black'
                  }`}
                >
                  {occupant ? AVATAR_GLYPHS[occupant.avatarId] ?? '♠' : '+'}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span
                      className={`text-[10px] font-black px-1.5 py-[1px] rounded ${
                        isTeamA
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {isTeamA ? 'تیم الف' : 'تیم ب'}
                    </span>
                    {occupant?.isHost && <Crown className="w-3 h-3 text-[#F6CF5D]" />}
                  </div>

                  <div className="text-xs font-extrabold text-white truncate mt-1">
                    {occupant ? occupant.username : 'نشستن در این صندلی'}
                  </div>

                  <div className="text-[10px] text-slate-400">
                    {occupant
                      ? `سطح ${toPersianDigits(occupant.level)}${occupant.isVip ? ' • VIP' : ''}`
                      : 'خالی (تکمیل خودکار با ربات)'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* دکمه شروع بازی */}
      {isHost ? (
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={startRoomMatch}
            className="w-full hm-btn-gold rounded-2xl py-3.5 text-sm flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>
              {activeRoom.playerCount < 4
                ? 'شروع بازی (تکمیل جای خالی با ربات)'
                : 'شروع مسابقه ۴ نفره'}
            </span>
          </button>
        </div>
      ) : (
        <div className="hm-card rounded-2xl p-3 text-center text-xs font-bold text-slate-300">
          در انتظار شروع بازی توسط میزبان ({activeRoom.hostUsername})...
        </div>
      )}
    </div>
  );
}
