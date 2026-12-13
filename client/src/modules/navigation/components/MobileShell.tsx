import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { useAppStore } from '../../../store/useAppStore';
import { AppHeader } from './AppHeader';
import { BottomNav } from './BottomNav';

interface MobileShellProps {
  children: ReactNode;
}

export function MobileShell({ children }: MobileShellProps) {
  const { activeRoute, toast, clearToast } = useAppStore();
  const isFullScreenTable = activeRoute === 'game_table';
  const showHomeHeader = activeRoute === 'home';

  return (
    <div className="min-h-screen w-full bg-[#060912] flex justify-center">
      <div className="relative w-full max-w-[430px] min-h-screen bg-[#0A0E1A] flex flex-col shadow-[0_0_50px_rgba(0,0,0,0.85)] border-x border-white/[0.05]">
        {showHomeHeader && <AppHeader />}

        <main className={`flex-1 ${isFullScreenTable ? '' : 'pb-24'}`}>
          {children}
        </main>

        {!isFullScreenTable && <BottomNav />}

        {/* اعلان شناور (Toast) */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              onClick={clearToast}
              className="fixed bottom-20 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[404px] z-50 cursor-pointer"
            >
              <div
                className={`rounded-2xl px-3.5 py-3 flex items-center gap-2.5 border shadow-2xl backdrop-blur-md text-xs font-bold ${
                  toast.tone === 'success'
                    ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
                    : toast.tone === 'warning'
                    ? 'bg-amber-950/95 border-amber-500/40 text-amber-200'
                    : 'bg-[#1A233A]/95 border-white/15 text-slate-100'
                }`}
              >
                {toast.tone === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                {toast.tone === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />}
                {toast.tone === 'info' && <Info className="w-4 h-4 text-sky-400 shrink-0" />}
                <span className="leading-5">{toast.text}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
