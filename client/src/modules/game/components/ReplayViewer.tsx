import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  SUIT_META,
  type Card,
  type PlayedCard,
  type ReplayLog,
  type SeatIndex,
  type Suit,
  type TeamId,
} from '@hokm-master/shared';
import { useAppStore } from '../../../store/useAppStore';
import { toPersianDigits } from '../../../utils/format';
import { PlayingCard, SuitIconBadge } from './PlayingCard';

interface ReplayFrame {
  step: number;
  handNumber: number;
  hakemSeat: SeatIndex;
  hokmSuit: Suit | null;
  hands: Record<SeatIndex, Card[]>;
  tableCards: PlayedCard[];
  handTricks: Record<TeamId, number>;
  matchScore: Record<TeamId, number>;
  caption: string;
}

function buildReplayFrames(log: ReplayLog): ReplayFrame[] {
  const frames: ReplayFrame[] = [];
  const names = Object.fromEntries(log.players.map((p) => [p.seat, p.username])) as Record<
    SeatIndex,
    string
  >;

  let handNumber = 1;
  let hakemSeat: SeatIndex = log.config.hostSeat;
  let hokmSuit: Suit | null = null;
  let hands: Record<SeatIndex, Card[]> = { 0: [], 1: [], 2: [], 3: [] };
  let tableCards: PlayedCard[] = [];
  let handTricks: Record<TeamId, number> = { A: 0, B: 0 };
  let matchScore: Record<TeamId, number> = { A: 0, B: 0 };

  const pushFrame = (caption: string) => {
    frames.push({
      step: frames.length,
      handNumber,
      hakemSeat,
      hokmSuit,
      hands: {
        0: [...hands[0]],
        1: [...hands[1]],
        2: [...hands[2]],
        3: [...hands[3]],
      },
      tableCards: [...tableCards],
      handTricks: { ...handTricks },
      matchScore: { ...matchScore },
      caption,
    });
  };

  for (const ev of log.events) {
    switch (ev.type) {
      case 'HAKEM_SELECTED':
        handNumber = ev.handNumber;
        hakemSeat = ev.hakemSeat;
        pushFrame(`حاکم دست ${toPersianDigits(handNumber)}: ${names[hakemSeat]}`);
        break;
      case 'DEAL_FIRST_5':
        handNumber = ev.handNumber;
        hands = {
          0: [...ev.hands[0]],
          1: [...ev.hands[1]],
          2: [...ev.hands[2]],
          3: [...ev.hands[3]],
        };
        hokmSuit = null;
        tableCards = [];
        handTricks = { A: 0, B: 0 };
        pushFrame(`پخش ۵ کارت اول دست ${toPersianDigits(handNumber)}`);
        break;
      case 'HOKM_CHOSEN':
        hokmSuit = ev.suit;
        pushFrame(
          `${names[ev.hakemSeat]} خال «${SUIT_META[ev.suit].nameFa} ${SUIT_META[ev.suit].symbol}» را حکم کرد`
        );
        break;
      case 'DEAL_REMAINING_8':
        hands = {
          0: [...ev.hands[0]],
          1: [...ev.hands[1]],
          2: [...ev.hands[2]],
          3: [...ev.hands[3]],
        };
        pushFrame('پخش ۸ کارت باقیمانده (هر نفر ۱۳ کارت)');
        break;
      case 'CARD_PLAYED':
        hands[ev.seat] = hands[ev.seat].filter((c) => c.id !== ev.card.id);
        tableCards.push({ seat: ev.seat, card: ev.card, playedAt: ev.timestamp });
        pushFrame(
          `${names[ev.seat]} کارت ${SUIT_META[ev.card.suit].nameFa} بازی کرد`
        );
        break;
      case 'TRICK_COMPLETED':
        handTricks[ev.trick.winnerTeam] += 1;
        pushFrame(
          `برنده دور ${toPersianDigits(ev.trick.trickNumber)}: ${names[ev.trick.winnerSeat]}`
        );
        tableCards = [];
        break;
      case 'HAND_COMPLETED':
        matchScore = { ...ev.matchScore };
        pushFrame(
          `پایان دست ${toPersianDigits(ev.hand.handNumber)} — برنده تیم ${
            ev.hand.winnerTeam === 'A' ? 'ما' : 'حریف'
          } (+${toPersianDigits(ev.hand.pointsAwarded)} امتیاز)`
        );
        break;
      case 'MATCH_COMPLETED':
        matchScore = { ...ev.matchScore };
        pushFrame(
          `پایان مسابقه — قهرمان: تیم ${ev.winnerTeam === 'A' ? 'ما' : 'حریف'}`
        );
        break;
      default:
        break;
    }
  }

  return frames;
}

