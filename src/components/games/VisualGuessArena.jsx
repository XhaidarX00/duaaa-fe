import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, ImageOff } from 'lucide-react';
import TactileCard from '../common/TactileCard';
import { DbAnswerControls, DbScoreHeader } from './DbArenaShared';

export default function VisualGuessArena({ game, players, activeRole, onAction }) {
  const question = game.questions?.[game.roundIndex];
  const [imgStatus, setImgStatus] = useState('loading');

  useEffect(() => {
    setImgStatus('loading');
  }, [game.roundIndex, question?.mediaUrl]);

  if (!question) return null;

  return (
    <div className="px-5 py-4 space-y-4">
      <DbScoreHeader game={game} players={players} />

      <TactileCard className="space-y-3 animate-card-pop">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 text-[#1E40AF] dark:text-[#BFDBFE] text-xs font-bold">
            <ImageIcon className="w-3.5 h-3.5" />
            Tebak Visual
          </span>
          <span className="text-xs font-bold text-[#6B7280] dark:text-[#A1A1AA]">
            Soal {game.roundIndex + 1} / {game.totalRounds}
          </span>
        </div>

        <p className="font-display font-bold text-base text-[#1F2937] dark:text-[#F4F4F5]">
          {question.questionText}
        </p>

        <div className="relative w-full min-h-[180px] rounded-[16px] overflow-hidden bg-[#F3F4F6] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] flex items-center justify-center">
          {imgStatus === 'error' ? (
            <div className="p-6 text-center space-y-2 text-[#6B7280] dark:text-[#A1A1AA]">
              <ImageOff className="w-8 h-8 mx-auto opacity-70" />
              <p className="text-xs font-semibold">
                Gambar tidak dapat dimuat dari sumber eksternal. Kamu bisa lewati atau coba tebak.
              </p>
            </div>
          ) : (
            <img
              src={question.mediaUrl}
              alt="Soal Tebak Visual"
              onLoad={() => setImgStatus('loaded')}
              onError={() => setImgStatus('error')}
              className="max-h-[260px] w-full object-contain p-2"
            />
          )}
        </div>
      </TactileCard>

      <DbAnswerControls
        game={game}
        players={players}
        activeRole={activeRole}
        question={question}
        onAction={onAction}
        placeholder="Ketik tebakanmu..."
      />
    </div>
  );
}
