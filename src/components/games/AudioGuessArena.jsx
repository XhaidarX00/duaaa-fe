import React, { useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';
import { DbAnswerControls, DbScoreHeader } from './DbArenaShared';

export default function AudioGuessArena({ game, players, activeRole, onAction }) {
  const question = game.questions?.[game.roundIndex];
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState(false);

  useEffect(() => {
    setIsPlaying(false);
    setAudioError(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [game.roundIndex, question?.mediaUrl]);

  if (!question) return null;

  const artistHint = question.metadata?.artist || '';

  const togglePlay = async () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      try {
        await audioRef.current.play();
        setIsPlaying(true);
      } catch {
        setAudioError(true);
      }
    }
  };

  return (
    <div className="px-5 py-4 space-y-4">
      <DbScoreHeader game={game} players={players} />

      <TactileCard className="space-y-4 text-center animate-card-pop">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 text-[#1E40AF] dark:text-[#BFDBFE] text-xs font-bold">
            <Music className="w-3.5 h-3.5" />
            Tebak Lagu
          </span>
          <span className="text-xs font-bold text-[#6B7280] dark:text-[#A1A1AA]">
            Lagu {game.roundIndex + 1} / {game.totalRounds}
          </span>
        </div>

        <p className="font-display font-bold text-lg text-[#1F2937] dark:text-[#F4F4F5]">
          {question.questionText || 'Dengarkan & tebak judul lagunya!'}
        </p>

        {artistHint && (
          <p className="text-xs font-bold text-[#6B7280] dark:text-[#A1A1AA]">
            Penyanyi / Artis: <span className="text-[#3B82F6]">{artistHint}</span>
          </p>
        )}

        <audio
          ref={audioRef}
          src={question.mediaUrl}
          onEnded={() => setIsPlaying(false)}
          onError={() => {
            setIsPlaying(false);
            setAudioError(true);
          }}
        />

        {audioError ? (
          <div className="rounded-[14px] bg-[#FEF2F2] dark:bg-[#451A1A] border border-[#FCA5A5] dark:border-[#991B1B] px-3 py-3 text-xs font-semibold text-[#991B1B] dark:text-[#FECACA] flex items-center justify-center gap-2">
            <VolumeX className="w-4 h-4 shrink-0" />
            <span>Preview audio tidak tersedia dari sumber eksternal.</span>
          </div>
        ) : (
          <div className="flex justify-center">
            <TactileButton
              type="button"
              variant={isPlaying ? 'primary' : 'secondary'}
              size="md"
              onClick={togglePlay}
              className="min-w-[190px]"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'Jeda Audio' : 'Putar Cuplikan Lagu'}</span>
              <Volume2 className="w-4 h-4" />
            </TactileButton>
          </div>
        )}
      </TactileCard>

      <DbAnswerControls
        game={game}
        players={players}
        activeRole={activeRole}
        question={question}
        onAction={onAction}
        placeholder="Ketik judul lagu..."
      />
    </div>
  );
}
