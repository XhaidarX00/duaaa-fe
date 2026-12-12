import React from 'react';
import { ExternalLink, Heart, Lock, Send } from 'lucide-react';
import { buildTelegramBotUrl, getTelegramBotUsername } from '../../services/telegramService';
import TactileCard from './TactileCard';
import TactileButton from './TactileButton';

export default function TelegramOnlyGate({ roomCode = '', isNight = false }) {
  const botUsername = getTelegramBotUsername();
  const botUrl = buildTelegramBotUrl(roomCode);

  const handleOpenTelegram = () => {
    if (!botUrl) return;
    window.location.href = botUrl;
  };

  return (
    <div
      className={[
        'min-h-[100dvh] w-full flex items-center justify-center p-5 transition-colors duration-200',
        isNight ? 'dark bg-[#09090B] text-[#F4F4F5]' : 'bg-[#F3F4F6] text-[#1F2937]',
      ].join(' ')}
    >
      <div className="w-full max-w-[400px] space-y-5">
        <TactileCard className="text-center space-y-5 py-7">
          <div className="w-16 h-16 mx-auto rounded-[22px] bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 border-2 border-[#3B82F6] flex items-center justify-center text-[#3B82F6] shadow-[0_5px_0_0_#1D4ED8]">
            <Send className="w-7 h-7" strokeWidth={2.25} />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] text-xs font-display font-bold text-[#92400E] dark:text-[#FEF08A]">
              <Heart className="w-3.5 h-3.5 text-[#EF4444] fill-[#EF4444]" />
              <span>DUAAN • Eksklusif Telegram</span>
            </div>

            <h1 className="font-display font-bold text-2xl leading-snug text-[#1F2937] dark:text-[#F4F4F5]">
              {roomCode
                ? `Gabung Room ${roomCode} di Telegram`
                : 'Buka Duaan Lewat Telegram'}
            </h1>

            <p className="text-sm text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
              {roomCode
                ? 'Kamu mendapat undangan main berdua! Tekan tombol di bawah untuk masuk lewat bot Telegram agar profil & streak-mu tersimpan aman.'
                : 'Duaan hanya bisa dimainkan melalui Telegram Mini App agar akun, riwayat kencan, dan streak berduamu selalu aman & tersinkronisasi.'}
            </p>
          </div>

          {roomCode && (
            <div className="rounded-[18px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] py-3 px-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                Kode Room Undangan
              </p>
              <p className="font-mono font-bold text-2xl tracking-[0.26em] text-[#3B82F6] mt-0.5 pl-2">
                {roomCode}
              </p>
            </div>
          )}

          {botUrl ? (
            <div className="space-y-2.5 pt-1">
              <TactileButton
                variant="secondary"
                size="lg"
                fullWidth
                onClick={handleOpenTelegram}
              >
                <Send className="w-5 h-5" strokeWidth={2.25} />
                <span>
                  {roomCode ? `Buka Room ${roomCode} di Telegram` : 'Buka di Telegram'}
                </span>
                <ExternalLink className="w-4 h-4 opacity-80" strokeWidth={2.25} />
              </TactileButton>

              <p className="text-xs font-semibold text-[#6B7280] dark:text-[#A1A1AA]">
                Bot resmi: <span className="font-mono font-bold">@{botUsername}</span>
              </p>
            </div>
          ) : (
            <div className="rounded-[16px] bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] p-3.5 text-xs font-bold text-[#92400E] dark:text-[#FEF08A] flex items-start gap-2 text-left">
              <Lock className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.25} />
              <span>
                Env <code className="font-mono">VITE_TG_BOT_USERNAME</code> belum diatur. Tambahkan username bot di Vercel lalu Redeploy.
              </span>
            </div>
          )}
        </TactileCard>
      </div>
    </div>
  );
}
