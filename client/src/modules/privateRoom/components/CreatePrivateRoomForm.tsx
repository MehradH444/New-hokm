import { useState } from 'react';
import {
  ArrowRight,
  Coins,
  Crown,
  Globe,
  Lock,
  MessageSquare,
  Mic,
  Shuffle,
} from 'lucide-react';
import type { HakemMethod, TargetHands } from '@hokm-master/shared';
import { useAppStore } from '../../../store/useAppStore';
import { usePrivateRoomStore } from '../store/usePrivateRoomStore';
import { formatNumberFa, toPersianDigits } from '../../../utils/format';

const HAND_OPTIONS: TargetHands[] = [3, 5, 7, 9, 11, 13];
const ENTRY_PRESETS = [0, 500, 2000, 5000, 15000, 50000];

const HAKEM_OPTIONS: Array<{ id: HakemMethod; label: string; desc: string }> = [
  { id: 'right_of_host', label: 'سمت راست', desc: 'نفر سمت راست میزبان' },
  { id: 'random', label: 'تصادفی', desc: 'انتخاب شانسی بین ۴ نفر' },
  { id: 'first_ace', label: 'اولین آس', desc: 'پخش تک‌تک تا اولین آس' },
  { id: 'highest_level', label: 'بالاترین سطح', desc: 'بازیکن با بیشترین سطح' },
];

