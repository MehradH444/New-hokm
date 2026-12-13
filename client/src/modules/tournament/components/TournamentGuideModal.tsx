import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { TOURNAMENT_GUIDE_STEPS } from '../config/guideSteps';
import { toPersianDigits } from '../../../utils/format';

interface TournamentGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function TournamentGuideModal({ isOpen, onClose }: TournamentGuideModalProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const current = TOURNAMENT_GUIDE_STEPS[stepIdx];
  const isLast = stepIdx === TOURNAMENT_GUIDE_STEPS.length - 1;

  const handleClose = () => {
    setStepIdx(0);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.92, y: 18 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.92, y: 18 }}
            className="w-full max-w-[385px] hm-card-elevated rounded-3xl p-5 border border-[#F6CF5D]/40 relative space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-[#F6CF5D]/15 border border-[#F6CF5D]/35 text-[11px] font-black text-[#F6CF5D]">
                مرحله {toPersianDigits(current.step)} از ۷
              </span>
              <button
                type="button"
                onClick={handleClose}
                className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white"
                aria-label="بستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* گرافیک مرحله و نمودار مینی‌براکت در مرحله ۱ */}
            <div className="rounded-2xl bg-gradient-to-b from-[#122142] to-[#0A0E1A] border border-[#D9B44A]/35 p-5 text-center space-y-2">
              <div className="text-5xl">{current.emoji}</div>
              {stepIdx === 0 && (
                <div className="mt-2 flex items-center justify-center gap-1.5 text-[10px] font-black text-[#F6CF5D]/80">
                  <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10">۶۴</span>
                  <span>←</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10">۳۲</span>
                  <span>←</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10">۱۶</span>
                  <span>←</span>
                  <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10">۴</span>
                  <span>←</span>
                  <span className="px-2 py-0.5 rounded bg-[#F6CF5D]/20 border border-[#F6CF5D]">🏆</span>
                </div>
              )}
              <div className="inline-block px-3 py-1 rounded-full bg-white/5 text-[11px] font-bold text-emerald-300">
                {current.highlight}
              </div>
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-black text-white">{current.title}</h3>
              <p className="text-xs text-slate-300 leading-6">{current.description}</p>
            </div>

            {/* نقاط پیشرفت ۷ مرحله */}
            <div className="flex items-center justify-center gap-1.5">
              {TOURNAMENT_GUIDE_STEPS.map((s, idx) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === stepIdx ? 'w-6 bg-[#F6CF5D]' : 'w-1.5 bg-white/20'
                  }`}
                />
              ))}
            </div>

            {/* دکمه‌های ناوبری */}
            <div className="flex items-center justify-between gap-2 pt-1">
              {stepIdx > 0 ? (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                  className="px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-200 inline-flex items-center gap-1"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>قبلی</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-slate-400"
                >
                  رد کردن
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (isLast) handleClose();
                  else setStepIdx((i) => i + 1);
                }}
                className="flex-1 hm-btn-gold rounded-xl py-2.5 text-xs inline-flex items-center justify-center gap-1"
              >
                <span>{isLast ? 'متوجه شدم' : 'بعدی'}</span>
                {!isLast && <ChevronLeft className="w-4 h-4" />}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
