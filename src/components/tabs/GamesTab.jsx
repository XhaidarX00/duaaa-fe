import React, { useMemo, useState } from 'react';
import {
  AlignLeft,
  Brain,
  Clock,
  Flag,
  Flame,
  FlaskConical,
  Heart,
  HeartHandshake,
  HelpCircle,
  Image,
  KeyRound,
  Laugh,
  Layers,
  Lightbulb,
  MapPin,
  Mic2,
  Music,
  Palette,
  Play,
  Puzzle,
  Search,
  Smile,
  Sparkles,
  SpellCheck,
  Type,
  Users,
  X,
} from 'lucide-react';
import { getGamesCatalog } from '../../constants/games';
import TopHeader from '../common/TopHeader';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';

const ICON_MAP = {
  HeartHandshake,
  Layers,
  Flame,
  Palette,
  Heart,
  Brain,
  KeyRound,
  Lightbulb,
  Laugh,
  Users,
  HelpCircle,
  SpellCheck,
  Flag,
  Image,
  MapPin,
  AlignLeft,
  Type,
  FlaskConical,
  Music,
  Mic2,
  Smile,
  Puzzle,
  Sparkles,
};

const CATEGORY_FILTERS = [
  { id: 'all', label: 'Semua' },
  { id: 'couple', label: 'Couple' },
  { id: 'quiz', label: 'Kuis & Tebak' },
  { id: 'visual', label: 'Visual & Audio' },
  { id: 'logic', label: 'Kata & Logika' },
];

