import React, { useEffect, useState } from 'react';
import { Check, Send, Trophy, Users } from 'lucide-react';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';
import { DbScoreHeader } from './DbArenaShared';

export default function Family100Arena({ game, players, activeRole, onAction }) {
  const [input, setInput] = useState('');
  const question = game.questions?.[game.roundIndex];

  useEffect(() => {
    setInput('');
  }, [game.roundIndex]);

  if (!question) return null;

  const options = Array.isArray(question.options) ? question.options : [];
  const revealed = game.revealedSlots || {};
  const revealedCount = Object.keys(revealed).length;
  const allRevealed = options.length > 0 && revealedCount >= options.length;
  const isRevealPhase = game.phase === 'reveal' || allRevealed;
  const isLast = game.roundIndex + 1 >= game.totalRounds;

  const handleGuess = (e) => {
    e.preventDefault();
    const cleaned = input.trim();
    if (!cleaned || isRevealPhase) return;
    onAction({
      type: 'F100_GUESS',
      text: cleaned,
      expectedRound: game.roundIndex,
    });
    setInput('');
  };

  return (
    <div className="px-5 py-4 space-y-4">
      <DbScoreHeader game={game} players={players} />

      <TactileCard className="space-y-3 animate-card-pop">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 text-[#1E40AF] dark:text-[#BFDBFE] text-xs font-bold">
            <Users className="w-3.5 h-3.5" />
            Family 100
          </span>
          <span className="text-xs font-bold text-[#6B7280] dark:text-[#A1A1AA]">
            Ronde {game.roundIndex + 1} / {game.totalRounds}
          </span>
        </div>

        <p className="font-display font-bold text-lg text-[#1F2937] dark:text-[#F4F4F5]">
          {question.questionText}
        </p>

        <div className="space-y-2 pt-1">
          {options.map((ans, idx) => {
            const foundBy = revealed[idx];
            const showText = Boolean(foundBy) || isRevealPhase;
            return (
              <div
                key={`${idx}-${ans}`}
                className={[
                  'rounded-[14px] px-3.5 py-2.5 border-2 flex items-center justify-between transition-all',
                  foundBy
                    ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/40 border-[#6EE7B7] dark:border-[#047857]'
                    : isRevealPhase
                    ? 'bg-[#FEF2F2] dark:bg-[#451A1A]/40 border-[#FCA5A5] dark:border-[#991B1B]'
                    : 'bg-[#F9FAFB] dark:bg-[#27272A] border-[#E5E7EB] dark:border-[#3F3F46]',
                ].join(' ')}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-sm text-[#1F2937] dark:text-[#F4F4F5] truncate capitalize">
                    {showText ? ans : '• • • • • •'}
                  </span>
                </div>
                {foundBy && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#047857] dark:text-[#6EE7B7] shrink-0">
                    <Check className="w-3.5 h-3.5" />
                    {players?.[foundBy]?.name || foundBy}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </TactileCard>

      {!isRevealPhase ? (
        <div className="space-y-2.5">
          <form onSubmit={handleGuess} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Tebak jawaban (${revealedCount}/${options.length} terbuka)...`}
              autoComplete="off"
              className="flex-1 min-h-[48px] px-4 rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-sm font-semibold text-[#1F2937] dark:text-[#F4F4F5] focus:outline-none focus:border-[#3B82F6]"
            />
            <TactileButton type="submit" variant="secondary" size="md" disabled={!input.trim()}>
              <Send className="w-4 h-4" />
            </TactileButton>
          </form>

          <TactileButton
            type="button"
            variant="neutral"
            size="sm"
            className="w-full"
            onClick={() => onAction({ type: 'F100_REVEAL_ALL', expectedRound: game.roundIndex })}
          >
            Buka Semua & Selesaikan Ronde
          </TactileButton>
        </div>
      ) : (
        <TactileButton
          type="button"
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() => onAction({ type: 'DB_NEXT_ROUND', expectedRound: game.roundIndex })}
        >
          {isLast ? (
            <>
              <Trophy className="w-5 h-5" />
              <span>Lihat Hasil Akhir</span>
            </>
          ) : (
            <span>Ronde Berikutnya</span>
          )}
        </TactileButton>
      )}
    </div>
  );
}
