import { ArrowRight, Layers } from 'lucide-react';
import { useAppStore } from '../../../store/useAppStore';

interface ComingSoonModuleProps {
  title: string;
  phaseNote: string;
  showBack?: boolean;
}

export function ComingSoonModule({ title, phaseNote, showBack = true }: ComingSoonModuleProps) {
  const { navigate } = useAppStore();

  return (
    <div className="px-4 pt-4 space-y-5">
      {showBack && (
        <button
          type="button"
          onClick={() => navigate('home')}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-200 hover:text-[#F6CF5D]"
        >
          <ArrowRight className="w-5 h-5" />
          <span>بازگشت به خانه</span>
        </button>
      )}

      <div className="hm-card-elevated rounded-3xl p-6 text-center space-y-3 mt-6">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F6CF5D]/15 border border-[#F6CF5D]/35 flex items-center justify-center">
          <Layers className="w-7 h-7 text-[#F6CF5D]" />
        </div>
        <h2 className="text-base font-black text-white">{title}</h2>
        <p className="text-xs text-slate-400 leading-6">
          مسیر این ماژول آماده است و کدهای کامل آن در <span className="text-[#F6CF5D] font-bold">{phaseNote}</span> متصل می‌شود.
        </p>
      </div>
    </div>
  );
}
