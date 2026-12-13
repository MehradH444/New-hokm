import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Eye,
  Wifi,
  MoreVertical,
  Volume2,
  VolumeX,
  Music,
  MessageSquareOff,
  MessageSquare,
  Mic,
  MicOff,
  LogOut,
  X,
  RefreshCw,
  Crown,
  ThumbsUp,
  ThumbsDown,
  Film,
  RotateCcw,
  Home,
  Coins,
  Sparkles,
} from 'lucide-react';
import {
  getTeamBySeat,
  SUIT_META,
  SUITS,
  type SeatIndex,
  type Suit,
} from '@hokm-master/shared';
import { useGameStore } from '../store/useGameStore';
import { useAppStore } from '../../../store/useAppStore';
import { formatNumberFa, toPersianDigits } from '../../../utils/format';
import { CardBack, PlayingCard, SuitIconBadge } from './PlayingCard';
import { TableSeatAvatar } from './TableSeatAvatar';
import { InGameChatPanel } from './InGameChatPanel';
import { voiceChatService } from '../../privateRoom/services/voiceService';

export function GameTablePage() {
  const {
    clientState,
    displayedTrick,
    trickWinnerSeat,
    isDealingAnimation,
    turnSecondsLeft,
    spectatorCount,
    pingMs,
    soundEnabled,
    musicEnabled,
    muteOthersChat,
    chatBubbles,
    lastReplay,
    lastRewardSummary,
    playerVotes,
    selectHokmSuit,
    playUserCard,
    useReshuffle,
    continueNextHand,
    toggleSound,
    toggleMusic,
    toggleMuteOthersChat,
    votePlayer,
    leaveTable,
    startMatchmaking,
    tickTimers,
  } = useGameStore();

  const { user, openReplay, showToast } = useAppStore();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [micMuted, setMicMuted] = useState(false);

  useEffect(() => () => voiceChatService.leaveVoiceRoom(), []);

  useEffect(() => {
    const id = window.setInterval(() => tickTimers(), 1000);
    return () => window.clearInterval(id);
  }, [tickTimers]);

  if (!clientState) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center gap-4">
        <p className="text-sm text-slate-300">میز بازی فعالی وجود ندارد.</p>
        <button
          type="button"
          onClick={leaveTable}
          className="hm-btn-gold px-6 py-2.5 rounded-xl text-sm"
        >
          بازگشت
        </button>
      </div>
    );
  }

  const isSpectator = clientState.viewerSeat === 'spectator';
  const mySeat: SeatIndex = clientState.viewerSeat === "spectator" ? 0 : clientState.viewerSeat;
  const rightSeat = ((mySeat + 1) % 4) as SeatIndex;
  const topSeat = ((mySeat + 2) % 4) as SeatIndex;
  const leftSeat = ((mySeat + 3) % 4) as SeatIndex;

  const myTeam = getTeamBySeat(mySeat);
  const oppTeam = myTeam === 'A' ? 'B' : 'A';

  const maxTimeout =
    clientState.phase === 'SELECTING_HOKM'
      ? clientState.config.hokmTimeoutSec
      : clientState.config.turnTimeoutSec;
  const turnProgress = turnSecondsLeft / Math.max(1, maxTimeout);

  const isUserSelectingHokm =
    !isSpectator &&
    clientState.phase === 'SELECTING_HOKM' &&
    clientState.hakemSeat === mySeat &&
    !isDealingAnimation;

  const isUserTurnToPlay =
    !isSpectator &&
    clientState.phase === 'PLAYING' &&
    clientState.currentTurn === mySeat &&
    !isDealingAnimation;

  const legalSet = new Set(clientState.legalCardIds);
  const handCount = clientState.myHand.length;

  return (
    <div
      className="relative h-[100dvh] w-full overflow-hidden flex flex-col justify-between select-none"
      style={{
        background:
          'radial-gradient(circle at 50% 45%, #125642 0%, #0E4434 55%, #06241B 100%)',
      }}
    >
      <div className="relative z-20 px-2.5 pt-2 flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsMenuOpen((o) => !o)}
            className="w-9 h-9 rounded-xl bg-[#0A0E1A]/80 border border-white/15 flex items-center justify-center text-white active:scale-95 transition"
            aria-label="منوی میز"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          <div className="px-2 py-1.5 rounded-xl bg-[#0A0E1A]/75 border border-white/10 flex items-center gap-2 text-[11px] font-bold text-slate-200">
            <span className="inline-flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-sky-400" />
              {toPersianDigits(spectatorCount)}
            </span>
            <span className="w-px h-3 bg-white/15" />
            <span className="inline-flex items-center gap-1 text-emerald-400 dir-ltr">
              <Wifi className="w-3 h-3" />
              {toPersianDigits(pingMs)}ms
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {clientState.hokmSuit && <SuitIconBadge suit={clientState.hokmSuit} size="md" />}

          <div className="rounded-xl bg-[#0A0E1A]/85 border border-[#D9B44A]/45 px-2.5 py-1.5 min-w-[122px] shadow-lg">
            <div className="flex items-center justify-between text-[9px] text-slate-400 font-bold pb-0.5 border-b border-white/10">
              <span>بازی {toPersianDigits(clientState.config.targetHands)} دستی</span>
              <span className="text-[#F6CF5D]">دست {toPersianDigits(clientState.handNumber)}</span>
            </div>

            <div className="mt-1 grid grid-cols-2 gap-2 text-center">
              <div>
                <div className="text-[9px] text-emerald-400 font-bold">
                  {isSpectator ? 'تیم الف' : 'ما'}
                </div>
                <div className="text-xs font-black text-white leading-tight">
                  {toPersianDigits(clientState.matchScore[myTeam])}
                  <span className="text-[10px] text-slate-400 font-bold mr-1">
                    ({toPersianDigits(clientState.handTricks[myTeam])})
                  </span>
                </div>
              </div>
              <div className="border-r border-white/10 pr-2">
                <div className="text-[9px] text-rose-400 font-bold">
                  {isSpectator ? 'تیم ب' : 'حریف'}
                </div>
                <div className="text-xs font-black text-white leading-tight">
                  {toPersianDigits(clientState.matchScore[oppTeam])}
                  <span className="text-[10px] text-slate-400 font-bold mr-1">
                    ({toPersianDigits(clientState.handTricks[oppTeam])})
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isSpectator && (
        <div className="relative z-20 mx-auto mt-1 px-3 py-1 rounded-full bg-purple-950/90 border border-purple-400/45 flex items-center gap-2 text-[11px] font-extrabold text-purple-200 shadow-lg">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          <span>حالت تماشای زنده</span>
          <button
            type="button"
            onClick={leaveTable}
            className="mr-1 px-2 py-0.5 rounded-full bg-white/10 text-white hover:bg-white/20 text-[10px]"
          >
            خروج
          </button>
        </div>
      )}

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="absolute top-14 right-3 z-40 w-52 hm-card-elevated rounded-2xl p-2 border border-white/15 space-y-1 shadow-2xl"
          >
            <div className="flex items-center justify-between px-2 py-1 border-b border-white/10">
              <span className="text-xs font-black text-slate-300">تنظیمات میز</span>
              <button type="button" onClick={() => setIsMenuOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={toggleSound}
              className="w-full px-2.5 py-2 rounded-xl hover:bg-white/5 flex items-center justify-between text-xs font-bold text-slate-200"
            >
              <span className="flex items-center gap-2">
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-500" />
                )}
                صدای بازی
              </span>
              <span className="text-[10px] text-[#F6CF5D]">{soundEnabled ? 'روشن' : 'خاموش'}</span>
            </button>

            <button
              type="button"
              onClick={toggleMusic}
              className="w-full px-2.5 py-2 rounded-xl hover:bg-white/5 flex items-center justify-between text-xs font-bold text-slate-200"
            >
              <span className="flex items-center gap-2">
                <Music className="w-4 h-4 text-sky-400" />
                موسیقی پس‌زمینه
              </span>
              <span className="text-[10px] text-[#F6CF5D]">{musicEnabled ? 'روشن' : 'خاموش'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                toggleMuteOthersChat();
                setIsMenuOpen(false);
              }}
              className="w-full px-2.5 py-2 rounded-xl hover:bg-white/5 flex items-center justify-between text-xs font-bold text-slate-200"
            >
              <span className="flex items-center gap-2">
                <MessageSquareOff className="w-4 h-4 text-amber-400" />
                بی‌صدا کردن چت
              </span>
              <span className="text-[10px] text-[#F6CF5D]">
                {muteOthersChat ? 'فعال' : 'غیرفعال'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                if (isSpectator) {
                  leaveTable();
                } else {
                  setConfirmExit(true);
                }
              }}
              className="w-full px-2.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 flex items-center gap-2 text-xs font-extrabold text-rose-400"
            >
              <LogOut className="w-4 h-4" />
              <span>{isSpectator ? 'خروج از تماشا' : 'خروج از میز'}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 flex flex-col items-center -mt-1">
        <TableSeatAvatar
          player={clientState.players[topSeat]}
          isHakem={clientState.hakemSeat === topSeat}
          isCurrentTurn={clientState.currentTurn === topSeat && clientState.phase === 'PLAYING'}
          turnProgress={turnProgress}
          bubble={chatBubbles[topSeat]}
          position="top"
        />
        <div className="mt-1 flex items-center justify-center -space-x-4 space-x-reverse h-7">
          {Array.from({ length: Math.min(7, clientState.cardCounts[topSeat]) }).map((_, idx) => (
            <CardBack key={idx} styleId={clientState.players[topSeat].cardBackId} size="xs" />
          ))}
        </div>
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-between px-1.5 gap-1 my-1">
        <div className="flex flex-col items-center gap-1.5 w-[68px]">
          <TableSeatAvatar
            player={clientState.players[rightSeat]}
            isHakem={clientState.hakemSeat === rightSeat}
            isCurrentTurn={clientState.currentTurn === rightSeat && clientState.phase === 'PLAYING'}
            turnProgress={turnProgress}
            bubble={chatBubbles[rightSeat]}
            position="right"
          />
          <div className="flex flex-col items-center -space-y-6">
            {Array.from({ length: Math.min(5, clientState.cardCounts[rightSeat]) }).map((_, idx) => (
              <CardBack
                key={idx}
                styleId={clientState.players[rightSeat].cardBackId}
                size="xs"
                className="rotate-90"
              />
            ))}
          </div>
        </div>

        <div className="relative flex-1 max-w-[244px] h-[254px] rounded-[28px] bg-gradient-to-b from-[#152850] via-[#122142] to-[#0D1935] border-2 border-[#D9B44A] shadow-[0_14px_34px_rgba(0,0,0,0.6),inset_0_0_24px_rgba(0,0,0,0.45)] flex items-center justify-center">
          <div className="absolute inset-[6px] rounded-[22px] border border-[#D9B44A]/55 pointer-events-none" />

          <div className="pointer-events-none select-none flex flex-col items-center justify-center opacity-[0.14] text-[#F6CF5D]">
            <Crown className="w-8 h-8 mb-1" />
            <div className="text-lg tracking-[0.28em] font-serif">♠♥♣♦</div>
          </div>

          <AnimatePresence>
            {isDealingAnimation && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="absolute z-30 px-4 py-2.5 rounded-2xl bg-[#0A0E1A]/90 border border-[#F6CF5D]/50 text-center shadow-2xl"
              >
                <div className="text-xs font-black text-[#F6CF5D]">در حال پخش کارت‌ها...</div>
                <div className="mt-1.5 w-32 h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <motion.div
                    initial={{ x: '100%' }}
                    animate={{ x: '-100%' }}
                    transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
                    className="w-1/2 h-full bg-gradient-to-r from-[#F6CF5D] to-[#D9A226] rounded-full"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {clientState.phase === 'SELECTING_HOKM' &&
            (isSpectator || clientState.hakemSeat !== mySeat) &&
            !isDealingAnimation && (
              <div className="absolute z-20 px-3.5 py-2 rounded-2xl bg-[#0A0E1A]/90 border border-[#F6CF5D]/40 text-xs font-extrabold text-[#F6CF5D]">
                {clientState.players[clientState.hakemSeat].username} در حال انتخاب حکم...
              </div>
            )}

          <AnimatePresence>
            {displayedTrick.map((play) => {
              const relSeat = ((play.seat - mySeat + 4) % 4) as SeatIndex;
              const targetPos: {
                top?: number | string;
                bottom?: number | string;
                left?: number | string;
                right?: number | string;
                initialX: number;
                initialY: number;
              } =
                relSeat === 0
                  ? { bottom: 16, left: '50%', initialY: 60, initialX: 0 }
                  : relSeat === 2
                  ? { top: 16, left: '50%', initialY: -60, initialX: 0 }
                  : relSeat === 1
                  ? { right: 16, top: '50%', initialY: 0, initialX: 55 }
                  : { left: 16, top: '50%', initialY: 0, initialX: -55 };

              const isWinnerCard = trickWinnerSeat === play.seat;

              return (
                <motion.div
                  key={play.card.id}
                  initial={{
                    opacity: 0,
                    scale: 0.72,
                    y: targetPos.initialY,
                    x: targetPos.initialX,
                  }}
                  animate={{
                    opacity: 1,
                    scale: isWinnerCard ? 1.08 : 1,
                    y: 0,
                    x: 0,
                  }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                  style={{
                    position: 'absolute',
                    top: targetPos.top,
                    bottom: targetPos.bottom,
                    left: targetPos.left,
                    right: targetPos.right,
                    transform:
                      relSeat === 0 || relSeat === 2
                        ? 'translateX(-50%)'
                        : 'translateY(-50%)',
                  }}
                  className={isWinnerCard ? 'z-20' : 'z-10'}
                >
                  <PlayingCard
                    card={play.card}
                    isHokm={play.card.suit === clientState.hokmSuit}
                    highlighted={isWinnerCard}
                  />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        <div className="flex flex-col items-center gap-1.5 w-[68px]">
          <TableSeatAvatar
            player={clientState.players[leftSeat]}
            isHakem={clientState.hakemSeat === leftSeat}
            isCurrentTurn={clientState.currentTurn === leftSeat && clientState.phase === 'PLAYING'}
            turnProgress={turnProgress}
            bubble={chatBubbles[leftSeat]}
            position="left"
          />
          <div className="flex flex-col items-center -space-y-6">
            {Array.from({ length: Math.min(5, clientState.cardCounts[leftSeat]) }).map((_, idx) => (
              <CardBack
                key={idx}
                styleId={clientState.players[leftSeat].cardBackId}
                size="xs"
                className="-rotate-90"
              />
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isUserSelectingHokm && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            className="relative z-30 mx-3 mb-2 hm-card-elevated rounded-2xl p-3 border border-[#F6CF5D]/50 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black text-[#F6CF5D] flex items-center gap-1.5">
                <Crown className="w-4 h-4 fill-[#F6CF5D]" />
                تو حاکمی! خال حکم را انتخاب کن:
              </span>
              <span className="text-xs font-black text-slate-300">
                {toPersianDigits(turnSecondsLeft)} ثانیه
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {SUITS.map((suit: Suit) => {
                const info = SUIT_META[suit];
                return (
                  <button
                    key={suit}
                    type="button"
                    onClick={() => selectHokmSuit(suit)}
                    className="py-2 rounded-xl bg-[#0A0E1A] hover:bg-[#F6CF5D]/20 border border-[#D9B44A]/40 flex flex-col items-center gap-0.5 active:scale-95 transition"
                  >
                    <span
                      className={`text-2xl leading-none ${
                        info.color === 'red' ? 'text-rose-500' : 'text-white'
                      }`}
                    >
                      {info.symbol}
                    </span>
                    <span className="text-[11px] font-extrabold text-slate-200">
                      {info.nameFa}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-20 px-3 flex items-end justify-between">
        <TableSeatAvatar
          player={clientState.players[mySeat]}
          isHakem={clientState.hakemSeat === mySeat}
          isCurrentTurn={
            clientState.currentTurn === mySeat &&
            (clientState.phase === 'PLAYING' || clientState.phase === 'SELECTING_HOKM')
          }
          turnProgress={turnProgress}
          teamTricksWon={clientState.handTricks[myTeam]}
          bubble={chatBubbles[mySeat]}
          position="bottom"
        />

        {!isSpectator && (
          <div className="flex items-center gap-2 pb-1">
            {clientState.canUseReshuffle && !isDealingAnimation && (
              <button
                type="button"
                onClick={useReshuffle}
                className="px-3 py-2 rounded-xl bg-amber-500/20 border border-[#F6CF5D]/50 text-[#F6CF5D] text-[11px] font-extrabold flex items-center gap-1.5 active:scale-95 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>بازچینش ({toPersianDigits(user.reshuffleTickets)})</span>
              </button>
            )}

            {isUserTurnToPlay && (
              <span className="px-2.5 py-1.5 rounded-xl bg-[#F6CF5D] text-[#1A1304] text-[11px] font-black shadow-gold animate-pulse">
                نوبت توست!
              </span>
            )}

            {clientState.config.allowVoice && (
              <button
                type="button"
                onClick={async () => {
                  if (!voiceActive) {
                    const ok = await voiceChatService.joinVoiceRoom(clientState.config.matchId, mySeat);
                    if (ok) {
                      setVoiceActive(true);
                      setMicMuted(false);
                      showToast("گفت‌وگوی صوتی VIP وصل شد", "success");
                    } else {
                      showToast("دسترسی به میکروفون داده نشد", "warning");
                    }
                  } else {
                    const nextMuted = !micMuted;
                    setMicMuted(nextMuted);
                    voiceChatService.setMuted(nextMuted, clientState.config.matchId, mySeat);
                  }
                }}
                className={`w-10 h-10 rounded-2xl border flex items-center justify-center shadow-lg active:scale-95 transition ${
                  voiceActive && !micMuted
                    ? "bg-emerald-500/25 border-emerald-400 text-emerald-300"
                    : "bg-[#0A0E1A]/85 border-[#F6CF5D]/40 text-[#F6CF5D]"
                }`}
                aria-label="گفت‌وگوی صوتی"
              >
                {voiceActive && !micMuted ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
              </button>
            )}

            {clientState.config.allowChat && (
              <button
                type="button"
                onClick={() => setIsChatOpen((o) => !o)}
                className="w-10 h-10 rounded-2xl bg-[#0A0E1A]/85 border border-[#F6CF5D]/40 text-[#F6CF5D] flex items-center justify-center shadow-lg active:scale-95 transition"
                aria-label="گفت‌وگو"
              >
                <MessageSquare className="w-5 h-5" />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="relative z-20 h-[108px] w-full flex items-end justify-center pb-2.5 px-2 overflow-visible">
        {isSpectator ? (
          <div className="flex items-center justify-center -space-x-3 space-x-reverse pb-4">
            {Array.from({ length: Math.min(13, clientState.cardCounts[mySeat]) }).map((_, idx) => (
              <CardBack
                key={idx}
                styleId={clientState.players[mySeat].cardBackId}
                size="sm"
              />
            ))}
          </div>
        ) : (
          <div className="relative w-full max-w-[356px] h-[94px] flex items-end justify-center">
            {clientState.myHand.map((card, idx) => {
              const centerIdx = (handCount - 1) / 2;
              const offsetFromCenter = idx - centerIdx;
              const stepPx = handCount > 1 ? Math.min(26, 276 / (handCount - 1)) : 0;
              const translateX = offsetFromCenter * stepPx;
              const rotateDeg = offsetFromCenter * (handCount > 8 ? 2.1 : 3.2);
              const archY = Math.abs(offsetFromCenter) * Math.abs(offsetFromCenter) * 0.55;
              const isLegal = isUserTurnToPlay && legalSet.has(card.id);
              const isLocked = isUserTurnToPlay && !isLegal;

              return (
                <div
                  key={card.id}
                  style={{
                    position: 'absolute',
                    left: '50%',
                    bottom: 2,
                    zIndex: idx + 1,
                    transform: `translateX(calc(-50% + ${translateX}px)) translateY(${archY}px) rotate(${rotateDeg}deg)`,
                    transformOrigin: 'bottom center',
                  }}
                  className="transition-transform duration-200"
                >
                  <PlayingCard
                    card={card}
                    isHokm={card.suit === clientState.hokmSuit}
                    disabled={isLocked}
                    onClick={isLegal ? () => playUserCard(card.id) : undefined}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {!isSpectator && (
        <InGameChatPanel isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
      )}

      <AnimatePresence>
        {clientState.phase === 'HAND_OVER' && clientState.lastHandRecord && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-[360px] hm-card-elevated rounded-3xl p-5 text-center border border-[#F6CF5D]/40 space-y-4"
            >
              <div className="inline-flex px-3 py-1 rounded-full bg-[#F6CF5D]/15 border border-[#F6CF5D]/35 text-xs font-black text-[#F6CF5D]">
                پایان دست {toPersianDigits(clientState.lastHandRecord.handNumber)}
              </div>

              <h3 className="text-xl font-black text-white">
                {isSpectator
                  ? `تیم ${clientState.lastHandRecord.winnerTeam === 'A' ? 'الف' : 'ب'} برنده دست شد`
                  : clientState.lastHandRecord.winnerTeam === myTeam
                  ? 'تیم شما برنده این دست شد!'
                  : 'تیم حریف این دست را برد'}
              </h3>

              {clientState.lastHandRecord.outcome !== 'NORMAL' && (
                <div className="py-1.5 px-3 rounded-xl bg-amber-500/20 border border-[#F6CF5D] text-sm font-black text-[#F6CF5D]">
                  {clientState.lastHandRecord.outcome === 'HAKEM_KOT'
                    ? '🔥 حاکم‌کُت! (+۳ امتیاز)'
                    : '⚡ کُت! (+۲ امتیاز)'}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5 bg-[#0A0E1A]/80 rounded-2xl p-3 border border-white/10">
                <div>
                  <div className="text-xs text-emerald-400 font-bold">
                    {isSpectator ? 'تیم الف' : 'تیم ما'}
                  </div>
                  <div className="text-2xl font-black text-white mt-0.5">
                    {toPersianDigits(clientState.matchScore[myTeam])}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    تریک‌ها: {toPersianDigits(clientState.lastHandRecord.tricksWon[myTeam])}
                  </div>
                </div>
                <div className="border-r border-white/10">
                  <div className="text-xs text-rose-400 font-bold">
                    {isSpectator ? 'تیم ب' : 'تیم حریف'}
                  </div>
                  <div className="text-2xl font-black text-white mt-0.5">
                    {toPersianDigits(clientState.matchScore[oppTeam])}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    تریک‌ها: {toPersianDigits(clientState.lastHandRecord.tricksWon[oppTeam])}
                  </div>
                </div>
              </div>

              {!isSpectator && (
                <button
                  type="button"
                  onClick={continueNextHand}
                  className="w-full hm-btn-gold rounded-2xl py-3 text-sm"
                >
                  شروع دست بعدی
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {clientState.phase === 'MATCH_OVER' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-[380px] hm-card-elevated rounded-3xl p-5 border border-[#F6CF5D]/50 space-y-4 text-center"
            >
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#F6CF5D]/25 to-[#D9A226]/10 border border-[#F6CF5D]/50 flex items-center justify-center text-3xl shadow-gold">
                {!isSpectator && clientState.matchWinnerTeam === myTeam ? '🏆' : '🃏'}
              </div>

              <div>
                <h2 className="text-xl font-black text-white">
                  {isSpectator
                    ? `پایان مسابقه — برد تیم ${clientState.matchWinnerTeam === 'A' ? 'الف' : 'ب'}`
                    : clientState.matchWinnerTeam === myTeam
                    ? 'پیروزی درخشان!'
                    : 'پایان مسابقه'}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  نتیجه نهایی: {toPersianDigits(clientState.matchScore[myTeam])} -{' '}
                  {toPersianDigits(clientState.matchScore[oppTeam])}
                </p>
              </div>

              {!isSpectator && lastRewardSummary && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-[#0A0E1A] border border-white/10 p-2.5 flex items-center justify-center gap-1.5 text-sm font-black text-[#F6CF5D]">
                    <Coins className="w-4 h-4" />
                    <span>+{formatNumberFa(lastRewardSummary.coinsEarned)}</span>
                  </div>
                  <div className="rounded-2xl bg-[#0A0E1A] border border-white/10 p-2.5 flex items-center justify-center gap-1.5 text-sm font-black text-sky-400">
                    <Sparkles className="w-4 h-4" />
                    <span>+{toPersianDigits(lastRewardSummary.xpEarned)} XP</span>
                  </div>
                </div>
              )}

              {!isSpectator && (
                <div className="rounded-2xl bg-[#0A0E1A]/80 border border-white/10 p-3 space-y-2 text-right">
                  <div className="text-[11px] font-bold text-slate-400">
                    امتیاز به رفتار هم‌میزان:
                  </div>
                  {[topSeat, rightSeat, leftSeat].map((seat) => {
                    const p = clientState.players[seat];
                    const vote = playerVotes[seat];
                    return (
                      <div key={seat} className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-200">
                          {p.username}{' '}
                          <span className="text-[10px] text-slate-500">
                            ({seat === topSeat ? 'یار' : 'حریف'})
                          </span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => votePlayer(seat, 'like')}
                            className={`p-1.5 rounded-lg border transition ${
                              vote === 'like'
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400'
                                : 'bg-white/5 border-white/10 text-slate-400'
                            }`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => votePlayer(seat, 'dislike')}
                            className={`p-1.5 rounded-lg border transition ${
                              vote === 'dislike'
                                ? 'bg-rose-500/20 border-rose-400 text-rose-400'
                                : 'bg-white/5 border-white/10 text-slate-400'
                            }`}
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-2">
                {lastReplay && (
                  <button
                    type="button"
                    onClick={() => openReplay(lastReplay)}
                    className="w-full py-2.5 rounded-2xl bg-sky-500/15 border border-sky-400/40 text-sky-300 text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <Film className="w-4 h-4" />
                    <span>تماشای بازپخش دست‌به‌دست (Replay)</span>
                  </button>
                )}

                {isSpectator ? (
                  <button
                    type="button"
                    onClick={leaveTable}
                    className="w-full hm-btn-gold rounded-2xl py-3 text-xs"
                  >
                    بازگشت به لیست میزهای زنده
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={startMatchmaking}
                      className="hm-btn-gold rounded-2xl py-3 text-xs flex items-center justify-center gap-1.5"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>بازی مجدد</span>
                    </button>
                    <button
                      type="button"
                      onClick={leaveTable}
                      className="rounded-2xl py-3 bg-white/5 border border-white/10 text-slate-200 text-xs font-extrabold flex items-center justify-center gap-1.5"
                    >
                      <Home className="w-4 h-4" />
                      <span>بازگشت به خانه</span>
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmExit && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-[330px] hm-card-elevated rounded-3xl p-5 text-center space-y-4">
              <h3 className="text-base font-black text-white">خروج از میز بازی؟</h3>
              <p className="text-xs text-slate-400 leading-5">
                در بازی آنلاین، پس از خروج ربات به‌طور موقت جایگزین شما می‌شود تا بازی بقیه بازیکنان متوقف نشود.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={leaveTable}
                  className="py-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-extrabold"
                >
                  بله، خارج شو
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  className="py-2.5 rounded-xl bg-white/5 border border-white/10 text-slate-200 text-xs font-bold"
                >
                  ادامه بازی
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
