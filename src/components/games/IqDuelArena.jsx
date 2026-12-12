import React, { useEffect, useState } from 'react';
import { ArrowRight, Brain, CheckCircle2, Hourglass, Timer, Zap } from 'lucide-react';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';
import Avatar from '../common/Avatar';

const ROUND_SECONDS = 15;

export default function IqDuelArena({ game, players, activeRole, onAction }) {
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);

  const q = game.questions[game.roundIndex];
  const myAnswer = game.answers[activeRole];
  const isReveal = game.phase === 'reveal';
  const latest = isReveal ? game.history[game.history.length - 1] : null;

  useEffect(() => {
    if (game.phase !== 'answering' || !game.softTimerEnabled || myAnswer !== null) {
      return undefined;
    }

    let remaining = ROUND_SECONDS;
    setSecondsLeft(remaining);
    const expectedRound = game.roundIndex;

    const timer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(timer);
        setSecondsLeft(0);
        onAction({
          type: 'IQ_SUBMIT_ANSWER',
          optionIndex: -1,
          fast: false,
          expectedRound,
          actorRole: activeRole,
        });
      } else {
        setSecondsLeft(remaining);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [game.phase, game.roundIndex, game.softTimerEnabled, myAnswer, activeRole, onAction]);

  const handlePick = (idx) => {
    const isFast = game.softTimerEnabled && secondsLeft >= ROUND_SECONDS - 6;
    onAction({
      type: 'IQ_SUBMIT_ANSWER',
      optionIndex: idx,
      fast: isFast,
      expectedRound: game.roundIndex,
      actorRole: activeRole,
    });
  };

  return (
    <div className="flex flex-col px-5 pt-1 gap-4">
      <div className="space-y-4">
        {/* Scoreboard 2 Pemain */}
        <div className="flex items-center justify-between rounded-[18px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Avatar name={players.host.name} color={players.host.color} size="sm" />
            <div>
              <p className="text-xs font-bold truncate max-w-[90px]">{players.host.name}</p>
              <p className="font-display font-bold text-sm text-[#EF4444]">
                {game.scores.host} pts
              </p>
            </div>
          </div>

          {game.softTimerEnabled && !isReveal && myAnswer === null ? (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FEF3C7] dark:bg-[#3F361C] border border-[#FACC15] font-mono font-bold text-xs text-[#92400E] dark:text-[#FEF08A]">
              <Timer className="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>{secondsLeft}d</span>
            </span>
          ) : (
            <span className="font-display font-bold text-xs px-2.5 py-1 rounded-full bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 text-[#1E40AF] dark:text-[#93C5FD]">
              VS
            </span>
          )}

          <div className="flex items-center gap-2 text-right">
            <div>
              <p className="text-xs font-bold truncate max-w-[90px]">{players.partner?.name}</p>
              <p className="font-display font-bold text-sm text-[#3B82F6]">
                {game.scores.partner} pts
              </p>
            </div>
            <Avatar name={players.partner?.name} color={players.partner?.color} size="sm" />
          </div>
        </div>

        {/* Kartu Pertanyaan */}
        <TactileCard highlight className="space-y-2.5 animate-card-pop">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF] dark:bg-[#18181B] text-xs font-bold text-[#92400E] dark:text-[#FEF08A]">
                <Brain className="w-3.5 h-3.5 text-[#3B82F6]" strokeWidth={2.25} />
                <span>{q.category}</span>
              </span>
              {q.isAI && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF9C3] dark:bg-[#422006] border border-[#FDE047] dark:border-[#854D0E] text-[11px] font-bold text-[#92400E] dark:text-[#FEF08A]">
                  ✨ AI Reflektif
                </span>
              )}
            </div>
            {game.softTimerEnabled && !isReveal && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#92400E] dark:text-[#FEF08A]">
                <Zap className="w-3.5 h-3.5" />
                Bonus cepat +5
              </span>
            )}
          </div>

          <h2 className="font-display font-bold text-[20px] leading-snug text-[#1F2937] dark:text-[#FEF9C3]">
            {q.question}
          </h2>
        </TactileCard>

        {isReveal && latest && (
          <TactileCard className="space-y-3 animate-card-pop">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0 mt-0.5" strokeWidth={2.25} />
              <div>
                <p className="font-display font-bold text-base">
                  Jawaban tepat: {q.options[q.correctIndex]}
                </p>
                <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] mt-0.5 leading-relaxed">
                  {q.explanation}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[14px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#3F3F46] p-2.5">
                <p className="text-[11px] font-bold text-[#6B7280] dark:text-[#A1A1AA] truncate">
                  {players.host.name}
                </p>
                <p className={`font-display font-bold text-sm mt-0.5 ${latest.hostCorrect ? 'text-[#22C55E]' : 'text-[#F59E0B]'}`}>
                  {latest.hostCorrect ? `Benar (+${latest.hostPts})` : 'Hampir tepat!'}
                </p>
              </div>

              <div className="rounded-[14px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#3F3F46] p-2.5">
                <p className="text-[11px] font-bold text-[#6B7280] dark:text-[#A1A1AA] truncate">
                  {players.partner?.name}
                </p>
                <p className={`font-display font-bold text-sm mt-0.5 ${latest.partnerCorrect ? 'text-[#22C55E]' : 'text-[#F59E0B]'}`}>
                  {latest.partnerCorrect ? `Benar (+${latest.partnerPts})` : 'Hampir tepat!'}
                </p>
              </div>
            </div>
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
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5">
              {q.options.map((opt, idx) => (
                <TactileButton
                  key={idx}
                  variant="neutral"
                  size="md"
                  fullWidth
                  onClick={() => handlePick(idx)}
                  className="justify-start text-left px-4"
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
              onAction({ type: 'IQ_NEXT_ROUND', expectedRound: game.roundIndex })
            }
          >
            <span>
              {game.roundIndex + 1 >= game.totalRounds
                ? 'Lihat Date Recap'
                : 'Lanjut Soal Berikutnya'}
            </span>
            <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
          </TactileButton>
        )}
      </div>
    </div>
  );
}
