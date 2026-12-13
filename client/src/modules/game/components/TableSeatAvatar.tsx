import { AnimatePresence, motion } from 'framer-motion';
import { Crown } from 'lucide-react';
import type { PlayerSlot } from '@hokm-master/shared';
import { toPersianDigits } from '../../../utils/format';
import type { ActiveChatBubble } from '../store/useGameStore';

interface TableSeatAvatarProps {
  player: PlayerSlot;
  isHakem: boolean;
  isCurrentTurn: boolean;
  turnProgress: number; // 0..1
  teamTricksWon?: number;
  bubble?: ActiveChatBubble;
  position: 'bottom' | 'top' | 'left' | 'right';
}

const FRAME_COLORS: Record<string, string> = {
  gold: 'from-[#F6CF5D] via-[#D9A226] to-[#8A6112]',
  legendary: 'from-[#FDE047] via-[#EAB308] to-[#A16207]',
  epic: 'from-purple-400 via-purple-600 to-indigo-900',
  rare: 'from-sky-400 via-blue-500 to-blue-900',
  emerald: 'from-emerald-400 via-emerald-600 to-teal-900',
  common: 'from-slate-400 via-slate-500 to-slate-700',
  default: 'from-slate-400 via-slate-600 to-slate-800',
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

export function TableSeatAvatar({
  player,
  isHakem,
  isCurrentTurn,
  turnProgress,
  teamTricksWon,
  bubble,
  position,
}: TableSeatAvatarProps) {
  const frameGradient = FRAME_COLORS[player.frameId] ?? FRAME_COLORS.default;
  const glyph = AVATAR_GLYPHS[player.avatarId] ?? '♠';

  const radius = 23;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(1, turnProgress)));

  const bubblePlacement =
    position === 'top'
      ? 'top-full mt-1.5 left-1/2 -translate-x-1/2'
      : position === 'bottom'
      ? 'bottom-full mb-1.5 right-0'
      : position === 'right'
      ? 'right-full mr-1.5 top-0'
      : 'left-full ml-1.5 top-0';

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* حباب پیام یا استیکر روی میز */}
      <AnimatePresence>
        {bubble && (
          <motion.div
            key={bubble.id}
            initial={{ opacity: 0, scale: 0.75, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.75 }}
            className={`absolute z-30 ${bubblePlacement} pointer-events-none`}
          >
            {bubble.kind === 'sticker' ? (
              <div className="w-12 h-12 rounded-2xl bg-[#131A2C]/95 border border-[#F6CF5D]/50 flex items-center justify-center text-3xl shadow-xl">
                {bubble.content}
              </div>
            ) : (
              <div className="whitespace-nowrap px-2.5 py-1.5 rounded-2xl bg-[#131A2C]/95 border border-[#F6CF5D]/45 text-[11px] font-extrabold text-white shadow-xl">
                {bubble.content}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* آواتار دایره‌ای با حلقه تایمر نوبت */}
      <div className="relative w-[52px] h-[52px] flex items-center justify-center">
        {isCurrentTurn && (
          <svg
            className="absolute inset-0 w-full h-full -rotate-90"
            viewBox="0 0 52 52"
          >
            <circle
              cx="26"
              cy="26"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="3.5"
            />
            <circle
              cx="26"
              cy="26"
              r={radius}
              fill="none"
              stroke={turnProgress < 0.28 ? '#EF4444' : '#F6CF5D'}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300"
            />
          </svg>
        )}

        <div
          className={`w-[42px] h-[42px] rounded-full bg-gradient-to-br ${frameGradient} p-[2px] shadow-lg`}
        >
          <div className="w-full h-full rounded-full bg-[#131A2C] flex items-center justify-center text-lg">
            {glyph}
          </div>
        </div>

        {/* نقطه سبز وضعیت آنلاین */}
        <span
          className={`absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full border-2 border-[#0E4434] ${
            player.isConnected ? 'bg-[#22C55E]' : 'bg-rose-500'
          }`}
        />

        {/* مدال سطح */}
        <span className="absolute -top-0.5 -left-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#131A2C] border border-[#F6CF5D]/60 text-[9px] font-black text-[#F6CF5D] flex items-center justify-center">
          {toPersianDigits(player.level)}
        </span>

        {/* بج دایره‌ای طلایی VIP */}
        {player.isVip && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-gradient-to-br from-[#F6CF5D] to-[#D9A226] text-[#1A1304] text-[7px] font-black flex items-center justify-center shadow">
            V
          </span>
        )}
      </div>

      {/* نام کاربری + تاج طلایی حاکم + شمارشگر تریک */}
      <div className="mt-0.5 px-2 py-0.5 rounded-full bg-[#0A0E1A]/85 border border-white/10 flex items-center gap-1 max-w-[96px]">
        {isHakem && <Crown className="w-3 h-3 text-[#F6CF5D] shrink-0 fill-[#F6CF5D]" />}
        <span className="text-[10px] font-bold text-slate-100 truncate">
          {player.username}
        </span>
        {typeof teamTricksWon === 'number' && (
          <span className="text-[9px] font-black text-[#F6CF5D] px-1 rounded bg-[#F6CF5D]/15">
            {toPersianDigits(teamTricksWon)}
          </span>
        )}
      </div>
    </div>
  );
}
