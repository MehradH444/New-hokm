import { Crown, Diamond, Coins, Store, Mail, Users, ShieldCheck } from 'lucide-react';
import { useAppStore } from '../../../store/useAppStore';
import { formatNumberFa, toPersianDigits } from '../../../utils/format';

export function AppHeader() {
  const { user, navigate } = useAppStore();

  return (
    <header className="sticky top-0 z-30 bg-[#0A0E1A]/95 backdrop-blur-md border-b border-white/[0.08] px-3 pt-2.5 pb-2.5">
      {/* ردیف اول: پروفایل کاربر و موجودی کیف پول */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate('profile')}
          className="flex items-center gap-2.5 min-w-0 text-right group"
        >
          <div className="relative shrink-0">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#F6CF5D] via-[#D9A226] to-[#8C6212] p-[2px] shadow-gold">
              <div className="w-full h-full rounded-full bg-[#131A2C] flex items-center justify-center relative overflow-hidden">
                <Crown className="w-5 h-5 text-[#F6CF5D]" />
              </div>
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#22C55E] border-2 border-[#0A0E1A]" />
            <span className="absolute -top-1 -left-1 px-1.5 py-[1px] rounded-full bg-[#1A233A] border border-[#F6CF5D]/50 text-[10px] font-bold text-[#F6CF5D]">
              {toPersianDigits(user.level)}
            </span>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold text-slate-100 truncate max-w-[115px] group-hover:text-[#F6CF5D] transition-colors">
                {user.username}
              </span>
              {user.isPhoneVerified && (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              )}
              <span
                className={`px-1.5 py-[1px] rounded-md text-[10px] font-black tracking-wide shrink-0 ${
                  user.isVip
                    ? 'bg-gradient-to-r from-[#F6CF5D] to-[#D9A226] text-[#1A1304]'
                    : 'bg-white/10 text-slate-400 border border-white/10'
                }`}
              >
                VIP
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-400">
              <span className="text-[#F6CF5D]/90 font-semibold">
                سطح {toPersianDigits(user.level)}
              </span>
              <span>•</span>
              <span className="truncate">{user.title}</span>
            </div>
          </div>
        </button>

        {/* کپسول موجودی سکه و الماس */}
        <button
          type="button"
          onClick={() => navigate('wallet')}
          className="hm-glass-pill rounded-full px-2.5 py-1.5 flex items-center gap-2.5 hover:border-[#F6CF5D]/40 transition-colors shrink-0"
          aria-label="کیف پول"
        >
          <div className="flex items-center gap-1">
            <Coins className="w-4 h-4 text-[#F6CF5D]" />
            <span className="text-xs font-extrabold text-slate-100">
              {formatNumberFa(user.coins)}
            </span>
          </div>
          <div className="w-px h-3.5 bg-white/15" />
          <div className="flex items-center gap-1">
            <Diamond className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-xs font-extrabold text-sky-200">
              {formatNumberFa(user.diamonds)}
            </span>
          </div>
        </button>
      </div>

      {/* ردیف دوم: نشان حکم مستر + میانبرهای بازار، پیام‌ها و دوستان */}
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#F6CF5D]/25 to-[#D9A226]/10 border border-[#F6CF5D]/35 flex items-center justify-center">
            <span className="text-xs text-[#F6CF5D]">♠</span>
          </div>
          <span className="text-xs font-black tracking-tight bg-gradient-to-l from-[#F6CF5D] to-[#FFE79E] bg-clip-text text-transparent">
            حکم مستر
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigate('market')}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-[#F6CF5D]/15 to-[#D9A226]/10 border border-[#F6CF5D]/30 text-[#F6CF5D] text-xs font-bold active:scale-95 transition"
          >
            <Store className="w-3.5 h-3.5" />
            <span>بازار</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('messages')}
            className="relative flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#131A2C] border border-white/10 text-slate-200 text-xs font-semibold active:scale-95 transition"
          >
            <Mail className="w-3.5 h-3.5 text-sky-400" />
            <span>پیام‌ها</span>
            {user.unreadMessages > 0 && (
              <span className="absolute -top-1.5 -left-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                {toPersianDigits(user.unreadMessages)}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('friends')}
            className="relative flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#131A2C] border border-white/10 text-slate-200 text-xs font-semibold active:scale-95 transition"
          >
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <span>دوستان</span>
            {user.pendingFriendRequests > 0 && (
              <span className="absolute -top-1.5 -left-1 min-w-[17px] h-[17px] px-1 rounded-full bg-emerald-500 text-[#04180F] text-[10px] font-black flex items-center justify-center">
                {toPersianDigits(user.pendingFriendRequests)}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
