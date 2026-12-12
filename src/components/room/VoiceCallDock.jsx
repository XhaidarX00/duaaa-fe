import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Share2,
  Volume2,
  X,
} from 'lucide-react';
import Avatar from '../common/Avatar';

function formatDuration(totalSec = 0) {
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

/**
 * VoiceCallDock — Layout A (Top Call Dock / Collapsible Strip di bawah Header)
 * Auto-collapse di game padat (Color Match & Escape Room), tetap persisten lintas Lobby -> Game -> Recap.
 */
export default function VoiceCallDock({
  voiceState,
  me,
  partner,
  voiceCode = '',
  hasPartner = false,
  partnerOnline = true,
  autoCollapse = false,
  isLobby = false,
  onStartCall,
  onAcceptCall,
  onDismissIncoming,
  onToggleMute,
  onEndCall,
  onUnlockAudio,
  onCopyVoiceLink,
  onShareVoiceTelegram,
  onLeaveVoiceChannel,
}) {
  const [collapsed, setCollapsed] = useState(Boolean(autoCollapse));

  // Sinkronisasi auto-collapse saat berpindah ke/dari game padat
  useEffect(() => {
    setCollapsed(Boolean(autoCollapse));
  }, [autoCollapse]);

  const {
    status,
    isMuted,
    remoteMuted,
    localSpeaking,
    remoteSpeaking,
    durationSec,
    needsAudioUnlock,
    errorMessage,
  } = voiceState;

  // 1. IDLE: tampilkan kode voice (jika menunggu pasangan) atau tombol Telepon manual
  if (status === 'idle') {
    if (!hasPartner) {
      return (
        <div className="mx-5 mt-2 mb-1 px-3.5 py-2 rounded-[18px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#6B7280] dark:text-[#A1A1AA] truncate">
                Voice Call • <span className="font-mono text-[#3B82F6]">{voiceCode}</span>
              </p>
              <p className="text-[11px] font-semibold text-[#4B5563] dark:text-[#D4D4D8] truncate">
                Menunggu pasangan gabung...
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onCopyVoiceLink && (
              <button
                type="button"
                onClick={onCopyVoiceLink}
                aria-label="Salin link voice"
                className="w-9 h-9 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-[#374151] dark:text-[#E4E4E7] flex items-center justify-center active:translate-y-[1px]"
              >
                <Copy className="w-4 h-4" />
              </button>
            )}
            {onShareVoiceTelegram && (
              <button
                type="button"
                onClick={onShareVoiceTelegram}
                aria-label="Bagikan link voice ke Telegram"
                className="w-9 h-9 rounded-[12px] bg-[#3B82F6] border-2 border-[#2563EB] text-white flex items-center justify-center active:translate-y-[1px]"
              >
                <Share2 className="w-4 h-4" />
              </button>
            )}
            {onLeaveVoiceChannel && (
              <button
                type="button"
                onClick={onLeaveVoiceChannel}
                aria-label="Keluar ruang suara"
                className="w-9 h-9 rounded-[12px] bg-[#FEE2E2] dark:bg-[#451A1A] text-[#EF4444] flex items-center justify-center active:translate-y-[1px]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="mx-5 mt-2 mb-1 px-3.5 py-2 rounded-[18px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${partnerOnline ? 'bg-[#22C55E]' : 'bg-[#F59E0B]'}`}
          />
          <span className="text-xs font-bold text-[#4B5563] dark:text-[#D4D4D8] truncate">
            {!partnerOnline
              ? `${partner?.name || 'Pasangan'} sedang offline`
              : isLobby
              ? `Voice siap • ${partner?.name || 'Pasangan'}`
              : `Siap telepon ${partner?.name || 'Pasangan'}`}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onStartCall}
            disabled={!partnerOnline}
            className="min-h-[38px] px-3.5 rounded-full bg-[#22C55E] disabled:opacity-50 text-white border-2 border-[#16A34A] shadow-[0_3px_0_0_#15803D] active:translate-y-[2px] font-display font-bold text-xs flex items-center gap-1.5 shrink-0"
          >
            <PhoneCall className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span>Telepon</span>
          </button>
          {onLeaveVoiceChannel && (
            <button
              type="button"
              onClick={onLeaveVoiceChannel}
              aria-label="Keluar ruang suara"
              className="w-9 h-9 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-[#6B7280] dark:text-[#A1A1AA] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // 2. INCOMING (PARTNER BUTUH 1-TAP GESTURE UNTUK IZIN MIC / AUTOPLAY)
  if (status === 'incoming') {
    return (
      <div className="mx-5 mb-3 px-4 py-3 rounded-[20px] bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] dark:border-[#CA8A04] shadow-[0_5px_0_0_#D1D5DB] dark:shadow-[0_5px_0_0_#09090B] flex items-center justify-between gap-3 shrink-0 animate-card-pop">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#22C55E] text-white flex items-center justify-center shrink-0 animate-pulse">
            <PhoneCall className="w-5 h-5" strokeWidth={2.25} />
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-sm text-[#1F2937] dark:text-[#FEF9C3] truncate">
              {partner?.name || 'Pasanganmu'} mengajak bicara
            </p>
            <p className="text-[11px] font-bold text-[#92400E] dark:text-[#FDE68A]">
              Ketuk untuk aktifkan mikrofon
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onDismissIncoming}
            aria-label="Nanti saja"
            className="min-h-[44px] px-3 rounded-[14px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-xs font-bold text-[#6B7280] dark:text-[#A1A1AA]"
          >
            Nanti
          </button>
          <button
            type="button"
            onClick={onAcceptCall}
            className="min-h-[48px] px-4 rounded-[16px] bg-[#22C55E] text-white border-2 border-[#16A34A] shadow-[0_4px_0_0_#15803D] active:translate-y-[2px] font-display font-bold text-xs"
          >
            Aktifkan Suara
          </button>
        </div>
      </div>
    );
  }

  // 3. CONNECTING
  if (status === 'connecting') {
    return (
      <div className="mx-5 mb-3 px-4 py-2.5 rounded-[20px] bg-[#DBEAFE] dark:bg-[#1E3A8A]/40 border-2 border-[#3B82F6] flex items-center justify-between gap-3 shrink-0 animate-card-pop">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-3 h-3 rounded-full bg-[#3B82F6] animate-ping shrink-0" />
          <p className="font-display font-bold text-xs text-[#1E40AF] dark:text-[#BFDBFE] truncate">
            Menyambungkan suara dengan {partner?.name || 'pasanganmu'}...
          </p>
        </div>
        <button
          type="button"
          onClick={onEndCall}
          aria-label="Batalkan panggilan"
          className="min-h-[40px] px-3 rounded-[14px] bg-[#EF4444] text-white border-2 border-[#DC2626] font-display font-bold text-xs shrink-0"
        >
          Batal
        </button>
      </div>
    );
  }

  // 4. ENDED / ERROR: strip tipis "Sambung Lagi" tanpa keluar dari ruang suara
  if (status === 'ended' || status === 'error') {
    return (
      <div className="mx-5 mt-2 mb-1 px-3.5 py-2 rounded-[18px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] flex items-center justify-between gap-2 shrink-0 animate-card-pop">
        <div className="flex items-center gap-2 min-w-0">
          <PhoneOff
            className={`w-4 h-4 shrink-0 ${status === 'error' ? 'text-[#EF4444]' : 'text-[#6B7280] dark:text-[#A1A1AA]'}`}
            strokeWidth={2.25}
          />
          <p className="text-xs font-bold text-[#4B5563] dark:text-[#D4D4D8] truncate">
            {!hasPartner || !partnerOnline
              ? `${partner?.name || 'Pasangan'} sedang offline`
              : status === 'error' && errorMessage
              ? errorMessage
              : 'Panggilan selesai'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onStartCall}
            disabled={!hasPartner || !partnerOnline}
            className="min-h-[38px] px-3.5 rounded-full bg-[#22C55E] disabled:opacity-50 text-white border-2 border-[#16A34A] shadow-[0_3px_0_0_#15803D] active:translate-y-[2px] font-display font-bold text-xs flex items-center gap-1.5 shrink-0"
          >
            <PhoneCall className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span>Sambung Lagi</span>
          </button>
          {onLeaveVoiceChannel && (
            <button
              type="button"
              onClick={onLeaveVoiceChannel}
              aria-label="Keluar ruang suara"
              className="w-9 h-9 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-[#6B7280] dark:text-[#A1A1AA] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // 5. CONNECTED — MODE COLLAPSED (Strip tipis untuk Color Match & Escape Room)
  if (collapsed) {
    return (
      <div className="mx-5 mb-2.5 px-3 py-1.5 rounded-[18px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#22C55E]/70 dark:border-[#22C55E]/50 shadow-[0_4px_0_0_#D1D5DB] dark:shadow-[0_4px_0_0_#09090B] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="flex items-center gap-2 min-w-0 flex-1 text-left py-1"
        >
          <span
            className={[
              'w-2.5 h-2.5 rounded-full shrink-0 transition-transform',
              remoteSpeaking || localSpeaking
                ? 'bg-[#22C55E] scale-125 ring-4 ring-[#22C55E]/30'
                : 'bg-[#22C55E]',
            ].join(' ')}
          />
          <span className="font-display font-bold text-xs text-[#1F2937] dark:text-[#F4F4F5] truncate">
            {remoteSpeaking
              ? `${partner?.name || 'Pasangan'} bicara...`
              : remoteMuted
              ? `${partner?.name || 'Pasangan'} (Mute)`
              : partner?.name || 'Tersambung'}
          </span>
          <span className="font-mono font-bold text-xs text-[#6B7280] dark:text-[#A1A1AA] shrink-0">
            {formatDuration(durationSec)}
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {needsAudioUnlock && (
            <button
              type="button"
              onClick={onUnlockAudio}
              className="min-h-[40px] px-2.5 rounded-full bg-[#FEF3C7] border border-[#FACC15] text-[#92400E] text-[11px] font-bold flex items-center gap-1"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Dengar</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute mikrofon' : 'Mute mikrofon'}
            className={[
              'w-11 h-11 rounded-[14px] border-2 flex items-center justify-center transition-all active:translate-y-[2px]',
              isMuted
                ? 'bg-[#FEF3C7] dark:bg-[#3F361C] border-[#F59E0B] text-[#B45309] dark:text-[#FACC15]'
                : 'bg-[#FFFFFF] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#3F3F46] text-[#1F2937] dark:text-[#F4F4F5]',
            ].join(' ')}
          >
            {isMuted ? (
              <MicOff className="w-4 h-4" strokeWidth={2.25} />
            ) : (
              <Mic className="w-4 h-4" strokeWidth={2.25} />
            )}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Perluas kontrol panggilan"
            className="w-9 h-11 rounded-[12px] flex items-center justify-center text-[#6B7280] dark:text-[#A1A1AA] hover:bg-[#E5E7EB]/60 dark:hover:bg-[#3F3F46]"
          >
            <ChevronDown className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>
      </div>
    );
  }

  // 6. CONNECTED — MODE EXPANDED (Default Layout A)
  return (
    <div className="mx-5 mb-3 px-3.5 py-2.5 rounded-[20px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#22C55E]/75 dark:border-[#22C55E]/55 shadow-[0_5px_0_0_#D1D5DB] dark:shadow-[0_5px_0_0_#09090B] space-y-2 shrink-0 animate-card-pop">
      <div className="flex items-center justify-between gap-2">
        {/* Status Pasangan + Kamu */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative flex items-center -space-x-2 shrink-0">
            <div
              className={[
                'rounded-full transition-all',
                remoteSpeaking ? 'ring-[3px] ring-[#22C55E] ring-offset-2 ring-offset-[#F9FAFB] dark:ring-offset-[#27272A]' : '',
              ].join(' ')}
            >
              <Avatar name={partner?.name || 'P'} color={partner?.color || '#3B82F6'} size="sm" />
            </div>
            <div
              className={[
                'rounded-full transition-all',
                localSpeaking ? 'ring-[3px] ring-[#22C55E] ring-offset-2 ring-offset-[#F9FAFB] dark:ring-offset-[#27272A]' : '',
              ].join(' ')}
            >
              <Avatar name={me?.name || 'K'} color={me?.color || '#EF4444'} size="sm" />
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#22C55E] shrink-0" />
              <span className="font-mono font-bold text-xs text-[#16A34A] dark:text-[#4ADE80]">
                {formatDuration(durationSec)}
              </span>
              {remoteMuted && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#FEE2E2] dark:bg-[#451A1A] text-[10px] font-bold text-[#EF4444]">
                  {partner?.name || 'Pasangan'} mute
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-[#4B5563] dark:text-[#D4D4D8] truncate">
              {remoteSpeaking
                ? `${partner?.name || 'Pasangan'} sedang bicara...`
                : localSpeaking
                ? 'Suaramu terdengar'
                : isMuted
                ? 'Mikrofonmu dimatikan'
                : 'Tersambung berdua'}
            </p>
          </div>
        </div>

        {/* Kontrol Tactile >= 48px */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Aktifkan mikrofon' : 'Matikan mikrofon'}
            title={isMuted ? 'Unmute' : 'Mute'}
            className={[
              'w-12 h-12 rounded-[16px] border-2 flex items-center justify-center transition-all active:translate-y-[2px]',
              isMuted
                ? 'bg-[#FEF3C7] dark:bg-[#3F361C] border-[#F59E0B] text-[#B45309] dark:text-[#FACC15] shadow-[0_4px_0_0_#D97706]'
                : 'bg-[#FFFFFF] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#3F3F46] text-[#1F2937] dark:text-[#F4F4F5] shadow-[0_4px_0_0_#D1D5DB] dark:shadow-[0_4px_0_0_#09090B]',
            ].join(' ')}
          >
            {isMuted ? (
              <MicOff className="w-5 h-5" strokeWidth={2.25} />
            ) : (
              <Mic className="w-5 h-5" strokeWidth={2.25} />
            )}
          </button>

          <button
            type="button"
            onClick={onEndCall}
            aria-label="Akhiri panggilan"
            title="Akhiri panggilan untuk berdua"
            className="w-12 h-12 rounded-[16px] bg-[#EF4444] text-white border-2 border-[#DC2626] shadow-[0_4px_0_0_#B91C1C] active:translate-y-[2px] flex items-center justify-center"
          >
            <PhoneOff className="w-5 h-5" strokeWidth={2.25} />
          </button>

          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Kecilkan bar panggilan"
            className="w-8 h-12 rounded-[12px] flex items-center justify-center text-[#6B7280] dark:text-[#A1A1AA] hover:bg-[#E5E7EB]/60 dark:hover:bg-[#3F3F46]"
          >
            <ChevronUp className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {needsAudioUnlock && (
        <button
          type="button"
          onClick={onUnlockAudio}
          className="w-full min-h-[40px] rounded-[14px] bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] text-[#92400E] dark:text-[#FEF08A] font-display font-bold text-xs flex items-center justify-center gap-1.5"
        >
          <Volume2 className="w-4 h-4" strokeWidth={2.25} />
          <span>Ketuk di sini untuk mendengar suara pasanganmu</span>
        </button>
      )}
    </div>
  );
}
