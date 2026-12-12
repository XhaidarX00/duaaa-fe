import React from 'react';
import { Check, Flame, ShieldQuestion, SkipForward } from 'lucide-react';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';
import Avatar from '../common/Avatar';

export default function TruthOrDareArena({ game, players, activeRole, mode, onAction }) {
  const turnPlayer = game.turnRole === 'host' ? players.host : players.partner;
  const isTurnPlayer = mode === 'pass' || activeRole === game.turnRole;
  const isBotTurn = mode === 'bot' && game.turnRole === 'partner';

  return (
    <div className="flex-1 flex flex-col justify-between px-5 pt-1 gap-5">
      {/* Header Skor & Giliran */}
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-[18px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] px-4 py-3">
          <div className="flex items-center gap-2">
            <Avatar name={players.host.name} color={players.host.color} size="sm" />
            <div>
              <p className="text-xs font-bold truncate max-w-[90px]">{players.host.name}</p>
              <p className="font-display font-bold text-sm text-[#EF4444]">
                {game.scores.host} poin
              </p>
            </div>
          </div>

          <span className="font-display font-bold text-xs px-2.5 py-1 rounded-full bg-[#FEF3C7] dark:bg-[#3F361C] text-[#92400E] dark:text-[#FEF08A]">
            VS
          </span>

          <div className="flex items-center gap-2 text-right">
            <div>
              <p className="text-xs font-bold truncate max-w-[90px]">{players.partner?.name}</p>
              <p className="font-display font-bold text-sm text-[#3B82F6]">
                {game.scores.partner} poin
              </p>
            </div>
            <Avatar name={players.partner?.name} color={players.partner?.color} size="sm" />
          </div>
        </div>

        {game.skipMessage && game.phase === 'choose' && (
          <div className="rounded-[16px] bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] px-4 py-2.5 text-center text-xs font-bold text-[#92400E] dark:text-[#FEF08A] animate-card-pop">
            {game.skipMessage}
          </div>
        )}

        {/* Area Kartu Utama */}
        {game.phase === 'choose' ? (
          <TactileCard className="py-8 text-center space-y-2 animate-card-pop">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
              Giliran {turnPlayer?.name}
            </p>
            <h2 className="font-display font-bold text-2xl">
              {isTurnPlayer ? 'Pilih Truth atau Dare?' : `${turnPlayer?.name} lagi mikir...`}
            </h2>
            <p className="text-sm text-[#6B7280] dark:text-[#A1A1AA]">
              +1 poin kalau berhasil diselesaikan. Boleh skip santai kapan aja!
            </p>
          </TactileCard>
        ) : (
          <div
            className={[
              'rounded-[24px] p-6 border-[3px] shadow-[0_8px_0_0_rgba(0,0,0,0.16)] space-y-4 animate-card-pop text-white',
              game.choice === 'truth'
                ? 'bg-[#3B82F6] border-[#1D4ED8]'
                : 'bg-[#EF4444] border-[#B91C1C]',
            ].join(' ')}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-full bg-white/20 font-display font-bold text-xs uppercase tracking-wider">
                {game.choice === 'truth' ? 'TRUTH' : 'DARE'} • {turnPlayer?.name}
              </span>
              {(game.aiTexts || []).includes(game.currentPrompt) && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/25 text-[11px] font-bold text-white">
                  ✨ AI Reflektif
                </span>
              )}
            </div>

            <p className="font-display font-bold text-[23px] leading-snug">
              {game.currentPrompt}
            </p>

            {game.botReply && (
              <div className="rounded-[16px] bg-black/20 p-3.5 text-sm font-semibold">
                <span className="block text-[11px] uppercase opacity-80 mb-0.5">
                  Balasan {players.partner?.name}:
                </span>
                &ldquo;{game.botReply}&rdquo;
              </div>
            )}
          </div>
        )}
      </div>

      {/* Thumb-Zone Controls */}
      <div className="space-y-3 pb-2">
        {game.phase === 'choose' ? (
          isTurnPlayer && !isBotTurn ? (
            <div className="grid grid-cols-2 gap-3">
              <TactileButton
                variant="secondary"
                size="lg"
                onClick={() =>
                  onAction({
                    type: 'TD_PICK_TYPE',
                    choice: 'truth',
                    expectedRound: game.roundIndex,
                  })
                }
                className="min-h-[84px] flex-col gap-1"
              >
                <ShieldQuestion className="w-6 h-6" strokeWidth={2.25} />
                <span>TRUTH</span>
              </TactileButton>

              <TactileButton
                variant="primary"
                size="lg"
                onClick={() =>
                  onAction({
                    type: 'TD_PICK_TYPE',
                    choice: 'dare',
                    expectedRound: game.roundIndex,
                  })
                }
                className="min-h-[84px] flex-col gap-1"
              >
                <Flame className="w-6 h-6" strokeWidth={2.25} />
                <span>DARE</span>
              </TactileButton>
            </div>
          ) : (
            <TactileCard className="text-center py-4">
              <p className="font-display font-bold text-sm">
                Menunggu {turnPlayer?.name} memilih kartu...
              </p>
            </TactileCard>
          )
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <TactileButton
              variant="neutral"
              size="lg"
              onClick={() =>
                onAction({
                  type: 'TD_RESOLVE',
                  completed: false,
                  expectedRound: game.roundIndex,
                })
              }
            >
              <SkipForward className="w-5 h-5" strokeWidth={2.25} />
              <span>Skip</span>
            </TactileButton>

            <TactileButton
              variant="success"
              size="lg"
              onClick={() =>
                onAction({
                  type: 'TD_RESOLVE',
                  completed: true,
                  expectedRound: game.roundIndex,
                })
              }
            >
              <Check className="w-5 h-5" strokeWidth={2.5} />
              <span>Sah (+1)</span>
            </TactileButton>
          </div>
        )}
      </div>
    </div>
  );
}
