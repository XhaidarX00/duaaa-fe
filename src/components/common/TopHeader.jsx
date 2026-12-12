import React from 'react';
import { ArrowLeft, Flame, Moon, Sun } from 'lucide-react';
import { isTelegramMiniApp } from '../../services/telegramService';

export default function TopHeader({
  title,
  subtitle,
  showBack = false,
  forceShowBack = false,
  onBack,
  isNight,
  onToggleNight,
  streakCount,
  rightSlot,
}) {
  const inTelegram = isTelegramMiniApp();
  // Di Telegram Mini App, navigasi Back default memakai native BackButton Telegram agar tidak dobel,
  // kecuali forceShowBack=true (mis. halaman Admin agar tombol kembali ke beranda selalu terlihat).
  const renderCustomBack = showBack && (forceShowBack || !inTelegram);

  return (
    <header
      className={[
        'w-full px-5 pb-3 min-h-[60px] flex items-center justify-between gap-3 bg-[#FFFFFF] dark:bg-[#18181B] shrink-0',
        inTelegram ? 'pt-3' : 'pt-8',
      ].join(' ')}
    >
      <div className="flex items-center gap-3 min-w-0 py-1.5">
        {renderCustomBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali"
            className="w-12 h-12 rounded-[16px] flex items-center justify-center bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-[#1F2937] dark:text-[#F4F4F5] shadow-[0_4px_0_0_#D1D5DB] dark:shadow-[0_4px_0_0_#09090B] active:translate-y-[2px] active:shadow-[0_2px_0_0_#D1D5DB] shrink-0"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={2.25} />
          </button>
        )}
        <div className="min-w-0">
          {subtitle && (
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA] truncate">
              {subtitle}
            </p>
          )}
          <h1 className="font-display font-bold text-[22px] leading-tight text-[#1F2937] dark:text-[#F4F4F5] truncate">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 py-1.5">
        {typeof streakCount === 'number' && (
          <div
            title="Streak kencan harian"
            className="h-11 px-3 rounded-full bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] dark:border-[#CA8A04] flex items-center gap-1.5 font-display font-bold text-sm text-[#92400E] dark:text-[#FEF08A]"
          >
            <Flame className="w-4 h-4 text-[#F59E0B] fill-[#FACC15]" strokeWidth={2.25} />
            <span>{streakCount} hr</span>
          </div>
        )}

        {rightSlot}

        {onToggleNight && (
          <button
            type="button"
            onClick={onToggleNight}
            aria-label="Toggle Night Date Mode"
            title={isNight ? 'Pindah ke Mode Terang' : 'Aktifkan Night Date Mode'}
            className="w-12 h-12 rounded-[16px] flex items-center justify-center bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-[#1F2937] dark:text-[#FACC15] shadow-[0_4px_0_0_#D1D5DB] dark:shadow-[0_4px_0_0_#09090B] active:translate-y-[2px]"
          >
            {isNight ? (
              <Sun className="w-5 h-5" strokeWidth={2.25} />
            ) : (
              <Moon className="w-5 h-5" strokeWidth={2.25} />
            )}
          </button>
        )}
      </div>
    </header>
  );
}
