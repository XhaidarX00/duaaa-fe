import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Delete,
  KeyRound,
  Lightbulb,
  Lock,
  Unlock,
} from 'lucide-react';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export default function EscapeRoomArena({ game, players, activeRole, mode, onAction }) {
  const [passClueTab, setPassClueTab] = useState('host');
  const stage = game.stages[game.stageIndex];
  const isUnlocked = game.phase === 'unlocked';

  const myClue = activeRole === 'host' ? stage.clueHost : stage.cluePartner;
  const myClueOwner = activeRole === 'host' ? players.host.name : players.partner?.name;

  return (
    <div className="flex-1 flex flex-col justify-between px-5 pt-1 gap-4">
      <div className="space-y-3.5">
        {/* Cerita & Status Pintu */}
        <TactileCard className="space-y-2.5 animate-card-pop">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 text-xs font-bold text-[#1E40AF] dark:text-[#93C5FD]">
              {isUnlocked ? (
                <Unlock className="w-3.5 h-3.5" strokeWidth={2.25} />
              ) : (
                <Lock className="w-3.5 h-3.5" strokeWidth={2.25} />
              )}
              <span>{stage.roomName}</span>
            </span>
            <span className="font-mono text-xs font-bold text-[#6B7280] dark:text-[#A1A1AA]">
              Coba: {game.attempts}
            </span>
          </div>
          <p className="text-sm text-[#4B5563] dark:text-[#D4D4D8] leading-relaxed">
            {stage.story}
          </p>
        </TactileCard>

        {/* Petunjuk Asimetris */}
        {!isUnlocked && (
          <TactileCard highlight className="space-y-3 animate-card-pop">
            {mode === 'pass' ? (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPassClueTab('host')}
                    className={[
                      'min-h-[40px] px-3 rounded-[14px] font-display font-bold text-xs border-2',
                      passClueTab === 'host'
                        ? 'bg-[#EF4444] text-white border-[#DC2626]'
                        : 'bg-[#FFFFFF] dark:bg-[#18181B] text-[#1F2937] dark:text-[#FEF08A] border-[#FACC15]',
                    ].join(' ')}
                  >
                    Petunjuk {players.host.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPassClueTab('partner')}
                    className={[
                      'min-h-[40px] px-3 rounded-[14px] font-display font-bold text-xs border-2',
                      passClueTab === 'partner'
                        ? 'bg-[#3B82F6] text-white border-[#2563EB]'
                        : 'bg-[#FFFFFF] dark:bg-[#18181B] text-[#1F2937] dark:text-[#FEF08A] border-[#FACC15]',
                    ].join(' ')}
                  >
                    Petunjuk {players.partner?.name}
                  </button>
                </div>
                <p className="text-sm font-bold text-[#1F2937] dark:text-[#FEF9C3] leading-relaxed">
                  {passClueTab === 'host' ? stage.clueHost : stage.cluePartner}
                </p>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-xs uppercase tracking-wider text-[#92400E] dark:text-[#FEF08A]">
                    Petunjuk Layar {myClueOwner}
                  </span>
                  <span className="text-[11px] font-bold text-[#78350F] dark:text-[#FDE68A]">
                    {mode === 'sync' ? 'Bacakan ke pasanganmu!' : 'Gabungkan dengan petunjuk Bot'}
                  </span>
                </div>
                <p className="text-sm font-bold text-[#1F2937] dark:text-[#FEF9C3] leading-relaxed">
                  {myClue}
                </p>

                {mode === 'bot' &&
                  (game.botClueShared ? (
                    <div className="rounded-[14px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#FACC15] p-3 text-xs font-semibold text-[#1F2937] dark:text-[#E4E4E7] leading-relaxed">
                      <span className="block font-display font-bold text-[#3B82F6] mb-1">
                        Petunjuk dari {players.partner?.name}:
                      </span>
                      {stage.cluePartner}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAction({ type: 'ER_ASK_BOT_CLUE' })}
                      className="min-h-[44px] w-full rounded-[14px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#3B82F6] text-[#3B82F6] font-display font-bold text-xs flex items-center justify-center gap-1.5"
                    >
                      <Bot className="w-4 h-4" strokeWidth={2.25} />
                      <span>Tanya Petunjuk ke {players.partner?.name}</span>
                    </button>
                  ))}
              </>
            )}

            {game.hintRevealed ? (
              <div className="rounded-[14px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#3F3F46] p-3 text-xs font-bold text-[#374151] dark:text-[#E4E4E7]">
                <span className="text-[#F59E0B] mr-1">Hint:</span>
                {stage.hint}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onAction({ type: 'ER_REQUEST_HINT' })}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#92400E] dark:text-[#FDE68A] underline underline-offset-2"
              >
                <Lightbulb className="w-3.5 h-3.5" strokeWidth={2.5} />
                <span>Butuh petunjuk tambahan?</span>
              </button>
            )}
          </TactileCard>
        )}

        {/* Layar Terbuka */}
        {isUnlocked && (
          <TactileCard highlight className="py-6 text-center space-y-2 animate-card-pop">
            <Unlock className="w-10 h-10 mx-auto text-[#22C55E]" strokeWidth={2.25} />
            <h2 className="font-display font-bold text-2xl text-[#1F2937] dark:text-[#FEF9C3]">
              Klik! Pintu Terbuka!
            </h2>
            <p className="font-mono font-bold text-lg tracking-[0.25em] text-[#22C55E]">
              {stage.answer}
            </p>
            <p className="text-xs font-bold text-[#78350F] dark:text-[#FDE68A]">
              Kerja sama yang kompak! Siap lanjut ke pintu berikutnya?
            </p>
          </TactileCard>
        )}
      </div>

      {/* Thumb-Zone Keypad Gembok */}
      <div className="space-y-3 pb-2">
        {!isUnlocked ? (
          <>
            {/* 4 Slot Digit */}
            <div className="flex items-center justify-center gap-3">
              {[0, 1, 2, 3].map((slot) => (
                <div
                  key={slot}
                  className="w-14 h-14 rounded-[16px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#3B82F6] flex items-center justify-center font-mono font-bold text-2xl text-[#1F2937] dark:text-[#F4F4F5] shadow-[0_4px_0_0_#D1D5DB] dark:shadow-[0_4px_0_0_#09090B]"
                >
                  {game.currentCode[slot] || '•'}
                </div>
              ))}
            </div>

            {game.feedback && (
              <p className="text-center text-xs font-bold text-[#F59E0B] px-2">
                {game.feedback}
              </p>
            )}

            {/* Keypad 3x4 */}
            <div className="grid grid-cols-3 gap-2">
              {DIGITS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onAction({ type: 'ER_PRESS_DIGIT', digit: d })}
                  className="min-h-[48px] rounded-[16px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] font-mono font-bold text-lg shadow-[0_4px_0_0_#D1D5DB] dark:shadow-[0_4px_0_0_#09090B] active:translate-y-[2px]"
                >
                  {d}
                </button>
              ))}

              <button
                type="button"
                aria-label="Hapus digit"
                onClick={() => onAction({ type: 'ER_BACKSPACE' })}
                className="min-h-[48px] rounded-[16px] bg-[#FEE2E2] dark:bg-[#451A1A] border-2 border-[#FCA5A5] dark:border-[#991B1B] text-[#EF4444] flex items-center justify-center shadow-[0_4px_0_0_#FCA5A5] dark:shadow-[0_4px_0_0_#7F1D1D] active:translate-y-[2px]"
              >
                <Delete className="w-5 h-5" strokeWidth={2.25} />
              </button>

              <button
                type="button"
                onClick={() => onAction({ type: 'ER_PRESS_DIGIT', digit: '0' })}
                className="min-h-[48px] rounded-[16px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] font-mono font-bold text-lg shadow-[0_4px_0_0_#D1D5DB] dark:shadow-[0_4px_0_0_#09090B] active:translate-y-[2px]"
              >
                0
              </button>

              <button
                type="button"
                disabled={game.currentCode.length < 4}
                onClick={() =>
                  onAction({ type: 'ER_SUBMIT_CODE', expectedStage: game.stageIndex })
                }
                className={[
                  'min-h-[48px] rounded-[16px] bg-[#22C55E] border-2 border-[#16A34A] text-white font-display font-bold text-sm flex items-center justify-center gap-1 shadow-[0_4px_0_0_#15803D] active:translate-y-[2px]',
                  game.currentCode.length < 4 ? 'opacity-45 pointer-events-none' : '',
                ].join(' ')}
              >
                <KeyRound className="w-4 h-4" strokeWidth={2.5} />
                <span>Buka</span>
              </button>
            </div>
          </>
        ) : (
          <TactileButton
            variant="primary"
            size="lg"
            fullWidth
            onClick={() =>
              onAction({ type: 'ER_NEXT_STAGE', expectedStage: game.stageIndex })
            }
          >
            <span>
              {game.stageIndex + 1 >= game.totalStages
                ? 'Keluar & Lihat Date Recap'
                : 'Masuk ke Pintu Berikutnya'}
            </span>
            <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
          </TactileButton>
        )}
      </div>
    </div>
  );
}
