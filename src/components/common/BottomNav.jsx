import React from 'react';
import { Home, Gamepad2, Clock, Headphones } from 'lucide-react';

const TABS = [
  { id: 'home', label: 'Beranda', icon: Home },
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'curhat', label: 'Curhat', icon: Headphones },
  { id: 'history', label: 'Riwayat', icon: Clock },
];

export default function BottomNav({ activeTab, onChange }) {
  return (
    <nav className="sticky bottom-0 z-30 h-[72px] w-full bg-[#FFFFFF] dark:bg-[#18181B] border-t-2 border-[#E5E7EB] dark:border-[#3F3F46] px-2 flex items-center justify-around gap-1 shrink-0">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={[
              'min-h-[52px] flex-1 max-w-[96px] min-w-0 px-2 rounded-[18px] flex flex-col items-center justify-center gap-0.5 transition-all duration-150',
              active
                ? 'bg-[#FEF3C7] dark:bg-[#3F361C] text-[#1F2937] dark:text-[#FEF08A] border-2 border-[#FACC15] dark:border-[#CA8A04]'
                : 'text-[#6B7280] dark:text-[#A1A1AA] hover:bg-[#F3F4F6] dark:hover:bg-[#27272A]',
            ].join(' ')}
          >
            <Icon
              className={`w-5 h-5 ${active ? 'text-[#EF4444] dark:text-[#FACC15]' : ''}`}
              strokeWidth={2.25}
            />
            <span className="font-display font-semibold text-xs">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
