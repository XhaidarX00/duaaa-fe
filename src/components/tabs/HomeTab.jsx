import React, { useState } from 'react';
import {
  ArrowRight,
  Copy,
  KeyRound,
  LogOut,
  MessageCircle,
  Plus,
  Shuffle,
  Trophy,
  Users,
} from 'lucide-react';
import { getGreetingByTime } from '../../constants/theme';
import { GAMES_CATALOG } from '../../constants/games';
import { buildShareUrl, buildTelegramShareLink } from '../../utils/roomCode';
import { openExternalUrl } from '../../services/telegramService';
import TopHeader from '../common/TopHeader';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';
import Avatar from '../common/Avatar';

export default function HomeTab({
  profile,
  streak,
  isNight,
  isRoomBusy = false,
  roomState = null,
  myRole = 'host',
  onToggleNight,
  onCreateCoupleRoom,
  onJoinRoom,
  onQuickPlay,
  onSuggestGame,
  onLeaveRoom,
  onExitMiniApp,
  onCopyToast,
  headerRightSlot = null,
}) {
  const [roomInput, setRoomInput] = useState('');
  const [joinError, setJoinError] = useState('');
  const [quickGame] = useState(
    () => GAMES_CATALOG[Math.floor(Math.random() * GAMES_CATALOG.length)]
  );

  const greeting = getGreetingByTime();
  const host = roomState?.players?.host;
  const partner = roomState?.players?.partner;

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    const cleaned = roomInput.replace(/[^A-Za-z]/g, '').toUpperCase();
    if (cleaned.length !== 5) {
      setJoinError('Kode room harus 5 huruf ya (misal: KOPIN)');
      return;
    }
    setJoinError('');
    onJoinRoom(cleaned);
  };

  const handleCopyLink = async () => {
    if (!roomState?.roomCode) return;
    const url = buildShareUrl(roomState.roomCode);
    try {
      await navigator.clipboard.writeText(url);
      onCopyToast?.(`Link Ruang Berdua ${roomState.roomCode} disalin!`);
    } catch {
      onCopyToast?.(`Kode room: ${roomState.roomCode}`);
    }
  };

  const handleShareTelegram = () => {
    if (!roomState?.roomCode) return;
    openExternalUrl(
      buildTelegramShareLink(roomState.roomCode, host?.name || profile.name),
      { telegramLink: true }
    );
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <TopHeader
        subtitle={`${greeting}, siap main bareng?`}
        title={profile.name}
        streakCount={streak.count}
        isNight={isNight}
        onToggleNight={onToggleNight}
        rightSlot={
          <div className="flex items-center gap-2">
            {headerRightSlot}
            <Avatar name={profile.name} color={profile.color} size="sm" />
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto px-5 pt-2 pb-8 space-y-5">
        {/* Kartu Utama: Ruang Berdua (Form Buat/Gabung disembunyikan bila sudah masuk ruang) */}
        {roomState ? (
          <TactileCard className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Users className="w-5 h-5 text-[#EF4444] shrink-0" strokeWidth={2.25} />
                <div className="min-w-0">
                  <h2 className="font-display font-bold text-lg text-[#1F2937] dark:text-[#F4F4F5] truncate">
                    Ruang Berdua
                  </h2>
                  <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                    Kode utama: <span className="font-mono font-bold text-[#3B82F6]">{roomState.roomCode}</span>
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 text-[#1E40AF] dark:text-[#93C5FD] shrink-0">
                {partner ? '2/2 Terhubung' : '1/2 Menunggu'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-3 flex items-center gap-2.5">
                <Avatar name={host?.name || profile.name} color={host?.color || profile.color} size="sm" />
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm truncate">{host?.name || profile.name}</p>
                  <p className="text-[11px] font-bold text-[#22C55E]">
                    {roomState.presence?.host === 'away' ? 'Offline' : 'Host • Online'}
                  </p>
                </div>
              </div>

              <div className="rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-dashed border-[#D1D5DB] dark:border-[#52525B] p-3 flex items-center gap-2.5">
                {partner ? (
                  <>
                    <Avatar name={partner.name} color={partner.color} size="sm" />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm truncate">{partner.name}</p>
                      <p className="text-[11px] font-bold text-[#22C55E]">
                        {roomState.presence?.partner === 'away' ? 'Offline' : 'Siap Main'}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="min-w-0">
                    <p className="font-display font-semibold text-sm text-[#6B7280] dark:text-[#A1A1AA]">
                      Menunggu...
                    </p>
                    <p className="text-[11px] text-[#9CA3AF]">Bagikan kode {roomState.roomCode}</p>
                  </div>
                )}
              </div>
            </div>

            {!partner && (
              <div className="grid grid-cols-2 gap-2.5">
                <TactileButton variant="neutral" size="sm" onClick={handleCopyLink}>
                  <Copy className="w-4 h-4" strokeWidth={2.25} />
                  <span>Salin Link</span>
                </TactileButton>
                <TactileButton variant="secondary" size="sm" onClick={handleShareTelegram}>
                  <MessageCircle className="w-4 h-4" strokeWidth={2.25} />
                  <span>Bagikan</span>
                </TactileButton>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <p className="text-xs font-semibold text-[#6B7280] dark:text-[#A1A1AA]">
                {myRole === 'partner' && partner
                  ? `Kamu bisa usulkan game atau tunggu ${host?.name || 'Host'} memulai.`
                  : 'Pilih game di bawah atau tab Game untuk main bareng!'}
              </p>
              <button
                type="button"
                onClick={onLeaveRoom}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[14px] bg-[#FEE2E2] dark:bg-[#451A1A] text-[#EF4444] font-display font-bold text-xs shrink-0 active:translate-y-[1px]"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>Keluar Ruang</span>
              </button>
            </div>
          </TactileCard>
        ) : (
          <TactileCard className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-xl text-[#1F2937] dark:text-[#F4F4F5]">
                  Ruang Berdua
                </h2>
                <p className="text-sm text-[#6B7280] dark:text-[#A1A1AA]">
                  Masukkan kode 5 huruf atau buat ruang baru
                </p>
              </div>
              <div className="w-11 h-11 rounded-[14px] bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 flex items-center justify-center text-[#3B82F6] shrink-0">
                <KeyRound className="w-5 h-5" strokeWidth={2.25} />
              </div>
            </div>

            <form onSubmit={handleJoinSubmit} className="space-y-3">
              <div className="flex items-stretch gap-2.5">
                <input
                  type="text"
                  maxLength={5}
                  placeholder="KOPIN"
                  value={roomInput}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^A-Za-z]/g, '').toUpperCase();
                    setRoomInput(val);
                    if (joinError) setJoinError('');
                  }}
                  className="flex-1 min-w-0 min-h-[52px] px-4 rounded-[20px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#9CA3AF] dark:border-[#52525B] focus:border-[#3B82F6] focus:ring-4 focus:ring-[#3B82F6]/35 outline-none font-mono font-bold text-xl tracking-[0.28em] text-center uppercase text-[#1F2937] dark:text-[#F4F4F5] placeholder:text-[#9CA3AF]/60"
                />
                <TactileButton
                  type="submit"
                  variant="secondary"
                  size="md"
                  disabled={isRoomBusy}
                  className="px-5 shrink-0"
                >
                  <span>Gabung</span>
                </TactileButton>
              </div>
              {joinError && (
                <p className="text-xs font-bold text-[#EF4444]">{joinError}</p>
              )}
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t-2 border-[#E5E7EB] dark:border-[#3F3F46]" />
              <span className="px-3 text-xs font-bold text-[#6B7280] dark:text-[#A1A1AA]">
                ATAU
              </span>
              <div className="flex-1 border-t-2 border-[#E5E7EB] dark:border-[#3F3F46]" />
            </div>

            <TactileButton
              variant="primary"
              size="lg"
              fullWidth
              disabled={isRoomBusy}
              onClick={() => onCreateCoupleRoom?.()}
            >
              <Plus className="w-5 h-5" strokeWidth={2.5} />
              <span>{isRoomBusy ? 'Menyiapkan Ruang...' : 'Buat Ruang Berdua'}</span>
            </TactileButton>
          </TactileCard>
        )}

        {/* Quick Play Card (Kontras aman di Light & Night Mode) */}
        <TactileCard highlight className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#92400E] dark:text-[#FDE68A]">
                <Shuffle className="w-3.5 h-3.5" strokeWidth={2.5} />
                Quick Play Rekomendasi
              </span>
              <h3 className="font-display font-bold text-lg text-[#1F2937] dark:text-[#FEF9C3] mt-0.5">
                {quickGame.title}
              </h3>
              <p className="text-sm text-[#78350F] dark:text-[#FDE68A]/90 mt-1">
                {quickGame.subtitle}
              </p>
            </div>
          </div>

          <TactileButton
            variant="neutral"
            size="sm"
            fullWidth
            disabled={isRoomBusy}
            onClick={() => {
              if (roomState && myRole === 'partner') {
                onSuggestGame?.(quickGame.id, quickGame.shortTitle || quickGame.title);
                return;
              }
              onQuickPlay(quickGame.id);
            }}
            className="bg-[#FFFFFF] dark:bg-[#27272A]"
          >
            <span>
              {roomState
                ? myRole === 'partner'
                  ? `Usulkan ke ${host?.name || 'Host'}`
                  : 'Mainkan Bareng Sekarang'
                : 'Langsung Buat Room'}
            </span>
            <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
          </TactileButton>
        </TactileCard>

        {/* Ringkasan Skor Berdua */}
        <TactileCard className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-[16px] bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] flex items-center justify-center text-[#B45309] dark:text-[#FACC15] shrink-0">
              <Trophy className="w-6 h-6" strokeWidth={2.25} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                Total Skor Berdua
              </p>
              <p className="font-display font-bold text-2xl text-[#1F2937] dark:text-[#F4F4F5]">
                {streak.totalScore} <span className="text-sm font-semibold text-[#6B7280] dark:text-[#A1A1AA]">poin</span>
              </p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs font-bold text-[#6B7280] dark:text-[#A1A1AA]">Streak</p>
            <p className="font-display font-bold text-lg text-[#EF4444]">
              {streak.count} hari
            </p>
          </div>
        </TactileCard>

        {onExitMiniApp && (
          <TactileButton
            variant="neutral"
            size="md"
            fullWidth
            onClick={onExitMiniApp}
            className="text-[#EF4444] dark:text-[#F87171] border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#2B1215]"
          >
            <LogOut className="w-4 h-4" strokeWidth={2.25} />
            <span>Keluar & Tutup Mini App</span>
          </TactileButton>
        )}
      </div>
    </div>
  );
}
