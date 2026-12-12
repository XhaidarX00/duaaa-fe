import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Heart, Hourglass, Send } from 'lucide-react';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';

export default function LoveMatchArena({ game, players, activeRole, onAction }) {
  const [textInput, setTextInput] = useState('');
  const card = game.cards[game.roundIndex];
  const isTextCard = card?.answerType === 'text';
  const myPick = game.picks[activeRole];
  const isReveal = game.phase === 'reveal';
  const latestHistory = isReveal ? game.history[game.history.length - 1] : null;
  const isMatch = isReveal && Boolean(latestHistory ? latestHistory.isMatch : game.picks.host === game.picks.partner);
  const completedRounds = game.history.length;
  const liveChemistry =
    completedRounds > 0 ? Math.round((game.matches / completedRounds) * 100) : 0;

  useEffect(() => {
    setTextInput('');
  }, [game.roundIndex]);

  const handleSubmitText = (e) => {
    e.preventDefault();
    const cleaned = textInput.trim();
    if (!cleaned) return;
    onAction({
      type: 'LM_SUBMIT_PICK',
      textAnswer: cleaned,
      expectedRound: game.roundIndex,
      actorRole: activeRole,
    });
  };

  return (
    <div className="flex flex-col px-5 pt-1 gap-4">
      {/* Kartu Dilema */}
      <div className="space-y-4">
        <TactileCard highlight className="space-y-3 animate-card-pop">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF] dark:bg-[#18181B] text-xs font-bold text-[#92400E] dark:text-[#FEF08A]">
                <Heart className="w-3.5 h-3.5 text-[#EF4444] fill-[#EF4444]" strokeWidth={2.25} />
                <span>{isTextCard ? 'Pertanyaan Khusus' : 'Pilih Ini atau Itu'}</span>
              </span>
              {card?.isAI && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF9C3] dark:bg-[#422006] border border-[#FDE047] dark:border-[#854D0E] text-[11px] font-bold text-[#92400E] dark:text-[#FEF08A]">
                  ✨ AI Reflektif
                </span>
              )}
              {isTextCard && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#DBEAFE] dark:bg-[#1E3A8A]/60 text-[11px] font-bold text-[#1E40AF] dark:text-[#93C5FD]">
                  Teks Bebas
                </span>
              )}
            </div>
            <span className="font-mono font-bold text-xs text-[#92400E] dark:text-[#FEF08A]">
              Klop: {completedRounds > 0 ? `${liveChemistry}%` : `${game.matches}/${game.totalRounds}`}
            </span>
          </div>

          <h2 className="font-display font-bold text-[22px] leading-snug text-[#1F2937] dark:text-[#FEF9C3]">
            {card.prompt}
          </h2>
        </TactileCard>

        {isReveal && (
          <TactileCard className="space-y-3 animate-card-pop">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={`w-6 h-6 shrink-0 ${isMatch ? 'text-[#22C55E]' : 'text-[#F59E0B]'}`}
                strokeWidth={2.25}
              />
              <p className="font-display font-bold text-lg">
                {isMatch
                  ? 'Klop banget! Satu frekuensi nih!'
                  : 'Beda pilihan, tapi justru saling melengkapi!'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-3">
                <p className="text-[11px] font-bold text-[#6B7280] dark:text-[#A1A1AA]">
                  {players.host.name}
                </p>
                <p className="font-bold text-sm mt-1 break-words">
                  {isTextCard
                    ? game.picks.host
                    : game.picks.host === 'A'
                    ? card.optionA
                    : card.optionB}
                </p>
              </div>
              <div className="rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-3">
                <p className="text-[11px] font-bold text-[#6B7280] dark:text-[#A1A1AA]">
                  {players.partner?.name}
                </p>
                <p className="font-bold text-sm mt-1 break-words">
                  {isTextCard
                    ? game.picks.partner
                    : game.picks.partner === 'A'
                    ? card.optionA
                    : card.optionB}
                </p>
              </div>
            </div>

            {isTextCard && !isMatch && !game.manualMatchAwarded && (
              <TactileButton
                variant="success"
                size="sm"
                fullWidth
                onClick={() => onAction({ type: 'LM_MARK_CUSTOM_MATCH' })}
              >
                <CheckCircle2 className="w-4 h-4" strokeWidth={2.25} />
                <span>Jawaban Kita Sehati! (+1 Poin)</span>
              </TactileButton>
            )}
          </TactileCard>
        )}
      </div>

      {/* Thumb-Zone Controls */}
      <div className="space-y-3 pb-2">
        {!isReveal ? (
          myPick !== null ? (
            <div className="rounded-[20px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-5 text-center space-y-2">
              <Hourglass className="w-6 h-6 mx-auto text-[#3B82F6]" strokeWidth={2.25} />
              <p className="font-display font-bold text-base">
                {isTextCard
                  ? 'Jawaban terkunci! Menunggu pasanganmu...'
                  : 'Pilihanmu terkunci! Menunggu pasanganmu...'}
              </p>
              <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                {isTextCard ? 'Jawabanmu' : 'Kamu memilih'}: &ldquo;
                {isTextCard ? myPick : myPick === 'A' ? card.optionA : card.optionB}&rdquo;
              </p>
            </div>
          ) : isTextCard ? (
            <form onSubmit={handleSubmitText} className="space-y-2.5">
              <textarea
                rows={3}
                maxLength={160}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Tulis jawabanmu untuk pertanyaan ini..."
                className="w-full p-4 rounded-[20px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-sm font-semibold outline-none focus:border-[#3B82F6] resize-none"
              />
              <TactileButton
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={!textInput.trim()}
              >
                <Send className="w-4 h-4" strokeWidth={2.25} />
                <span>Kunci Jawaban</span>
              </TactileButton>
            </form>
          ) : (
            <div className="space-y-3">
              <TactileButton
                variant="secondary"
                size="lg"
                fullWidth
                onClick={() =>
                  onAction({
                    type: 'LM_SUBMIT_PICK',
                    pick: 'A',
                    expectedRound: game.roundIndex,
                    actorRole: activeRole,
                  })
                }
                className="min-h-[72px] py-3 px-5 justify-start text-left"
              >
                <span className="w-8 h-8 rounded-full bg-white/25 font-display font-bold text-sm flex items-center justify-center shrink-0">
                  A
                </span>
                <span className="font-sans font-bold text-sm leading-snug">{card.optionA}</span>
              </TactileButton>

              <TactileButton
                variant="primary"
                size="lg"
                fullWidth
                onClick={() =>
                  onAction({
                    type: 'LM_SUBMIT_PICK',
                    pick: 'B',
                    expectedRound: game.roundIndex,
                    actorRole: activeRole,
                  })
                }
                className="min-h-[72px] py-3 px-5 justify-start text-left"
              >
                <span className="w-8 h-8 rounded-full bg-white/25 font-display font-bold text-sm flex items-center justify-center shrink-0">
                  B
                </span>
                <span className="font-sans font-bold text-sm leading-snug">{card.optionB}</span>
              </TactileButton>
            </div>
          )
        ) : (
          <TactileButton
            variant="primary"
            size="lg"
            fullWidth
            onClick={() =>
              onAction({ type: 'LM_NEXT_ROUND', expectedRound: game.roundIndex })
            }
          >
            <span>
              {game.roundIndex + 1 >= game.totalRounds
                ? 'Lihat Date Recap'
                : 'Lanjut Ronde Berikutnya'}
            </span>
            <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
          </TactileButton>
        )}
      </div>
    </div>
  );
}