export function CreatePrivateRoomForm() {
  const { user, showToast } = useAppStore();
  const { setSubView, createRoom } = usePrivateRoomStore();

  const [isShared, setIsShared] = useState(true);
  const [allowChat, setAllowChat] = useState(true);
  const [allowVoice, setAllowVoice] = useState(false);
  const [entryFeeCoins, setEntryFeeCoins] = useState(0);
  const [targetHands, setTargetHands] = useState<TargetHands>(5);
  const [hakemMethod, setHakemMethod] = useState<HakemMethod>('first_ace');

  const handleToggleVoice = () => {
    if (!user.isVip) {
      showToast('گفت‌وگوی صوتی حین بازی ویژه اعضای VIP است.', 'warning');
      return;
    }
    setAllowVoice((v) => !v);
  };

  const handleSubmit = () => {
    createRoom({
      isShared,
      allowChat,
      allowVoice: allowVoice && user.isVip,
      entryFeeCoins,
      targetHands,
      hakemMethod,
    });
  };

  return (
    <div className="px-3.5 pt-3 space-y-4">
      {/* هدر */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setSubView('menu')}
          className="inline-flex items-center gap-1.5 text-sm font-black text-slate-100 hover:text-[#F6CF5D]"
        >
          <ArrowRight className="w-5 h-5" />
          <span>ساخت اتاق خصوصی</span>
        </button>

        <div className="px-2.5 py-1 rounded-full bg-[#131A2C] border border-white/10 flex items-center gap-1.5 text-xs font-extrabold text-[#F6CF5D]">
          <Coins className="w-3.5 h-3.5" />
          <span>{formatNumberFa(user.coins)}</span>
        </div>
      </div>

      {/* تاگل‌های اصلی */}
      <div className="hm-card rounded-2xl p-3.5 space-y-3">
        <ToggleRow
          icon={<Globe className="w-4 h-4 text-sky-400" />}
          title="اشتراک‌گذاری اتاق"
          subtitle="نمایش در فهرست اتاق‌ها و چت عمومی"
          checked={isShared}
          onChange={() => setIsShared((v) => !v)}
        />

        <div className="h-px bg-white/[0.06]" />

        <ToggleRow
          icon={<MessageSquare className="w-4 h-4 text-emerald-400" />}
          title="گفت‌وگو حین بازی"
          subtitle="ارسال عبارت و استیکر روی میز"
          checked={allowChat}
          onChange={() => setAllowChat((v) => !v)}
        />

        <div className="h-px bg-white/[0.06]" />

        <ToggleRow
          icon={
            user.isVip ? (
              <Mic className="w-4 h-4 text-[#F6CF5D]" />
            ) : (
              <Lock className="w-4 h-4 text-amber-400" />
            )
          }
          title="گفت‌وگوی صوتی حین بازی"
          subtitle="چت صوتی زنده WebRTC روی میز"
          badge="ویژه VIP"
          checked={allowVoice && user.isVip}
          onChange={handleToggleVoice}
        />
      </div>

      {/* ورودی سکه */}
      <div className="hm-card rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-white flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-[#F6CF5D]" />
            ورودی سکه
          </span>
          <span className="text-xs font-extrabold text-[#F6CF5D]">
            {entryFeeCoins === 0 ? 'اتاق رایگان (۰)' : `${formatNumberFa(entryFeeCoins)} سکه`}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {ENTRY_PRESETS.map((amount) => {
            const active = entryFeeCoins === amount;
            return (
              <button
                key={amount}
                type="button"
                onClick={() => setEntryFeeCoins(amount)}
                className={`py-2 rounded-xl text-xs font-extrabold border transition ${
                  active
                    ? 'bg-[#F6CF5D] text-[#1A1304] border-transparent shadow-gold'
                    : 'bg-[#0A0E1A] border-white/10 text-slate-300'
                }`}
              >
                {amount === 0 ? 'رایگان' : formatNumberFa(amount)}
              </button>
            );
          })}
        </div>

        <input
          type="number"
          min={0}
          step={100}
          value={entryFeeCoins}
          onChange={(e) => setEntryFeeCoins(Math.max(0, Number(e.target.value) || 0))}
          placeholder="مبلغ دلخواه (۰ = رایگان)"
          className="w-full bg-[#0A0E1A] border border-white/10 focus:border-[#F6CF5D]/60 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
        />
      </div>

      {/* انتخاب تعداد دست‌های لازم برای پیروزی */}
      <div className="hm-card rounded-2xl p-3.5 space-y-2.5">
        <div className="text-xs font-black text-white flex items-center gap-1.5">
          <Shuffle className="w-4 h-4 text-sky-400" />
          <span>تعداد دست‌های لازم برای پیروزی</span>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {HAND_OPTIONS.map((h) => {
            const active = targetHands === h;
            return (
              <button
                key={h}
                type="button"
                onClick={() => setTargetHands(h)}
                className={`py-2.5 rounded-xl text-sm font-black border transition ${
                  active
                    ? 'bg-gradient-to-b from-[#F6CF5D] to-[#D9A226] text-[#1A1304] border-transparent shadow-gold'
                    : 'bg-[#0A0E1A] border-white/10 text-slate-300'
                }`}
              >
                {toPersianDigits(h)}
              </button>
            );
          })}
        </div>
      </div>

      {/* انتخاب روش حاکم */}
      <div className="hm-card rounded-2xl p-3.5 space-y-2.5">
        <div className="text-xs font-black text-white flex items-center gap-1.5">
          <Crown className="w-4 h-4 text-[#F6CF5D]" />
          <span>روش انتخاب حاکم اولیه</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {HAKEM_OPTIONS.map((opt) => {
            const active = hakemMethod === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setHakemMethod(opt.id)}
                className={`p-2.5 rounded-xl text-right border transition ${
                  active
                    ? 'bg-[#F6CF5D]/15 border-[#F6CF5D] text-white'
                    : 'bg-[#0A0E1A] border-white/10 text-slate-300'
                }`}
              >
                <div className="text-xs font-black">{opt.label}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* دکمه ساخت اتاق */}
      <button
        type="button"
        onClick={handleSubmit}
        className="w-full hm-btn-gold rounded-2xl py-3.5 text-sm"
      >
        ساخت اتاق و دریافت کد ۵ رقمی
      </button>
    </div>
  );
}

interface ToggleRowProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  badge?: string;
  checked: boolean;
  onChange: () => void;
}

function ToggleRow({ icon, title, subtitle, badge, checked, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-start gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-[#0A0E1A] border border-white/10 flex items-center justify-center shrink-0 mt-0.5">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-extrabold text-white">{title}</span>
            {badge && (
              <span className="px-1.5 py-0.5 rounded-md bg-[#F6CF5D]/20 text-[#F6CF5D] text-[9px] font-black">
                {badge}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
          checked ? 'bg-[#F6CF5D]' : 'bg-white/15'
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-full bg-[#0A0E1A] transition-transform ${
            checked ? '-translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