export function ReplayViewer() {
  const { activeReplay, closeReplay } = useAppStore();
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const frames = useMemo(
    () => (activeReplay ? buildReplayFrames(activeReplay) : []),
    [activeReplay]
  );

  useEffect(() => {
    if (!isPlaying || frames.length === 0) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => {
        if (prev >= frames.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 950);
    return () => window.clearInterval(timer);
  }, [isPlaying, frames.length]);

  if (!activeReplay || frames.length === 0) {
    return (
      <div className="p-5 text-center space-y-4">
        <p className="text-sm text-slate-300">بازپخشی برای نمایش انتخاب نشده است.</p>
        <button
          type="button"
          onClick={closeReplay}
          className="hm-btn-gold px-5 py-2.5 rounded-xl text-xs"
        >
          بازگشت
        </button>
      </div>
    );
  }

  const frame = frames[Math.min(index, frames.length - 1)];
  const names = Object.fromEntries(
    activeReplay.players.map((p) => [p.seat, p.username])
  ) as Record<SeatIndex, string>;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0E4434] to-[#06241B] flex flex-col justify-between p-3">
      {/* هدر بازپخش */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={closeReplay}
          className="px-3 py-1.5 rounded-xl bg-[#0A0E1A]/85 border border-white/10 text-xs font-bold text-white flex items-center gap-1"
        >
          <ArrowRight className="w-4 h-4" />
          <span>خروج از بازپخش</span>
        </button>

        <div className="px-3 py-1.5 rounded-xl bg-[#0A0E1A]/85 border border-[#D9B44A]/40 text-xs font-black text-[#F6CF5D]">
          دست {toPersianDigits(frame.handNumber)} • ما {toPersianDigits(frame.matchScore.A)} -{' '}
          {toPersianDigits(frame.matchScore.B)} حریف
        </div>
      </div>

      {/* کارت‌های یار بالا (روباز برای تحلیل) */}
      <div className="mt-2 flex flex-col items-center">
        <span className="text-[11px] font-bold text-slate-200 mb-1">
          {names[2]} (یار)
        </span>
        <div className="flex items-center justify-center -space-x-5 space-x-reverse overflow-hidden max-w-full">
          {frame.hands[2].map((c) => (
            <PlayingCard key={c.id} card={c} compact isHokm={c.suit === frame.hokmSuit} />
          ))}
        </div>
      </div>

      {/* میز مرکزی بازپخش */}
      <div className="my-3 mx-auto w-[250px] h-[240px] rounded-3xl bg-[#122142] border-2 border-[#D9B44A] shadow-2xl relative flex items-center justify-center p-2">
        <div className="absolute inset-1.5 rounded-2xl border border-[#D9B44A]/45 pointer-events-none" />
        {frame.hokmSuit && (
          <div className="absolute top-2.5 left-2.5">
            <SuitIconBadge suit={frame.hokmSuit} size="sm" />
          </div>
        )}
        <div className="text-[11px] text-[#F6CF5D]/35 font-black select-none">
          تریک: {toPersianDigits(frame.handTricks.A)} - {toPersianDigits(frame.handTricks.B)}
        </div>

        {/* کارت‌های وسط میز */}
        {frame.tableCards.map((play) => {
          const pos =
            play.seat === 0
              ? 'bottom-3 left-1/2 -translate-x-1/2'
              : play.seat === 2
              ? 'top-3 left-1/2 -translate-x-1/2'
              : play.seat === 1
              ? 'right-3 top-1/2 -translate-y-1/2'
              : 'left-3 top-1/2 -translate-y-1/2';

          return (
            <div key={play.card.id} className={`absolute ${pos}`}>
              <PlayingCard card={play.card} compact isHokm={play.card.suit === frame.hokmSuit} />
            </div>
          );
        })}
      </div>

      {/* کارت‌های بازیکن پایین */}
      <div className="flex flex-col items-center">
        <div className="flex items-center justify-center -space-x-4 space-x-reverse max-w-full overflow-hidden">
          {frame.hands[0].map((c) => (
            <PlayingCard key={c.id} card={c} compact isHokm={c.suit === frame.hokmSuit} />
          ))}
        </div>
        <span className="text-[11px] font-bold text-[#F6CF5D] mt-1">{names[0]} (شما)</span>
      </div>

      {/* شرح مرحله و کنترل‌های پخش */}
      <div className="mt-3 hm-card-elevated rounded-2xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-white truncate">{frame.caption}</span>
          <span className="text-[#F6CF5D] font-black shrink-0">
            {toPersianDigits(index + 1)}/{toPersianDigits(frames.length)}
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={Math.max(0, frames.length - 1)}
          value={index}
          onChange={(e) => {
            setIsPlaying(false);
            setIndex(Number(e.target.value));
          }}
          className="w-full accent-[#F6CF5D]"
        />

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setIndex(0);
            }}
            className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-200"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setIndex((i) => Math.max(0, i - 1));
            }}
            className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="w-12 h-12 rounded-2xl hm-btn-gold flex items-center justify-center"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setIndex((i) => Math.min(frames.length - 1, i + 1));
            }}
            className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
