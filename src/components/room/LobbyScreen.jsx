import React, { useState } from 'react';
import {
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  KeyRound,
  MessageCircle,
  Play,
  Plus,
  Smartphone,
  Sparkles,
  Timer,
  Trash2,
  Users,
} from 'lucide-react';
import { getGameById, getGamesCatalog } from '../../constants/games';
import { MOOD_OPTIONS } from '../../constants/theme';
import { buildShareUrl, buildTelegramShareLink } from '../../utils/roomCode';
import { openExternalUrl } from '../../services/telegramService';
import TopHeader from '../common/TopHeader';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';
import Avatar from '../common/Avatar';
import QuickInteractionBar from './QuickInteractionBar';
import GracePeriodBanner from '../common/GracePeriodBanner';

export default function LobbyScreen({
  roomState,
  myRole,
  isNight,
  isStartingGame = false,
  onToggleNight,
  onAction,
  onStartGame,
  onLeave,
  onCopyToast,
  onReact,
  onNudge,
  voiceDock = null,
}) {
  const [customInput, setCustomInput] = useState('');
  const [passName, setPassName] = useState('Pasangan');
  const [showPassInput, setShowPassInput] = useState(false);
  const [isGamePickerExpanded, setIsGamePickerExpanded] = useState(false);

  const isHost = myRole === 'host';
  const catalogGames = getGamesCatalog().filter((g) => g.isActive !== false);
  const selectedGame = getGameById(roomState.gameId);
  const partner = roomState.players.partner;
  const host = roomState.players.host;

  const otherRole = isHost ? 'partner' : 'host';
  const showGrace =
    roomState.mode === 'sync' &&
    Boolean(partner) &&
    roomState.presence?.[otherRole] === 'away';

  const usesSoftTimer = roomState.gameId === 'color-match' || roomState.gameId === 'iq-duel';
  const isEscapeRoom = roomState.gameId === 'escape-room';
  const supportsQuestionCount = roomState.gameId !== 'color-match' && !isEscapeRoom;
  const supportsAiDeck = ['know-me', 'honest-cards', 'truth-or-dare', 'love-match'].includes(
    roomState.gameId
  );
  const questionCount = [5, 10, 15, 20].includes(Number(roomState.questionCount))
    ? Number(roomState.questionCount)
    : 5;
  const QUESTION_COUNT_OPTIONS = [5, 10, 15, 20];
  const topicDescription = roomState.topicDescription || '';
  const TOPIC_PRESETS = ['LDR beda kota', 'Baru jadian', 'Kenangan & masa depan'];

  const handleCopyLink = async () => {
    const url = buildShareUrl(roomState.roomCode);
    try {
      await navigator.clipboard.writeText(url);
      onCopyToast(`Link bot room ${roomState.roomCode} disalin!`);
    } catch {
      onCopyToast(`Kode room: ${roomState.roomCode}`);
    }
  };

  const handleShareTelegram = () => {
    openExternalUrl(buildTelegramShareLink(roomState.roomCode, host.name), {
      telegramLink: true,
    });
  };

  const handleAddCustom = (e) => {
    e.preventDefault();
    const cleaned = customInput.trim();
    if (!cleaned) return;
    onAction({ type: 'ADD_CUSTOM_QUESTION', text: cleaned });
    setCustomInput('');
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <TopHeader
        showBack
        onBack={onLeave}
        subtitle={`Lobby • ROOM ${roomState.roomCode}`}
        title={selectedGame.shortTitle}
        isNight={isNight}
        onToggleNight={onToggleNight}
      />

      <GracePeriodBanner
        active={showGrace}
        partnerName={roomState.players[otherRole]?.name || 'Pasanganmu'}
        onLeaveRoom={onLeave}
      />

      {voiceDock}

      <QuickInteractionBar onReact={onReact} onNudge={onNudge} />

      <div className="flex-1 overflow-y-auto px-5 pb-12 space-y-5">
        {/* Kode Room 5 Huruf (sembunyikan bila sudah 2/2 di Ruang Berdua) */}
        {!(roomState.mode === 'sync' && partner) && (
          <TactileCard className="text-center space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                Kode Room 5 Huruf
              </p>
              <p className="font-mono font-bold text-[34px] tracking-[0.28em] text-[#3B82F6] mt-1 pl-2">
                {roomState.roomCode}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <TactileButton variant="neutral" size="sm" onClick={handleCopyLink}>
                <Copy className="w-4 h-4" strokeWidth={2.25} />
                <span>Salin Link</span>
              </TactileButton>
              <TactileButton
                variant="secondary"
                size="sm"
                onClick={handleShareTelegram}
              >
                <MessageCircle className="w-4 h-4" strokeWidth={2.25} />
                <span>Bagikan Telegram</span>
              </TactileButton>
            </div>
          </TactileCard>
        )}

        {/* Status 2 Pemain */}
        <TactileCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-[#EF4444]" strokeWidth={2.25} />
              <span>Pemain di Room ({partner ? '2/2' : '1/2'})</span>
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 text-[#1E40AF] dark:text-[#93C5FD]">
              {roomState.mode === 'bot'
                ? 'Partner Bot'
                : roomState.mode === 'pass'
                  ? '1 HP Bergantian'
                  : '2 Perangkat'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-3 flex items-center gap-2.5">
              <Avatar name={host.name} color={host.color} size="sm" />
              <div className="min-w-0">
                <p className="font-display font-bold text-sm truncate">{host.name}</p>
                <p className="text-[11px] font-bold text-[#22C55E]">Host • Siap</p>
              </div>
            </div>

            <div className="rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-dashed border-[#D1D5DB] dark:border-[#52525B] p-3 flex items-center gap-2.5">
              {partner ? (
                <>
                  <Avatar name={partner.name} color={partner.color} size="sm" />
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm truncate">{partner.name}</p>
                    <p className="text-[11px] font-bold text-[#22C55E]">Siap Main</p>
                  </div>
                </>
              ) : (
                <div className="min-w-0">
                  <p className="font-display font-semibold text-sm text-[#6B7280] dark:text-[#A1A1AA]">
                    Menunggu...
                  </p>
                  <p className="text-[11px] text-[#9CA3AF]">Kirim kode room</p>
                </div>
              )}
            </div>
          </div>

          {isHost && !(roomState.mode === 'sync' && partner) && (
            <div className="space-y-2.5 pt-1">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowPassInput(false);
                    onAction({ type: 'ENABLE_BOT_MODE' });
                  }}
                  className={[
                    'min-h-[48px] px-3 rounded-[16px] border-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-all',
                    roomState.mode === 'bot'
                      ? 'bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 border-[#3B82F6] text-[#1E40AF] dark:text-[#BFDBFE]'
                      : 'bg-[#FFFFFF] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#3F3F46] text-[#374151] dark:text-[#D4D4D8]',
                  ].join(' ')}
                >
                  <Bot className="w-4 h-4 shrink-0" strokeWidth={2.25} />
                  <span>Partner Bot</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPassInput((v) => !v)}
                  className={[
                    'min-h-[48px] px-3 rounded-[16px] border-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-all',
                    roomState.mode === 'pass'
                      ? 'bg-[#FEF3C7] dark:bg-[#3F361C] border-[#FACC15] text-[#92400E] dark:text-[#FEF08A]'
                      : 'bg-[#FFFFFF] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#3F3F46] text-[#374151] dark:text-[#D4D4D8]',
                  ].join(' ')}
                >
                  <Smartphone className="w-4 h-4 shrink-0" strokeWidth={2.25} />
                  <span>Mode 1 HP</span>
                </button>
              </div>

              {showPassInput && (
                <div className="flex gap-2 pt-1 animate-card-pop">
                  <input
                    type="text"
                    maxLength={16}
                    value={passName}
                    onChange={(e) => setPassName(e.target.value)}
                    placeholder="Nama pasangan..."
                    className="flex-1 min-h-[48px] px-3.5 rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#9CA3AF] dark:border-[#52525B] text-sm font-semibold outline-none focus:border-[#3B82F6]"
                  />
                  <TactileButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      onAction({ type: 'ENABLE_PASS_MODE', partnerName: passName });
                      setShowPassInput(false);
                    }}
                  >
                    <Check className="w-4 h-4" strokeWidth={2.5} />
                    <span>Pakai</span>
                  </TactileButton>
                </div>
              )}
            </div>
          )}
        </TactileCard>

        {/* Pilih Game (Expand/Collapse agar ringkas di Lobby) */}
        <TactileCard className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base">
                Ganti Game ({catalogGames.length})
              </h2>
              {!isGamePickerExpanded && (
                <p className="text-xs font-semibold text-[#6B7280] dark:text-[#A1A1AA] truncate">
                  Terpilih: <span className="text-[#1F2937] dark:text-[#F4F4F5] font-bold">{selectedGame.shortTitle}</span> • {selectedGame.duration}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!isHost && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F3F4F6] dark:bg-[#18181B] text-[#6B7280] dark:text-[#A1A1AA]">
                  Diatur {host.name}
                </span>
              )}
              <button
                type="button"
                onClick={() => setIsGamePickerExpanded((prev) => !prev)}
                className="h-9 px-3 rounded-[12px] bg-[#F3F4F6] dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#3F3F46] text-xs font-bold text-[#1F2937] dark:text-[#F4F4F5] flex items-center gap-1"
              >
                <span>{isGamePickerExpanded ? 'Tutup' : 'Pilih'}</span>
                {isGamePickerExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {isGamePickerExpanded && (
            <div className="grid grid-cols-2 gap-2.5 max-h-[300px] overflow-y-auto pr-1 pt-1">
              {catalogGames.map((g) => {
                const active = roomState.gameId === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    disabled={!isHost}
                    onClick={() => {
                      onAction({ type: 'SET_GAME', gameId: g.id });
                      setIsGamePickerExpanded(false);
                    }}
                    className={[
                      'min-h-[48px] px-3 py-2 rounded-[16px] border-2 text-left transition-all',
                      active
                        ? 'bg-[#FEF3C7] dark:bg-[#3F361C] border-[#FACC15] text-[#1F2937] dark:text-[#FEF08A]'
                        : 'bg-[#FFFFFF] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#3F3F46] text-[#4B5563] dark:text-[#D4D4D8]',
                      !isHost ? 'cursor-default' : '',
                    ].join(' ')}
                  >
                    <p className="font-display font-bold text-sm truncate">{g.shortTitle}</p>
                    <p className="text-[11px] opacity-80">{g.duration}</p>
                  </button>
                );
              })}
            </div>
          )}
        </TactileCard>

        {/* Pengaturan Spesifik Game */}
        {usesSoftTimer && (
          <TactileCard className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Timer className="w-5 h-5 text-[#3B82F6] shrink-0" strokeWidth={2.25} />
              <div>
                <p className="font-display font-bold text-sm">
                  Soft Timer {roomState.gameId === 'iq-duel' ? '15 Detik' : '10 Detik'}
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                  {isHost ? 'Bisa dimatikan biar lebih santai' : `Diatur oleh ${host.name}`}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={!isHost}
              onClick={() => onAction({ type: 'TOGGLE_SOFT_TIMER' })}
              className={[
                'min-h-[44px] px-4 rounded-full font-display font-bold text-xs border-2 transition-colors',
                roomState.softTimerEnabled
                  ? 'bg-[#22C55E] text-white border-[#16A34A]'
                  : 'bg-[#E5E7EB] dark:bg-[#3F3F46] text-[#4B5563] dark:text-[#D4D4D8] border-transparent',
              ].join(' ')}
            >
              {roomState.softTimerEnabled ? 'AKTIF' : 'MATI'}
            </button>
          </TactileCard>
        )}

        {isEscapeRoom ? (
          <TactileCard highlight className="flex items-start gap-3">
            <KeyRound className="w-5 h-5 text-[#92400E] dark:text-[#FACC15] shrink-0 mt-0.5" strokeWidth={2.25} />
            <div>
              <p className="font-display font-bold text-sm text-[#1F2937] dark:text-[#FEF9C3]">
                Misi Co-op: Kafe Kenangan (4 Pintu)
              </p>
              <p className="text-xs text-[#78350F] dark:text-[#FDE68A]/90 mt-0.5 leading-relaxed">
                Layar kamu dan pasanganmu akan mendapat petunjuk yang berbeda. Saling bacakan petunjuknya untuk membuka setiap gembok!
              </p>
            </div>
          </TactileCard>
        ) : (
          <>
            {supportsQuestionCount && (
              <TactileCard className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-base">Jumlah Pertanyaan</h2>
                  {!isHost && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F3F4F6] dark:bg-[#18181B] text-[#6B7280] dark:text-[#A1A1AA]">
                      Diatur {host.name}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {QUESTION_COUNT_OPTIONS.map((cnt) => {
                    const active = questionCount === cnt;
                    return (
                      <button
                        key={cnt}
                        type="button"
                        disabled={!isHost}
                        onClick={() => onAction({ type: 'SET_QUESTION_COUNT', count: cnt })}
                        className={[
                          'min-h-[46px] px-2 rounded-[16px] border-2 font-display font-bold text-xs transition-all',
                          active
                            ? 'bg-[#3B82F6] text-white border-[#2563EB]'
                            : 'bg-[#FFFFFF] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#3F3F46] text-[#374151] dark:text-[#D4D4D8]',
                        ].join(' ')}
                      >
                        {cnt} Soal
                      </button>
                    );
                  })}
                </div>
              </TactileCard>
            )}

            {/* {supportsQuestionCount && !supportsAiDeck && (
              <TactileCard className="flex items-start gap-3 bg-[#F9FAFB] dark:bg-[#27272A]">
                <Database className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" strokeWidth={2.25} />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display font-bold text-sm text-[#1F2937] dark:text-[#F4F4F5]">
                      Bank Soal Bawaan
                    </p>
                    <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] dark:bg-[#064E3B]/50 border border-[#6EE7B7] dark:border-[#047857] text-[10px] font-bold text-[#047857] dark:text-[#6EE7B7]">
                      Tanpa AI / LLM
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                    Game ini sudah memiliki bank soal sendiri sehingga tidak mendukung input deskripsi AI. Fitur deskripsi AI/LLM hanya tersedia untuk <span className="font-bold">Know Me</span>, <span className="font-bold">Honest Cards</span>, <span className="font-bold">Truth or Dare</span>, dan <span className="font-bold">Love Match</span>.
                  </p>
                </div>
              </TactileCard>
            )} */}

            {supportsAiDeck && (
              <TactileCard className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#D97706] dark:text-[#FACC15] shrink-0" strokeWidth={2.25} />
                    <h2 className="font-display font-bold text-base">
                      Tema / Deskripsi Pertanyaan (Opsional)
                    </h2>
                  </div>
                  {!isHost && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F3F4F6] dark:bg-[#18181B] text-[#6B7280] dark:text-[#A1A1AA]">
                      Diatur {host.name}
                    </span>
                  )}
                </div>

                <textarea
                  rows={2}
                  maxLength={200}
                  disabled={!isHost}
                  value={topicDescription}
                  onChange={(e) =>
                    onAction({ type: 'SET_DESCRIPTION', description: e.target.value })
                  }
                  placeholder="Contoh: Kami lagi LDR Jakarta–Bandung dan kangen liburan bareng..."
                  className="w-full p-3.5 rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#9CA3AF] dark:border-[#52525B] text-sm font-semibold outline-none focus:border-[#3B82F6] resize-none disabled:opacity-75"
                />

                <div className="flex flex-wrap gap-1.5">
                  {TOPIC_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={!isHost}
                      onClick={() =>
                        onAction({ type: 'SET_DESCRIPTION', description: preset })
                      }
                      className="px-3 py-1 rounded-full bg-[#FEF9C3] dark:bg-[#422006] border border-[#FDE047] dark:border-[#854D0E] text-[11px] font-bold text-[#92400E] dark:text-[#FEF08A] hover:opacity-90 disabled:opacity-60"
                    >
                      + {preset}
                    </button>
                  ))}
                  {topicDescription.trim() && isHost && (
                    <button
                      type="button"
                      onClick={() => onAction({ type: 'SET_DESCRIPTION', description: '' })}
                      className="px-3 py-1 rounded-full bg-[#F3F4F6] dark:bg-[#27272A] text-[11px] font-bold text-[#6B7280] dark:text-[#A1A1AA]"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <p className="text-[11px] leading-relaxed text-[#6B7280] dark:text-[#A1A1AA]">
                  Kosongkan untuk memakai bank soal pilihan. Jika kamu menuliskan cerita atau tema kalian di sini, AI akan merangkai pertanyaan yang lebih personal dan reflektif sesuai deskripsimu.
                </p>
              </TactileCard>
            )}

            {!usesSoftTimer && (
              <>
                <TactileCard className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display font-bold text-base">Mood Dek Pertanyaan</h2>
                    {!isHost && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F3F4F6] dark:bg-[#18181B] text-[#6B7280] dark:text-[#A1A1AA]">
                        Diatur {host.name}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {MOOD_OPTIONS.map((m) => {
                      const active = roomState.mood === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={!isHost}
                          onClick={() => onAction({ type: 'SET_MOOD', mood: m.id })}
                          className={[
                            'min-h-[48px] px-2 rounded-[16px] border-2 font-display font-semibold text-xs transition-all',
                            active
                              ? 'bg-[#3B82F6] text-white border-[#2563EB]'
                              : 'bg-[#FFFFFF] dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#3F3F46] text-[#374151] dark:text-[#D4D4D8]',
                          ].join(' ')}
                        >
                          {m.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </TactileCard>

                {/* Custom Question */}
                <TactileCard className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display font-bold text-base">
                        Tambah Pertanyaan Sendiri
                      </h2>
                      <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                        Kartu buatan kalian memakai jawaban teks bebas dan tampil bersamaan sebelum lanjut
                      </p>
                    </div>
                    <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-[#DBEAFE] dark:bg-[#1E3A8A]/60 text-[11px] font-bold text-[#1E40AF] dark:text-[#93C5FD]">
                      Teks Bebas
                    </span>
                  </div>

                  <form onSubmit={handleAddCustom} className="flex gap-2">
                    <input
                      type="text"
                      maxLength={120}
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      placeholder="Tulis pertanyaan atau tantangan..."
                      className="flex-1 min-h-[48px] px-3.5 rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#9CA3AF] dark:border-[#52525B] text-sm font-semibold outline-none focus:border-[#3B82F6]"
                    />
                    <TactileButton type="submit" variant="secondary" size="sm" className="px-4">
                      <Plus className="w-4 h-4" strokeWidth={2.5} />
                    </TactileButton>
                  </form>

                  {roomState.customQuestions.length > 0 && (
                    <ul className="space-y-2 pt-1">
                      {roomState.customQuestions.map((q) => (
                        <li
                          key={q.id}
                          className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[14px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#3F3F46]"
                        >
                          <span className="text-xs font-semibold text-[#374151] dark:text-[#E4E4E7] leading-snug">
                            {q.text}
                          </span>
                          <button
                            type="button"
                            aria-label="Hapus pertanyaan"
                            onClick={() => onAction({ type: 'REMOVE_CUSTOM_QUESTION', id: q.id })}
                            className="w-9 h-9 rounded-full flex items-center justify-center text-[#EF4444] hover:bg-[#FEE2E2] dark:hover:bg-[#451A1A] shrink-0"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={2.25} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </TactileCard>
              </>
            )}
          </>
        )}

        {/* Tombol Mulai Main — ruang napas bawah yang lega */}
        <div className="pt-4 pb-3">
          {isHost ? (
            <TactileButton
              variant="primary"
              size="lg"
              fullWidth
              disabled={!partner || isStartingGame}
              onClick={() => (onStartGame ? onStartGame() : onAction({ type: 'START_GAME' }))}
            >
              <Play className="w-5 h-5 fill-current" strokeWidth={2.25} />
              <span>
                {!partner
                  ? 'Menunggu Pasangan Masuk...'
                  : isStartingGame
                    ? supportsAiDeck && topicDescription.trim()
                      ? 'Merangkai Soal AI...'
                      : 'Menyiapkan Soal...'
                    : 'Mulai Main Sekarang'}
              </span>
            </TactileButton>
          ) : (
            <div className="rounded-[20px] bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] px-4 py-4 text-center">
              <p className="font-display font-bold text-sm text-[#92400E] dark:text-[#FEF08A]">
                Menunggu {host.name} menekan tombol mulai...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
