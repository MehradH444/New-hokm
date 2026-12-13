import { Home, Trophy, User, LayoutGrid } from 'lucide-react';
import { useAppStore } from '../../../store/useAppStore';
import type { MainTab } from '../types';

const NAV_ITEMS: Array<{ id: MainTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'خانه', icon: Home },
  { id: 'leaderboard', label: 'جدول', icon: Trophy },
  { id: 'profile', label: 'پروفایل', icon: User },
  { id: 'more', label: 'بیشتر', icon: LayoutGrid },
];

export function BottomNav() {
  const { activeTab, activeRoute, navigate } = useAppStore();

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 bg-[#0D1324]/95 backdrop-blur-lg border-t border-white/[0.08] px-2 pb-[env(safe-area-inset-bottom)]">
      <div className="grid grid-cols-4 h-[68px]">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id && activeRoute === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className="relative flex flex-col items-center justify-center gap-1 transition-colors"
            >
              {isActive && (
                <span className="absolute top-0 w-10 h-[3px] rounded-b-full bg-gradient-to-r from-[#F6CF5D] to-[#D9A226] shadow-gold" />
              )}
              <div
                className={`p-1.5 rounded-xl transition-all ${
                  isActive
                    ? 'bg-[#F6CF5D]/15 text-[#F6CF5D] scale-105'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 2} />
              </div>
              <span
                className={`text-[11px] font-bold ${
                  isActive ? 'text-[#F6CF5D]' : 'text-slate-400'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
