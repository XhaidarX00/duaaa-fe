import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, Hourglass, Send } from 'lucide-react';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';

export default function KnowMeArena({ game, players, activeRole, onAction }) {
  const [textInput, setTextInput] = useState('');
  const card = game.cards[game.roundIndex];
  const isTextCard = card?.answerType === 'text';
  const subjectName =
    game.subjectRole === 'host' ? players.host.name : players.partner?.name || 'Pasangan';
  const isSubject = activeRole === game.subjectRole;
  const myAnswer = game.answers[activeRole];
  const isReveal = game.phase === 'reveal';
  const latestHistory = isReveal ? game.history[game.history.length - 1] : null;
  const isMatch = isReveal && Boolean(latestHistory ? latestHistory.isMatch : game.answers.host === game.answers.partner);

  useEffect(() => {
    setTextInput('');
  }, [game.roundIndex]);

  const handleSubmitText = (e) => {
    e.preventDefault();
    const cleaned = textInput.trim();
    if (!cleaned) return;
    onAction({
      type: 'KM_SUBMIT_ANSWER',
      textAnswer: cleaned,
      expectedRound: game.roundIndex,
      actorRole: activeRole,
    });
  };

  return (
    <div className="flex flex-col px-5 pt-1 gap-4">
      {/* Area Kartu Pertanyaan */}
      <div className="space-y-4">
        <TactileCard highlight className="space-y-3 animate-card-pop">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF] dark:bg-[#18181B] text-xs font-bold text-[#92400E] dark:text-[#FEF08A]">
                <HelpCircle className="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>
                  {isSubject ? `Versi ${subjectName} (Kamu)` : `Tebak Jawaban ${subjectName}`}
                </span>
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
              Klop: {game.matches}
            </span>
          </div>

          <h2 className="font-display font-bold text-[22px] leading-snug text-[#1F2937] dark:text-[#FEF9C3]">
            {card.isCustom ? `Versi ${subjectName}: ${card.question}` : card.question}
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
                {isMatch ? 'Klop 100%! Kalian sehati banget!' : 'Hampir pas! Seru buat dibahas nih.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-3">
                <p className="text-[11px] font-bold text-[#6B7280] dark:text-[#A1A1AA]">
                  {players.host.name}
                </p>
                <p className="font-bold text-sm mt-0.5 break-words">
                  {isTextCard ? game.answers.host : card.options[game.answers.host]}
                </p>
              </div>
              <div className="rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-3">
                <p className="text-[11px] font-bold text-[#6B7280] dark:text-[#A1A1AA]">
                  {players.partner?.name}
                </p>
                <p className="font-bold text-sm mt-0.5 break-words">
                  {isTextCard ? game.answers.partner : card.options[game.answers.partner]}
                </p>
              </div>
            </div>

            {isTextCard && !isMatch && !game.manualMatchAwarded && (
              <TactileButton
                variant="success"
                size="sm"
                fullWidth
                onClick={() => onAction({ type: 'KM_MARK_CUSTOM_MATCH' })}
              >
                <CheckCircle2 className="w-4 h-4" strokeWidth={2.25} />
                <span>Jawabannya Mirip / Klop! (+1 Poin)</span>
              </TactileButton>
            )}
          </TactileCard>
        )}
      </div>

      {/* Thumb-Zone Controls */}
      <div className="space-y-3 pb-2">
        {!isReveal ? (
          myAnswer !== null ? (
            <div className="rounded-[20px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-5 text-center space-y-2">
              <Hourglass className="w-6 h-6 mx-auto text-[#3B82F6]" strokeWidth={2.25} />
              <p className="font-display font-bold text-base">
                Jawaban terkunci! Menunggu pasanganmu...
              </p>
              <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                {isTextCard ? 'Jawabanmu' : 'Pilihanmu'}: &ldquo;
                {isTextCard ? myAnswer : card.options[myAnswer]}&rdquo;
              </p>
            </div>
          ) : isTextCard ? (
            <form onSubmit={handleSubmitText} className="space-y-2.5">
              <textarea
                rows={3}
                maxLength={160}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={
                  isSubject
                    ? 'Tulis jawaban versimu sendiri...'
                    : `Tebak jawaban ${subjectName}...`
                }
                className="w-full p-4 rounded-[20px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-sm font-semibold outline-none focus:border-[#3B82F6] resize-none"
              />
              <TactileButton
                type="submit"
                variant="secondary"
                size="lg"
                fullWidth
                disabled={!textInput.trim()}
              >
                <Send className="w-4 h-4" strokeWidth={2.25} />
                <span>Kunci Jawaban</span>
              </TactileButton>
            </form>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {card.options.map((opt, idx) => (
                <TactileButton
                  key={idx}
                  variant="neutral"
                  size="md"
                  fullWidth
                  onClick={() =>
                    onAction({
                      type: 'KM_SUBMIT_ANSWER',
                      optionIndex: idx,
                      expectedRound: game.roundIndex,
                      actorRole: activeRole,
                    })
                  }
                  className="justify-start text-left px-5"
                >
                  <span className="w-7 h-7 rounded-full bg-[#3B82F6] text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="font-sans font-bold text-sm leading-snug">{opt}</span>
                </TactileButton>
              ))}
            </div>
          )
        ) : (
          <TactileButton
            variant="primary"
            size="lg"
            fullWidth
            onClick={() =>
              onAction({ type: 'KM_NEXT_ROUND', expectedRound: game.roundIndex })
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
