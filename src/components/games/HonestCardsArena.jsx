import React, { useRef, useState } from 'react';
import { ArrowRight, Layers, MessageSquareHeart } from 'lucide-react';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';
import Avatar from '../common/Avatar';

export default function HonestCardsArena({ game, players, activeRole, mode, onAction }) {
  const [note, setNote] = useState('');
  const [dragX, setDragX] = useState(0);
  const pointerStart = useRef(null);

  const turnPlayer = game.turnRole === 'host' ? players.host : players.partner;
  const isMyTurn = mode === 'pass' || mode === 'bot' || activeRole === game.turnRole;
  const currentCard = game.cards[game.cardIndex];

  const handleNext = () => {
    if (!isMyTurn) return;
    onAction({
      type: 'HC_NEXT_CARD',
      note: note.trim(),
      expectedCard: game.cardIndex,
    });
    setNote('');
    setDragX(0);
  };

  // Swipe horizontal dengan rasio cek agar tidak bentrok dengan scroll vertikal
  const onPointerDown = (e) => {
    if (!isMyTurn) return;
    pointerStart.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerMove = (e) => {
    if (!pointerStart.current) return;
    const dx = e.clientX - pointerStart.current.x;
    const dy = e.clientY - pointerStart.current.y;
    if (Math.abs(dx) > Math.abs(dy) * 1.4 && Math.abs(dx) > 12) {
      setDragX(Math.max(-90, Math.min(90, dx)));
    }
  };

  const onPointerUp = () => {
    if (!pointerStart.current) return;
    if (Math.abs(dragX) >= 70) {
      handleNext();
    } else {
      setDragX(0);
    }
    pointerStart.current = null;
  };

  return (
    <div className="flex-1 flex flex-col justify-between px-5 pt-1 gap-5">
      {/* Tumpukan Kartu Fisik */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Avatar name={turnPlayer?.name} color={turnPlayer?.color} size="sm" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                Giliran Menjawab
              </p>
              <p className="font-display font-bold text-base">{turnPlayer?.name}</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 text-xs font-bold text-[#1E40AF] dark:text-[#93C5FD]">
            <Layers className="w-3.5 h-3.5" strokeWidth={2.25} />
            <span>
              {game.cardIndex + 1} / {game.totalCards}
            </span>
          </span>
        </div>

        {/* Visual Stack Layer */}
        <div className="relative pt-2">
          <div className="absolute inset-x-4 top-0 h-full rounded-[24px] bg-[#E5E7EB] dark:bg-[#3F3F46] translate-y-2.5" />
          <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            style={{
              transform: `translateX(${dragX}px) rotate(${dragX * 0.06}deg)`,
              transition: pointerStart.current ? 'none' : 'transform 0.2s ease',
            }}
            className="relative rounded-[24px] bg-[#FEF3C7] dark:bg-[#3F361C] border-[3px] border-[#FACC15] dark:border-[#CA8A04] p-6 min-h-[250px] flex flex-col justify-between shadow-[0_8px_0_0_#D1D5DB] dark:shadow-[0_8px_0_0_#09090B] select-none touch-pan-y"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-[#92400E] dark:text-[#FEF08A]">
                <MessageSquareHeart className="w-5 h-5" strokeWidth={2.25} />
                <span className="font-display font-bold text-xs uppercase tracking-wider">
                  Honest Card #{game.cardIndex + 1}
                </span>
              </div>
              {(game.aiTexts || []).includes(currentCard) && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF9C3] dark:bg-[#422006] border border-[#FDE047] dark:border-[#854D0E] text-[11px] font-bold text-[#92400E] dark:text-[#FEF08A]">
                  ✨ AI Reflektif
                </span>
              )}
            </div>

            <p className="font-display font-bold text-[23px] leading-snug text-[#1F2937] dark:text-[#FEF9C3] my-4">
              {currentCard}
            </p>

            <p className="text-xs font-bold text-[#78350F] dark:text-[#FDE68A]/85">
              Ceritakan langsung lewat telepon/VC, atau tulis catatan singkat di bawah.
            </p>
          </div>
        </div>
      </div>

      {/* Thumb-Zone Controls */}
      <div className="space-y-3 pb-2">
        {isMyTurn ? (
          <>
            <input
              type="text"
              maxLength={140}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catatan momen singkat (opsional)..."
              className="w-full min-h-[50px] px-4 rounded-[20px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-sm font-semibold outline-none focus:border-[#3B82F6]"
            />
            <TactileButton variant="secondary" size="lg" fullWidth onClick={handleNext}>
              <span>
                {game.cardIndex + 1 >= game.totalCards
                  ? 'Selesai & Lihat Date Recap'
                  : 'Lanjut Giliran'}
              </span>
              <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
            </TactileButton>
          </>
        ) : (
          <TactileCard className="text-center py-4">
            <p className="font-display font-bold text-base">
              Dengarkan cerita {turnPlayer?.name} dulu ya!
            </p>
            <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] mt-1">
              Giliran otomatis berpindah setelah {turnPlayer?.name} tap Lanjut.
            </p>
          </TactileCard>
        )}
      </div>
    </div>
  );
}
