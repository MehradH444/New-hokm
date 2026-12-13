import { useEffect } from 'react';
import {
  ArrowRight,
  Coins,
  Globe,
  Hash,
  Mic,
  PlusCircle,
  Radio,
  RefreshCw,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { useAppStore } from '../../../store/useAppStore';
import { useGameStore } from '../../game/store/useGameStore';
import { usePrivateRoomStore } from '../store/usePrivateRoomStore';
import { formatNumberFa, toPersianDigits } from '../../../utils/format';
import { CreatePrivateRoomForm } from './CreatePrivateRoomForm';
import { PrivateRoomLobby } from './PrivateRoomLobby';

export function PrivateRoomPage() {
  const { user, navigate, toggleBooster } = useAppStore();
  const ensureRealtimeConnected = useGameStore((s) => s.ensureRealtimeConnected);
  const {
    subView,
    sharedRooms,
    loadingShared,
    isServerOnline,
    joinCodeInput,
    setSubView,
    setJoinCodeInput,
    bindListeners,
    fetchSharedRooms,
    joinByCode,
  } = usePrivateRoomStore();

  useEffect(() => {
    ensureRealtimeConnected();
    bindListeners();
  }, [ensureRealtimeConnected, bindListeners]);

  useEffect(() => {
    if (subView === 'shared_list') {
      fetchSharedRooms();
    }
  }, [subView, fetchSharedRooms]);

  if (subView === 'create') {
    return <CreatePrivateRoomForm />;
  }

  if (subView === 'lobby') {
    return <PrivateRoomLobby />;
  }

  // صفحه ورود با کد ۵ رقمی
  if (subView === 'join_code') {
    return (
      <div className="px-3.5 pt-3 space-y-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSubView('menu')}
            className="inline-flex items-center gap-1.5 text-sm font-black text-slate-100 hover:text-[#F6CF5D]"
          >
            <ArrowRight className="w-5 h-5" />
            <span>ورود با کد اتاق</span>
          </button>
        </div>

        <div className="hm-card-elevated rounded-3xl p-5 text-center space-y-4 border border-[#F6CF5D]/30">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F6CF5D]/15 border border-[#F6CF5D]/40 flex items-center justify-center">
            <Hash className="w-7 h-7 text-[#F6CF5D]" />
          </div>
          <div>
            <h2 className="text-base font-black text-white">کد ۵ رقمی را وارد کنید</h2>
            <p className="text-xs text-slate-400 mt-1">
              کد دعوتی که از دوست خود دریافت کرده‌اید را وارد کنید تا مستقیم وارد میز شوید.
            </p>
          </div>

          <input
            type="text"
            inputMode="numeric"
            dir="ltr"
            maxLength={5}
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value)}
            placeholder="12345"
            className="w-full bg-[#0A0E1A] border-2 border-[#F6CF5D] rounded-2xl py-4 px-4 text-center text-2xl font-black tracking-[0.55em] text-[#F6CF5D] placeholder:text-slate-600 outline-none shadow-gold"
          />

          <button
            type="button"
            onClick={() => joinByCode(joinCodeInput)}
            className="w-full hm-btn-gold rounded-2xl py-3.5 text-sm"
          >
            ورود به اتاق
          </button>
        </div>
      </div>
    );
  }

  // صفحه اتاق‌های اشتراکی
  if (subView === 'shared_list') {
    return (
      <div className="px-3.5 pt-3 space-y-3.5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSubView('menu')}
            className="inline-flex items-center gap-1.5 text-sm font-black text-slate-100 hover:text-[#F6CF5D]"
          >
            <ArrowRight className="w-5 h-5" />
            <span>اتاق‌های اشتراکی</span>
          </button>

          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 border ${
                isServerOnline
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
              }`}
            >
              <Radio className="w-3 h-3 animate-pulse" />
              {isServerOnline ? 'زنده' : 'آفلاین'}
            </span>

            <button
              type="button"
              onClick={fetchSharedRooms}
              className="px-2.5 py-1.5 rounded-xl bg-[#131A2C] border border-white/10 text-xs font-bold text-slate-200 inline-flex items-center gap-1 active:scale-95 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingShared ? 'animate-spin text-[#F6CF5D]' : ''}`} />
              <span>تازه‌سازی</span>
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {sharedRooms.length === 0 && !loadingShared && (
            <div className="hm-card rounded-2xl p-6 text-center space-y-3">
              <Globe className="w-8 h-8 text-slate-500 mx-auto" />
              <div className="text-sm font-bold text-slate-300">
                در حال حاضر اتاق اشتراکی فعالی وجود ندارد
              </div>
              <button
                type="button"
                onClick={() => setSubView('create')}
                className="hm-btn-gold px-5 py-2.5 rounded-xl text-xs"
              >
                اولین اتاق را بساز
              </button>
            </div>
          )}

          {sharedRooms.map((room) => {
            const isFull = room.playerCount >= 4;
            return (
              <div
                key={room.code}
                className="hm-card-elevated rounded-2xl p-3.5 flex items-center justify-between gap-3 border border-white/10"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-white truncate">
                      اتاق {room.hostUsername}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-slate-300 font-bold">
                      #{toPersianDigits(room.code)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-400">
                    <span className="inline-flex items-center gap-1 text-[#F6CF5D]">
                      <Coins className="w-3.5 h-3.5" />
                      {room.settings.entryFeeCoins === 0
                        ? 'رایگان'
                        : formatNumberFa(room.settings.entryFeeCoins)}
                    </span>
                    <span>•</span>
                    <span>{toPersianDigits(room.settings.targetHands)} دست</span>
                    <span>•</span>
                    <span
                      className={
                        isFull ? 'text-rose-400 font-black' : 'text-emerald-400 font-black'
                      }
                    >
                      ظرفیت: {toPersianDigits(room.playerCount)}/۴
                    </span>
                    {room.settings.allowVoice && (
                      <span className="inline-flex items-center gap-0.5 text-[#F6CF5D]">
                        <Mic className="w-3 h-3" /> صوتی
                      </span>
                    )}
                  </div>
                </div>

                {isFull ? (
                  <span className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-black text-slate-500 shrink-0">
                    پر
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => joinByCode(room.code)}
                    className="hm-btn-gold px-4 py-2 rounded-xl text-xs shrink-0"
                  >
                    ورود
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // منوی اصلی اتاق خصوصی
  return (
    <div className="px-3.5 pt-3 space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-1.5 text-sm font-black text-slate-100 hover:text-[#F6CF5D]"
        >
          <ArrowRight className="w-5 h-5" />
          <span>اتاق خصوصی</span>
        </button>

        <div className="px-2.5 py-1 rounded-full bg-[#131A2C] border border-white/10 flex items-center gap-1.5 text-xs font-extrabold text-[#F6CF5D]">
          <Coins className="w-3.5 h-3.5" />
          <span>{formatNumberFa(user.coins)}</span>
        </div>
      </div>

      {/* ۳ گزینه اصلی */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => setSubView('create')}
          className="w-full hm-card-elevated rounded-2xl p-4 border border-[#F6CF5D]/40 flex items-center justify-between gap-3 active:scale-[0.98] transition text-right"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F6CF5D] to-[#D9A226] text-[#1A1304] flex items-center justify-center shadow-gold shrink-0">
              <PlusCircle className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-black text-white">ساخت اتاق</div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                ساخت میز دلخواه با قوانین اختصاصی و کد ۵ رقمی
              </p>
            </div>
          </div>
          <span className="hm-btn-gold px-3.5 py-2 rounded-xl text-xs shrink-0">ساخت</span>
        </button>

        <button
          type="button"
          onClick={() => setSubView('join_code')}
          className="w-full hm-card rounded-2xl p-4 border border-white/10 hover:border-[#F6CF5D]/35 flex items-center justify-between gap-3 active:scale-[0.98] transition text-right"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/35 text-sky-400 flex items-center justify-center shrink-0">
              <Hash className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-black text-white">ورود با کد</div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                پیوستن به اتاق دوستان با کد دعوت ۵ رقمی
              </p>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSubView('shared_list')}
          className="w-full hm-card rounded-2xl p-4 border border-white/10 hover:border-[#F6CF5D]/35 flex items-center justify-between gap-3 active:scale-[0.98] transition text-right"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-black text-white">اتاق‌های اشتراکی</div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                فهرست زنده اتاق‌های باز برای پیوستن فوری
              </p>
            </div>
          </div>
        </button>
      </div>

      {/* تقویت‌کننده‌ها (XP دوبل و جایزه دوبل) */}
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
              <span className="text-xs font-black">جایزه دوبل</span>
              <Coins className="w-4 h-4 text-[#F6CF5D]" />
            </div>
            <div className="mt-1 text-[10px] font-bold text-slate-400">
              {user.doubleCoinsActive ? 'فعال است ✓' : 'فعال‌سازی (۱۰ الماس)'}
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