export default function GamesTab({
  isNight,
  isRoomBusy = false,
  roomState = null,
  myRole = 'host',
  onToggleNight,
  streakCount,
  onSelectGame,
  onSuggestGame,
  gamesCatalog = null,
  headerRightSlot = null,
}) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const catalog = useMemo(() => {
    const base = Array.isArray(gamesCatalog) && gamesCatalog.length > 0 ? gamesCatalog : getGamesCatalog();
    return base.filter((g) => g.isActive !== false);
  }, [gamesCatalog]);

  const isPartnerInRoom = Boolean(roomState && myRole === 'partner');
  const hostName = roomState?.players?.host?.name || 'Host';

  const countByCategory = useMemo(() => {
    const counts = { all: catalog.length };
    CATEGORY_FILTERS.forEach((tab) => {
      if (tab.id !== 'all') {
        counts[tab.id] = catalog.filter((g) => (g.categoryType || 'couple') === tab.id).length;
      }
    });
    return counts;
  }, [catalog]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((g) => {
      const catMatch = selectedCategory === 'all' || (g.categoryType || 'couple') === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        String(g.title || '').toLowerCase().includes(q) ||
        String(g.subtitle || '').toLowerCase().includes(q) ||
        (g.badgeTags || []).some((t) => String(t).toLowerCase().includes(q))
      );
    });
  }, [catalog, selectedCategory, searchQuery]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <TopHeader
        subtitle="Katalog Lengkap"
        title="Pilih Game"
        streakCount={streakCount}
        isNight={isNight}
        onToggleNight={onToggleNight}
        rightSlot={headerRightSlot}
      />

      {/* Search Bar & Filter Kategori */}
      <div className="px-5 pt-1 pb-3 shrink-0 space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari game (misal: tebak gambar, family 100, lagu)..."
            className="w-full h-11 pl-10 pr-9 rounded-[14px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-sm font-semibold text-[#1F2937] dark:text-[#F4F4F5] focus:outline-none focus:border-[#3B82F6]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-[#6B7280] hover:bg-[#E5E7EB] dark:hover:bg-[#3F3F46]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {CATEGORY_FILTERS.map((chip) => {
            const active = selectedCategory === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setSelectedCategory(chip.id)}
                className={[
                  'min-h-[40px] px-3.5 rounded-full font-sans font-bold text-xs whitespace-nowrap transition-all border-2 shrink-0 flex items-center gap-1.5',
                  active
                    ? 'bg-[#3B82F6] text-white border-[#2563EB] shadow-[0_3px_0_0_#1D4ED8]'
                    : 'bg-[#F3F4F6] dark:bg-[#27272A] text-[#1F2937] dark:text-[#E4E4E7] border-[#E5E7EB] dark:border-[#3F3F46] hover:bg-[#E5E7EB] dark:hover:bg-[#3F3F46]',
                ].join(' ')}
              >
                <span>{chip.label}</span>
                <span
                  className={[
                    'px-1.5 py-0.5 rounded-full text-[11px] font-bold',
                    active
                      ? 'bg-white/25 text-white'
                      : 'bg-[#E5E7EB] dark:bg-[#3F3F46] text-[#4B5563] dark:text-[#D4D4D8]',
                  ].join(' ')}
                >
                  {countByCategory[chip.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-xs font-semibold text-[#6B7280] dark:text-[#A1A1AA]">
          Menampilkan {filteredGames.length} game siap dimainkan (berdua atau solo)
        </p>

        {roomState && (
          <div className="rounded-[14px] bg-[#DBEAFE] dark:bg-[#1E3A8A]/40 border border-[#93C5FD] dark:border-[#1D4ED8] px-3 py-2 text-xs font-bold text-[#1E40AF] dark:text-[#BFDBFE]">
            {isPartnerInRoom
              ? `Ruang ${roomState.roomCode} • ${hostName} yang memulai game, atau usulkan pilihanmu!`
              : `Ruang ${roomState.roomCode} aktif • Pilih game untuk langsung buka Lobby berdua!`}
          </div>
        )}
      </div>

      {/* Daftar Kartu Game */}
      <div className="flex-1 overflow-y-auto px-5 pb-8 space-y-4">
        {filteredGames.length === 0 ? (
          <TactileCard className="text-center py-8 space-y-2">
            <p className="font-display font-bold text-base text-[#1F2937] dark:text-[#F4F4F5]">
              Game tidak ditemukan
            </p>
            <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
              Coba kata kunci lain atau pilih kategori "Semua".
            </p>
          </TactileCard>
        ) : (
          filteredGames.map((game) => {
            const Icon = ICON_MAP[game.iconName] || Sparkles;
            const isPrimary = game.accent === 'primary';
            const preferredMood = game.defaultMood || 'santai';

            return (
              <TactileCard
                key={`${selectedCategory}-${game.id}`}
                className="space-y-4 animate-card-pop"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={[
                      'w-12 h-12 rounded-[18px] border-2 flex items-center justify-center shrink-0',
                      isPrimary
                        ? 'bg-[#FEE2E2] dark:bg-[#451A1A] border-[#FCA5A5] dark:border-[#991B1B] text-[#EF4444]'
                        : 'bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 border-[#93C5FD] dark:border-[#1D4ED8] text-[#3B82F6]',
                    ].join(' ')}
                  >
                    <Icon className="w-6 h-6" strokeWidth={2.25} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2 className="font-display font-bold text-lg leading-snug text-[#1F2937] dark:text-[#F4F4F5]">
                      {game.title}
                    </h2>
                    <p className="text-sm text-[#6B7280] dark:text-[#A1A1AA] mt-1 leading-relaxed">
                      {game.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#3F3F46] text-xs font-bold text-[#4B5563] dark:text-[#D4D4D8]">
                    <Clock className="w-3.5 h-3.5" strokeWidth={2.25} />
                    {game.duration}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#3F3F46] text-xs font-bold text-[#4B5563] dark:text-[#D4D4D8]">
                    {game.modeLabel}
                  </span>
                  {Number(game.questionCount) > 0 && (
                    <span className="px-2.5 py-1 rounded-full bg-[#ECFDF5] dark:bg-[#064E3B]/40 border border-[#6EE7B7] dark:border-[#047857] text-xs font-bold text-[#047857] dark:text-[#6EE7B7]">
                      {game.questionCount.toLocaleString('id-ID')} soal
                    </span>
                  )}
                  {(game.badgeTags || []).map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-full bg-[#FEF3C7] dark:bg-[#3F361C] text-xs font-bold text-[#92400E] dark:text-[#FEF08A]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <TactileButton
                  variant={isPrimary ? 'primary' : 'secondary'}
                  size="md"
                  fullWidth
                  disabled={isRoomBusy}
                  onClick={() => {
                    if (isPartnerInRoom) {
                      onSuggestGame?.(game.id, game.shortTitle || game.title);
                      return;
                    }
                    onSelectGame(game.id, preferredMood);
                  }}
                >
                  {isPartnerInRoom ? (
                    <>
                      <Sparkles className="w-4 h-4" strokeWidth={2.25} />
                      <span>Usulkan Game Ini</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" strokeWidth={2.25} />
                      <span>{roomState ? 'Buka Lobby Berdua' : 'Main Sekarang'}</span>
                    </>
                  )}
                </TactileButton>
              </TactileCard>
            );
          })
        )}
      </div>
    </div>
  );
}
