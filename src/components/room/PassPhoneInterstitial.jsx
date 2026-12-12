import React from 'react';
import { Smartphone } from 'lucide-react';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';
import Avatar from '../common/Avatar';

export default function PassPhoneInterstitial({ nextPlayer, onReady }) {
  return (
    <div className="flex-1 flex flex-col justify-between px-5 py-6">
      <div className="flex-1 flex items-center justify-center">
        <TactileCard highlight className="w-full text-center space-y-5 py-8">
          <div className="flex justify-center">
            <Avatar name={nextPlayer?.name || 'P'} color={nextPlayer?.color || '#3B82F6'} size="lg" />
          </div>
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF] dark:bg-[#18181B] text-xs font-bold text-[#92400E] dark:text-[#FEF08A]">
              <Smartphone className="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>Mode 1 HP Bergantian</span>
            </div>
            <h2 className="font-display font-bold text-2xl text-[#1F2937] dark:text-[#FEF9C3]">
              Oper HP ke {nextPlayer?.name || 'Pasangan'}!
            </h2>
            <p className="text-sm text-[#78350F] dark:text-[#FDE68A]/90 max-w-[260px] mx-auto">
              Jangan ngintip ya. Kalau HP sudah di tangan {nextPlayer?.name || 'pasanganmu'}, tekan tombol di bawah.
            </p>
          </div>
        </TactileCard>
      </div>

      <div className="pt-4 pb-4">
        <TactileButton variant="primary" size="lg" fullWidth onClick={onReady}>
          <span>Aku {nextPlayer?.name || 'Pasangan'}, Lanjut!</span>
        </TactileButton>
      </div>
    </div>
  );
}
