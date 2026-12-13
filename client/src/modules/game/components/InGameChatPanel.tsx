import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare, Smile, Store, X } from 'lucide-react';
import { TABLE_CHAT_PHRASES, TABLE_CHAT_STICKERS } from '../config/chatPresets';
import { useGameStore } from '../store/useGameStore';
import { useAppStore } from '../../../store/useAppStore';

interface InGameChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function InGameChatPanel({ isOpen, onClose }: InGameChatPanelProps) {
  const [tab, setTab] = useState<'phrases' | 'stickers'>('phrases');
  const sendChatBubble = useGameStore((s) => s.sendChatBubble);
  const viewerSeat = useGameStore((s) => s.clientState?.viewerSeat);
  const navigate = useAppStore((s) => s.navigate);

  const mySeat = viewerSeat !== undefined && viewerSeat !== 'spectator' ? viewerSeat : 0;

  const handleSendPhrase = (text: string) => {
    sendChatBubble(mySeat, 'phrase', text);
    onClose();
  };

  const handleSendSticker = (emoji: string) => {
    sendChatBubble(mySeat, 'sticker', emoji);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          className="fixed bottom-28 right-3 left-3 max-w-[404px] mx-auto z-40 hm-card-elevated rounded-3xl p-3 border border-[#F6CF5D]/30 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTab('phrases')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
                  tab === 'phrases'
                    ? 'bg-[#F6CF5D] text-[#1A1304]'
                    : 'bg-white/5 text-slate-300'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>عبارات</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('stickers')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
                  tab === 'stickers'
                    ? 'bg-[#F6CF5D] text-[#1A1304]'
                    : 'bg-white/5 text-slate-300'
                }`}
              >
                <Smile className="w-3.5 h-3.5" />
                <span>استیکر</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-white/5 flex items-center justify-center text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-2.5 max-h-[190px] overflow-y-auto no-scrollbar">
            {tab === 'phrases' ? (
              <div className="grid grid-cols-2 gap-1.5">
                {TABLE_CHAT_PHRASES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSendPhrase(p.text)}
                    className="text-right px-2.5 py-2 rounded-xl bg-[#0A0E1A]/80 hover:bg-[#F6CF5D]/15 border border-white/10 text-xs font-bold text-slate-100 active:scale-95 transition"
                  >
                    {p.text}
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {TABLE_CHAT_STICKERS.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleSendSticker(st.emoji)}
                    className="py-2 rounded-xl bg-[#0A0E1A]/80 hover:bg-[#F6CF5D]/15 border border-white/10 flex flex-col items-center gap-0.5 active:scale-95 transition"
                  >
                    <span className="text-2xl">{st.emoji}</span>
                    <span className="text-[10px] font-bold text-slate-300">{st.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              navigate('market');
            }}
            className="mt-2.5 w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-[#F6CF5D]/25 text-[11px] font-bold text-[#F6CF5D] flex items-center justify-center gap-1.5"
          >
            <Store className="w-3.5 h-3.5" />
            <span>مشاهده فروشگاه (عبارات و استیکرهای بیشتر)</span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
