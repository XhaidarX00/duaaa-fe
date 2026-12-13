import React from 'react';
import { Calendar, ChevronRight, Clock, Headphones, Heart, Inbox } from 'lucide-react';
import TopHeader from '../common/TopHeader';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';

export default function HistoryTab({
  history,
  streakCount,
  isNight,
  onToggleNight,
  onOpenRecap,
  onGoToGames,
  headerRightSlot = null,
}) {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <TopHeader
        subtitle="7 Hari Terakhir"
        title="Riwayat Kencan"
        streakCount={streakCount}
        isNight={isNight}
        onToggleNight={onToggleNight}
        rightSlot={headerRightSlot}
      />

      <div className="flex-1 overflow-y-auto px-5 pt-2 pb-8 space-y-4">
        {history.length === 0 ? (
          <TactileCard className="py-10 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] flex items-center justify-center text-[#B45309] dark:text-[#FACC15]">
              <Inbox className="w-8 h-8" strokeWidth={2.25} />
            </div>
            <div className="space-y-1">
              <h2 className="font-display font-bold text-xl text-[#1F2937] dark:text-[#F4F4F5]">
                Belum Ada Riwayat
              </h2>
              <p className="text-sm text-[#6B7280] dark:text-[#A1A1AA] max-w-[260px] mx-auto">
                Selesaikan satu game bareng pasanganmu untuk menyimpan Date Recap & mulai streak harian!
              </p>
            </div>
            <div className="pt-2">
              <TactileButton variant="primary" size="md" onClick={onGoToGames}>
                <span>Pilih Game Pertama</span>
              </TactileButton>
            </div>
          </TactileCard>
        ) : (
          history.map((item) => {
            const isCurhat = item.gameId === 'curhat-ai';
            return (
              <TactileCard
                key={item.id}
                interactive
                onClick={() => onOpenRecap(item)}
                className="space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#6B7280] dark:text-[#A1A1AA]">
                      <Calendar className="w-3.5 h-3.5" strokeWidth={2.25} />
                      <span>{item.dateLabel}</span>
                      <span>•</span>
                      <span className="font-mono">
                        {isCurhat ? 'CURHAT AI' : item.roomCode}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-lg text-[#1F2937] dark:text-[#F4F4F5] mt-0.5 truncate">
                      {item.gameTitle}
                    </h3>
                    {isCurhat ? (
                      <p className="text-xs font-semibold text-[#3B82F6] dark:text-[#93C5FD] flex items-center gap-1.5 mt-0.5 truncate">
                        <Headphones className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {item.subMetric || (item.topicLabel ? `Topik: ${item.topicLabel}` : 'Topik: Curhat Bebas')}
                        </span>
                      </p>
                    ) : (
                      <p className="text-xs font-semibold text-[#6B7280] dark:text-[#A1A1AA] flex items-center gap-1 mt-0.5">
                        <Heart className="w-3.5 h-3.5 text-[#EF4444] fill-[#EF4444]" />
                        <span>
                          {item.hostName} &amp; {item.partnerName}
                        </span>
                      </p>
                    )}
                  </div>

                  <div
                    className={[
                      'px-3 py-1.5 rounded-[14px] border-2 text-right shrink-0',
                      isCurhat
                        ? 'bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 border-[#3B82F6]'
                        : 'bg-[#FEF3C7] dark:bg-[#3F361C] border-[#FACC15]',
                    ].join(' ')}
                  >
                    <p
                      className={[
                        'font-display font-bold text-base inline-flex items-center gap-1',
                        isCurhat
                          ? 'text-[#1D4ED8] dark:text-[#BFDBFE] font-mono'
                          : 'text-[#92400E] dark:text-[#FEF08A]',
                      ].join(' ')}
                    >
                      {isCurhat && <Clock className="w-3.5 h-3.5" />}
                      <span>{item.headlineMetric}</span>
                    </p>
                    {isCurhat && (
                      <p className="text-[10px] font-bold text-[#2563EB] dark:text-[#93C5FD]">
                        Durasi
                      </p>
                    )}
                  </div>
                </div>

                <p className="text-sm text-[#4B5563] dark:text-[#D4D4D8] line-clamp-2 italic">
                  &ldquo;{item.highlightMoment}&rdquo;
                </p>

                <div className="pt-1 flex items-center justify-between text-xs font-bold text-[#3B82F6]">
                  <span>Lihat Date Recap 9:16</span>
                  <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
                </div>
              </TactileCard>
            );
          })
        )}
      </div>
    </div>
  );
}
