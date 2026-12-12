import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export default function GracePeriodBanner({ partnerName = 'Pasanganmu', active, onLeaveRoom }) {
  const [secondsLeft, setSecondsLeft] = useState(300);

  useEffect(() => {
    if (!active) {
      setSecondsLeft(300);
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [active]);

  if (!active) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="mx-5 mb-3 rounded-[18px] bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#F59E0B] px-4 py-3 flex items-center justify-between gap-2.5 animate-card-pop">
      <div className="flex items-center gap-2.5 min-w-0">
        <WifiOff className="w-5 h-5 text-[#B45309] dark:text-[#FACC15] shrink-0" strokeWidth={2.25} />
        <p className="text-xs font-bold text-[#92400E] dark:text-[#FEF08A] leading-snug">
          Menunggu {partnerName} kembali... sesi tetap aman!
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-full bg-[#FFFFFF] dark:bg-[#18181B] text-[#92400E] dark:text-[#FEF08A]">
          {mins}:{secs}
        </span>
        {onLeaveRoom && (
          <button
            type="button"
            onClick={onLeaveRoom}
            className="px-2.5 py-1 rounded-full bg-[#EF4444] text-white font-display font-bold text-[11px] active:translate-y-[1px]"
          >
            Keluar
          </button>
        )}
      </div>
    </div>
  );
}
