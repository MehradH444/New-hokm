import { SUIT_META, type Card, type Suit } from '@hokm-master/shared';
import { toPersianDigits } from '../../../utils/format';

interface PlayingCardProps {
  card: Card;
  isHokm?: boolean;
  disabled?: boolean;
  highlighted?: boolean;
  compact?: boolean;
  onClick?: () => void;
}

function getCornerRankLabel(rank: Card['rank']): string {
  if (rank === 14) return 'A';
  if (rank === 13) return 'K';
  if (rank === 12) return 'Q';
  if (rank === 11) return 'J';
  return toPersianDigits(rank);
}

export function PlayingCard({
  card,
  isHokm = false,
  disabled = false,
  highlighted = false,
  compact = false,
  onClick,
}: PlayingCardProps) {
  const suitInfo = SUIT_META[card.suit];
  const isRed = suitInfo.color === 'red';
  const rankLabel = getCornerRankLabel(card.rank);
  const isCourt = card.rank >= 11;

  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      className={`relative select-none rounded-xl bg-gradient-to-b from-[#FFFFFF] via-[#F9FAFB] to-[#EEF2F6] text-left transition-all duration-150 ${
        compact ? 'w-[46px] h-[66px] p-1' : 'w-[58px] h-[86px] p-1.5'
      } ${
        highlighted
          ? 'ring-2 ring-[#F6CF5D] shadow-[0_0_20px_rgba(246,207,93,0.65)]'
          : isHokm
          ? 'border-2 border-[#D9A226] shadow-[0_6px_14px_rgba(0,0,0,0.45)]'
          : 'border border-slate-300 shadow-[0_6px_14px_rgba(0,0,0,0.45)]'
      } ${
        disabled
          ? 'opacity-45 saturate-50 cursor-not-allowed'
          : onClick
          ? 'cursor-pointer hover:-translate-y-2.5 active:scale-95'
          : ''
      }`}
    >
      {/* نشان کوچک طلایی برای کارت‌های حکم */}
      {isHokm && (
        <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-gradient-to-br from-[#F6CF5D] to-[#D9A226] text-[#1A1304] text-[9px] font-black flex items-center justify-center shadow">
          ★
        </span>
      )}

      {/* اندیس گوشه بالا چپ */}
      <div
        className={`flex flex-col items-center leading-none font-black ${
          isRed ? 'text-rose-600' : 'text-slate-900'
        } ${compact ? 'text-[10px]' : 'text-[12px]'}`}
      >
        <span>{rankLabel}</span>
        <span className={compact ? 'text-[10px]' : 'text-[11px]'}>{suitInfo.symbol}</span>
      </div>

      {/* نماد میانی کارت */}
      <div
        className={`absolute inset-0 flex flex-col items-center justify-center pointer-events-none ${
          isRed ? 'text-rose-600' : 'text-slate-900'
        }`}
      >
        {isCourt && !compact && (
          <span className="text-[9px] text-amber-600 font-black leading-none mb-0.5">
            {card.rank === 14 ? '👑' : '⚜'}
          </span>
        )}
        <span className={compact ? 'text-xl leading-none' : 'text-2xl leading-none'}>
          {suitInfo.symbol}
        </span>
      </div>

      {/* اندیس گوشه پایین راست (وارونه) */}
      {!compact && (
        <div
          className={`absolute bottom-1 right-1.5 flex flex-col items-center leading-none font-black rotate-180 text-[10px] ${
            isRed ? 'text-rose-600' : 'text-slate-900'
          }`}
        >
          <span>{rankLabel}</span>
        </div>
      )}
    </button>
  );
}

interface CardBackProps {
  styleId?: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

const BACK_THEMES: Record<string, { bg: string; border: string; emblem: string }> = {
  perspolis: {
    bg: 'from-[#1B2B52] via-[#122142] to-[#0B152C]',
    border: 'border-[#D9B44A]',
    emblem: '⚜',
  },
  termeh: {
    bg: 'from-[#5C1A2A] via-[#3F111E] to-[#240811]',
    border: 'border-[#F6CF5D]',
    emblem: '❖',
  },
  pomegranate: {
    bg: 'from-[#6B1228] via-[#4A0D1C] to-[#2B0610]',
    border: 'border-rose-300/70',
    emblem: '✦',
  },
  emerald: {
    bg: 'from-[#0E4434] via-[#0A3025] to-[#061E17]',
    border: 'border-emerald-300/60',
    emblem: '◈',
  },
  default: {
    bg: 'from-[#1E293B] via-[#131A2C] to-[#0A0E1A]',
    border: 'border-[#D9B44A]/70',
    emblem: '♠',
  },
};

export function CardBack({ styleId = 'perspolis', size = 'sm', className = '' }: CardBackProps) {
  const theme = BACK_THEMES[styleId] ?? BACK_THEMES.default;
  const dims =
    size === 'xs'
      ? 'w-[22px] h-[32px] rounded-[5px]'
      : size === 'sm'
      ? 'w-[28px] h-[40px] rounded-md'
      : 'w-[44px] h-[64px] rounded-lg';

  return (
    <div
      className={`${dims} bg-gradient-to-br ${theme.bg} border ${theme.border} shadow-md flex items-center justify-center relative overflow-hidden ${className}`}
    >
      <div className="w-[74%] h-[78%] rounded-[3px] border border-[#F6CF5D]/35 flex items-center justify-center">
        <span className="text-[#F6CF5D]/80 text-[10px] leading-none">{theme.emblem}</span>
      </div>
    </div>
  );
}

export function SuitIconBadge({ suit, size = 'md' }: { suit: Suit; size?: 'sm' | 'md' | 'lg' }) {
  const info = SUIT_META[suit];
  const isRed = info.color === 'red';
  const dim =
    size === 'sm'
      ? 'w-7 h-7 text-base'
      : size === 'lg'
      ? 'w-12 h-12 text-3xl'
      : 'w-9 h-9 text-xl';

  return (
    <div
      className={`${dim} rounded-xl bg-gradient-to-br from-[#F6CF5D]/25 to-[#D9A226]/10 border border-[#D9B44A]/70 flex items-center justify-center shadow-gold`}
    >
      <span className={isRed ? 'text-rose-500 drop-shadow' : 'text-slate-100 drop-shadow'}>
        {info.symbol}
      </span>
    </div>
  );
}
