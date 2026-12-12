import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, HelpCircle, Send, SkipForward, Trophy, XCircle } from 'lucide-react';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';
import { buildAnswerHint } from '../../utils/dbGameHelpers';

export function DbScoreHeader({ game, players }) {
  const hostName = players?.host?.name || 'Kamu';
  const partnerName = players?.partner?.name || 'Pasangan';

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-[18px] bg-[#FEF2F2] dark:bg-[#451A1A]/60 border-2 border-[#FCA5A5] dark:border-[#991B1B] px-3.5 py-2.5 flex items-center justify-between">
        <span className="text-xs font-bold text-[#991B1B] dark:text-[#FECACA] truncate">
          {hostName}
        </span>
        <span className="font-display font-bold text-lg text-[#EF4444]">
          {game.scores?.host ?? 0}
        </span>
      </div>
      <div className="rounded-[18px] bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border-2 border-[#93C5FD] dark:border-[#1D4ED8] px-3.5 py-2.5 flex items-center justify-between">
        <span className="text-xs font-bold text-[#1E40AF] dark:text-[#BFDBFE] truncate">
          {partnerName}
        </span>
        <span className="font-display font-bold text-lg text-[#3B82F6]">
          {game.scores?.partner ?? 0}
        </span>
      </div>
    </div>
  );
}

export function DbAnswerControls({
  game,
  players,
  activeRole,
  question,
  onAction,
  placeholder = 'Ketik jawabanmu di sini...',
}) {
  const [input, setInput] = useState('');
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setInput('');
    setShowHint(false);
  }, [game.roundIndex]);

  const myAnswer = game.answers?.[activeRole];
  const partnerRole = activeRole === 'host' ? 'partner' : 'host';
  const partnerName = players?.[partnerRole]?.name || 'Pasanganmu';

  if (game.phase === 'reveal') {
    const hostAns = game.answers?.host;
    const partnerAns = game.answers?.partner;
    const isLast = game.roundIndex + 1 >= game.totalRounds;

    return (
      <TactileCard className="space-y-4 animate-card-pop">
        <div className="rounded-[16px] bg-[#ECFDF5] dark:bg-[#064E3B]/40 border-2 border-[#6EE7B7] dark:border-[#047857] p-4 text-center space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#047857] dark:text-[#6EE7B7]">
            Jawaban Benar
          </p>
          <p className="font-display font-bold text-xl text-[#065F46] dark:text-[#A7F3D0]">
            {question.answerText}
          </p>
          {question.explanation && (
            <p className="text-xs text-[#047857] dark:text-[#A7F3D0] pt-1 leading-relaxed">
              {question.explanation}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-[14px] bg-[#F9FAFB] dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#3F3F46] p-3 space-y-1">
            <div className="flex items-center justify-between font-bold text-[#1F2937] dark:text-[#F4F4F5]">
              <span className="truncate">{players?.host?.name || 'Host'}</span>
              {hostAns?.correct ? (
                <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
              )}
            </div>
            <p className="text-[#6B7280] dark:text-[#A1A1AA] truncate">
              {hostAns?.text ? `"${hostAns.text}"` : 'Menyerah / Lewati'}
            </p>
          </div>

          <div className="rounded-[14px] bg-[#F9FAFB] dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#3F3F46] p-3 space-y-1">
            <div className="flex items-center justify-between font-bold text-[#1F2937] dark:text-[#F4F4F5]">
              <span className="truncate">{players?.partner?.name || 'Partner'}</span>
              {partnerAns?.correct ? (
                <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
              )}
            </div>
            <p className="text-[#6B7280] dark:text-[#A1A1AA] truncate">
              {partnerAns?.text ? `"${partnerAns.text}"` : 'Menyerah / Lewati'}
            </p>
          </div>
        </div>

        <TactileButton
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() =>
            onAction({ type: 'DB_NEXT_ROUND', expectedRound: game.roundIndex })
          }
        >
          {isLast ? (
            <>
              <Trophy className="w-5 h-5" />
              <span>Lihat Hasil Akhir</span>
            </>
          ) : (
            <span>Soal Berikutnya</span>
          )}
        </TactileButton>
      </TactileCard>
    );
  }

  if (myAnswer !== null && myAnswer !== undefined) {
    return (
      <TactileCard className="text-center space-y-2 py-6 animate-card-pop">
        <p className="font-display font-bold text-base text-[#1F2937] dark:text-[#F4F4F5]">
          Jawabanmu terkunci!
        </p>
        <p className="text-xs font-semibold text-[#6B7280] dark:text-[#A1A1AA]">
          Menunggu {partnerName} menjawab ronde ini...
        </p>
      </TactileCard>
    );
  }

  const submitAnswer = (e) => {
    e.preventDefault();
    const cleaned = input.trim();
    if (!cleaned) return;
    onAction({
      type: 'DB_SUBMIT_ANSWER',
      text: cleaned,
      usedHint: showHint,
      expectedRound: game.roundIndex,
    });
  };

  const handleGiveUp = () => {
    onAction({
      type: 'DB_SUBMIT_ANSWER',
      text: '',
      usedHint: showHint,
      expectedRound: game.roundIndex,
    });
  };

  const hintText = buildAnswerHint(question.answerText);

  return (
    <form onSubmit={submitAnswer} className="space-y-3">
      {showHint && hintText && (
        <div className="rounded-[14px] bg-[#FEF3C7] dark:bg-[#3F361C] border border-[#FACC15] dark:border-[#CA8A04] px-3.5 py-2.5 text-center">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#92400E] dark:text-[#FEF08A]">
            Petunjuk Huruf
          </p>
          <p className="font-mono font-bold text-base tracking-widest text-[#78350F] dark:text-[#FEF9C3] mt-0.5">
            {hintText}
          </p>
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          className="flex-1 min-h-[48px] px-4 rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-sm font-semibold text-[#1F2937] dark:text-[#F4F4F5] focus:outline-none focus:border-[#3B82F6]"
        />
        <TactileButton type="submit" variant="secondary" size="md" disabled={!input.trim()}>
          <Send className="w-4 h-4" />
        </TactileButton>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <TactileButton
          type="button"
          variant="neutral"
          size="sm"
          onClick={() => setShowHint(true)}
          disabled={showHint}
        >
          <HelpCircle className="w-4 h-4" />
          <span>{showHint ? 'Hint Aktif' : 'Buka Hint'}</span>
        </TactileButton>
        <TactileButton type="button" variant="neutral" size="sm" onClick={handleGiveUp}>
          <SkipForward className="w-4 h-4" />
          <span>Menyerah / Lewati</span>
        </TactileButton>
      </div>
    </form>
  );
}
