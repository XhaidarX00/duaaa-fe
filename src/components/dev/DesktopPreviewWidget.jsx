import React from 'react';
import { Copy, ExternalLink, Smartphone } from 'lucide-react';
import { buildShareUrl } from '../../utils/roomCode';

/**
 * Komponen opsional khusus pengembangan / uji coba di layar desktop.
 * Sengaja dipisahkan dari MobileFrame & App agar build produk tetap bersih 100% web app.
 */
export default function DesktopPreviewWidget({ activeRoomCode, onCopyDesktopLink }) {
  const handleOpenPartnerTab = () => {
    const url = activeRoomCode ? buildShareUrl(activeRoomCode) : window.location.href;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <aside className="hidden md:flex flex-col gap-4 w-[280px] sticky top-6 shrink-0">
      <div className="rounded-[24px] bg-[#FFFFFF] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-5 shadow-[0_6px_0_0_#D1D5DB] dark:shadow-[0_6px_0_0_#09090B]">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-10 h-10 rounded-[14px] bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] flex items-center justify-center text-[#92400E] dark:text-[#FEF08A]">
            <Smartphone className="w-5 h-5" strokeWidth={2.25} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
              Desktop Preview
            </p>
            <h2 className="font-display font-bold text-base text-[#1F2937] dark:text-[#F4F4F5]">
              Duaan • Tier 1
            </h2>
          </div>
        </div>

        <p className="text-sm text-[#4B5563] dark:text-[#D4D4D8] mb-3 leading-relaxed">
          Bingkai dikunci 430px agar proporsi kartu dan thumb-zone tetap nyaman seperti di HP.
        </p>

        <div className="rounded-[16px] bg-[#F9FAFB] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#3F3F46] p-3 mb-4 text-xs text-[#4B5563] dark:text-[#D4D4D8] space-y-1">
          <p className="font-bold text-[#1F2937] dark:text-[#F4F4F5]">Tips Tes 2 Pemain:</p>
          <p>1. Klik Buat Room Baru di layar kiri.</p>
          <p>2. Klik Buka Tab Partner di bawah (atau pilih Partner Bot / 1 HP Gantian di Lobby).</p>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={handleOpenPartnerTab}
            className="min-h-[48px] w-full px-4 rounded-[18px] bg-[#3B82F6] text-white font-display font-semibold text-sm border-2 border-[#2563EB] shadow-[0_5px_0_0_#1D4ED8] active:translate-y-[2px] flex items-center justify-center gap-2"
          >
            <ExternalLink className="w-4 h-4" strokeWidth={2.25} />
            <span>Buka Tab Partner</span>
          </button>

          <button
            type="button"
            onClick={onCopyDesktopLink}
            className="min-h-[48px] w-full px-4 rounded-[18px] bg-[#F9FAFB] dark:bg-[#18181B] text-[#1F2937] dark:text-[#F4F4F5] font-display font-semibold text-sm border-2 border-[#E5E7EB] dark:border-[#3F3F46] shadow-[0_5px_0_0_#D1D5DB] dark:shadow-[0_5px_0_0_#09090B] active:translate-y-[2px] flex items-center justify-center gap-2"
          >
            <Copy className="w-4 h-4" strokeWidth={2.25} />
            <span>Salin Link untuk HP</span>
          </button>
        </div>

        {activeRoomCode && (
          <div className="mt-4 pt-3 border-t-2 border-[#E5E7EB] dark:border-[#3F3F46] flex items-center justify-between">
            <span className="text-xs font-bold text-[#6B7280] dark:text-[#A1A1AA]">
              KODE ROOM AKTIF
            </span>
            <span className="font-mono font-bold text-base tracking-[0.2em] text-[#3B82F6]">
              {activeRoomCode}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
