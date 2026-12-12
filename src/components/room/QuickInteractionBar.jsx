import React from 'react';
import { BellRing } from 'lucide-react';
import { QUICK_REACTIONS } from '../../constants/theme';

export default function QuickInteractionBar({ onReact, onNudge }) {
  return (
    <div className="mx-5 mb-3 px-3 py-2 rounded-[20px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] flex items-center justify-between gap-2 shrink-0">
      <div className="flex items-center gap-1.5">
        {QUICK_REACTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            title={item.label}
            onClick={() => onReact(item.emoji)}
            className="w-11 h-11 rounded-full bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#3F3F46] flex items-center justify-center text-xl active:scale-90 transition-transform"
          >
            {item.emoji}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onNudge}
        className="min-h-[44px] px-3.5 rounded-full bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] dark:border-[#CA8A04] text-[#92400E] dark:text-[#FEF08A] font-display font-bold text-xs flex items-center gap-1.5 active:translate-y-[2px]"
      >
        <BellRing className="w-4 h-4" strokeWidth={2.25} />
        <span>Colek</span>
      </button>
    </div>
  );
}
