import React from 'react';
import { Sparkles } from 'lucide-react';
import TactileCard from '../common/TactileCard';
import { DbAnswerControls, DbScoreHeader } from './DbArenaShared';

export default function DbQuizArena({ game, players, activeRole, onAction }) {
  const question = game.questions?.[game.roundIndex];
  if (!question) return null;

  return (
    <div className="px-5 py-4 space-y-4">
      <DbScoreHeader game={game} players={players} />

      <TactileCard className="space-y-3 animate-card-pop">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 text-[#1E40AF] dark:text-[#BFDBFE] text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            {question.category || 'Tebak-Tebakan'}
          </span>
          <span className="text-xs font-bold text-[#6B7280] dark:text-[#A1A1AA]">
            Soal {game.roundIndex + 1} / {game.totalRounds}
          </span>
        </div>

        <p className="font-display font-bold text-lg leading-relaxed text-[#1F2937] dark:text-[#F4F4F5]">
          {question.questionText}
        </p>
      </TactileCard>

      <DbAnswerControls
        game={game}
        players={players}
        activeRole={activeRole}
        question={question}
        onAction={onAction}
      />
    </div>
  );
}
