import React from 'react';
import { FlaskConical, SpellCheck } from 'lucide-react';
import TactileCard from '../common/TactileCard';
import { DbAnswerControls, DbScoreHeader } from './DbArenaShared';

export default function WordScrambleArena({ game, players, activeRole, onAction }) {
  const question = game.questions?.[game.roundIndex];
  if (!question) return null;

  const isKimia = game.gameId === 'tebakkimia';
  const letters = !isKimia
    ? String(question.questionText || '')
        .split(/[-\s]+/)
        .filter(Boolean)
    : [];

  return (
    <div className="px-5 py-4 space-y-4">
      <DbScoreHeader game={game} players={players} />

      <TactileCard className="space-y-4 text-center animate-card-pop">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] dark:bg-[#3F361C] text-[#92400E] dark:text-[#FEF08A] text-xs font-bold">
            {isKimia ? <FlaskConical className="w-3.5 h-3.5" /> : <SpellCheck className="w-3.5 h-3.5" />}
            {question.category || (isKimia ? 'Unsur Kimia' : 'Susun Kata')}
          </span>
          <span className="text-xs font-bold text-[#6B7280] dark:text-[#A1A1AA]">
            Soal {game.roundIndex + 1} / {game.totalRounds}
          </span>
        </div>

        {isKimia ? (
          <div className="py-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
              Tebak Lambang Unsur Kimia
            </p>
            <p className="font-display font-bold text-3xl text-[#1F2937] dark:text-[#F4F4F5]">
              {question.questionText}
            </p>
          </div>
        ) : (
          <div className="py-2 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
              Susun Huruf Berikut Menjadi Kata
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {letters.map((ch, idx) => (
                <span
                  key={`${ch}-${idx}`}
                  className="w-10 h-11 rounded-[12px] bg-[#F3F4F6] dark:bg-[#27272A] border-2 border-[#D1D5DB] dark:border-[#3F3F46] shadow-[0_3px_0_0_#D1D5DB] dark:shadow-[0_3px_0_0_#09090B] flex items-center justify-center font-display font-bold text-lg text-[#1F2937] dark:text-[#F4F4F5]"
                >
                  {ch}
                </span>
              ))}
            </div>
          </div>
        )}
      </TactileCard>

      <DbAnswerControls
        game={game}
        players={players}
        activeRole={activeRole}
        question={question}
        onAction={onAction}
        placeholder={isKimia ? 'Contoh: Fe, Au, Na...' : 'Ketik susunan kata yang benar...'}
      />
    </div>
  );
}
