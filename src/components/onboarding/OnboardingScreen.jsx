import React, { useState } from 'react';
import { ArrowRight, Heart } from 'lucide-react';
import { AVATAR_COLORS } from '../../constants/theme';
import TactileButton from '../common/TactileButton';
import TactileCard from '../common/TactileCard';
import Avatar from '../common/Avatar';

export default function OnboardingScreen({ onComplete, defaultName = '' }) {
  const [name, setName] = useState(() => String(defaultName || '').slice(0, 16));
  const [color, setColor] = useState(AVATAR_COLORS[0].hex);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Tulis nama panggilanmu dulu ya!');
      return;
    }
    onComplete({ name: trimmed.slice(0, 16), color });
  };

  return (
    <div className="flex-1 flex flex-col justify-between px-6 pt-12 pb-10 overflow-y-auto bg-[#FFFFFF] dark:bg-[#18181B]">
      <div>
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] mb-5">
          <Heart className="w-4 h-4 text-[#EF4444] fill-[#EF4444]" strokeWidth={2.25} />
          <span className="font-display font-semibold text-xs text-[#92400E] dark:text-[#FEF08A]">
            Ruang Kencan Berdua • Tanpa Login
          </span>
        </div>

        <h1 className="font-display font-bold text-[36px] leading-[1.15] text-[#1F2937] dark:text-[#F4F4F5] mb-3">
          Hai, mau dipanggil apa di <span className="text-[#EF4444]">Duaan</span>?
        </h1>
        <p className="text-base text-[#6B7280] dark:text-[#A1A1AA] mb-8">
          Cukup isi nama panggilan dan pilih warna avatarmu. Kurang dari 15 detik langsung bisa main!
        </p>

        <form id="onboarding-form" onSubmit={handleSubmit} className="space-y-6">
          <TactileCard className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar name={name || '?'} color={color} size="lg" />
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                  Pratinjau Profil
                </p>
                <p className="font-display font-bold text-xl text-[#1F2937] dark:text-[#F4F4F5] truncate">
                  {name.trim() || 'Nama Panggilanmu'}
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="nickname-input"
                className="block text-sm font-bold text-[#1F2937] dark:text-[#E4E4E7] mb-2"
              >
                Nama Panggilan (maks. 16 huruf)
              </label>
              <input
                id="nickname-input"
                type="text"
                maxLength={16}
                autoFocus
                placeholder="Misal: Dika, Nadya, Bubub..."
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                className={[
                  'w-full min-h-[52px] px-4 rounded-[20px] bg-[#FFFFFF] dark:bg-[#18181B] text-[#1F2937] dark:text-[#F4F4F5] text-base font-semibold border-2 outline-none transition-all',
                  error
                    ? 'border-[#EF4444] bg-[#FEF2F2] dark:bg-[#2C1515] ring-4 ring-[#EF4444]/20'
                    : 'border-[#9CA3AF] dark:border-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#3B82F6]/35',
                ].join(' ')}
              />
              {error && (
                <p className="mt-2 text-xs font-bold text-[#EF4444]">{error}</p>
              )}
            </div>

            <div>
              <p className="text-sm font-bold text-[#1F2937] dark:text-[#E4E4E7] mb-3">
                Pilih Warna Avatar
              </p>
              <div className="flex items-center justify-between gap-2">
                {AVATAR_COLORS.map((item) => {
                  const selected = color === item.hex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={item.label}
                      onClick={() => setColor(item.hex)}
                      style={{ backgroundColor: item.hex }}
                      className={[
                        'w-12 h-12 rounded-full transition-transform duration-150 flex items-center justify-center',
                        selected
                          ? 'scale-110 ring-4 ring-[#3B82F6]/50 border-[3px] border-[#1F2937] dark:border-white'
                          : 'border-2 border-black/15 opacity-85 hover:opacity-100',
                      ].join(' ')}
                    />
                  );
                })}
              </div>
            </div>
          </TactileCard>
        </form>
      </div>

      {/* Sticky Bottom Thumb-Zone */}
      <div className="pt-6 pb-2">
        <TactileButton
          type="submit"
          form="onboarding-form"
          variant="primary"
          size="lg"
          fullWidth
        >
          <span>Mulai Masuk</span>
          <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
        </TactileButton>
      </div>
    </div>
  );
}
