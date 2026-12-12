import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Eye, Hourglass, Timer } from 'lucide-react';
import { hslToCss, hslToHex } from '../../utils/colorMath';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';

const DEFAULT_HSL = { h: 180, s: 50, l: 50 };

export default function ColorMatchArena({ game, players, activeRole, onAction }) {
  const [hsl, setHsl] = useState(DEFAULT_HSL);
  const hslRef = useRef(DEFAULT_HSL);
  const [memCountdown, setMemCountdown] = useState(3);
  const [mixCountdown, setMixCountdown] = useState(10);

  const target = game.targets[game.roundIndex];
  const myGuess = game.guesses[activeRole];
  const latestResult =
    game.phase === 'reveal' ? game.roundResults[game.roundResults.length - 1] : null;

  // Jaga ref selalu sinkron agar timer tidak reset saat geser slider
  useEffect(() => {
    hslRef.current = hsl;
  }, [hsl]);

  // Reset slider tiap ronde / giliran baru
  useEffect(() => {
    setHsl(DEFAULT_HSL);
    hslRef.current = DEFAULT_HSL;
  }, [game.roundIndex, activeRole]);

  // Fase Mengingat: 3 detik deterministik per ronde & peran
  useEffect(() => {
    if (game.phase !== 'memorize') return undefined;

    let remaining = 3;
    setMemCountdown(remaining);
    const expectedRound = game.roundIndex;

    const interval = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(interval);
        setMemCountdown(0);
        onAction({ type: 'CM_START_MIX', expectedRound });
      } else {
        setMemCountdown(remaining);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [game.phase, game.roundIndex, activeRole, onAction]);

  // Fase Racik Warna: Soft Timer 10 detik opsional (membaca hslRef)
  useEffect(() => {
    if (game.phase !== 'mix' || !game.softTimerEnabled || myGuess !== null) {
      return undefined;
    }

    let remaining = 10;
    setMixCountdown(remaining);
    const expectedRound = game.roundIndex;

    const interval = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(interval);
        setMixCountdown(0);
        onAction({
          type: 'CM_LOCK_COLOR',
          hsl: hslRef.current,
          expectedRound,
          actorRole: activeRole,
        });
      } else {
        setMixCountdown(remaining);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [game.phase, game.roundIndex, game.softTimerEnabled, myGuess, activeRole, onAction]);

  const handleLock = () => {
    onAction({
      type: 'CM_LOCK_COLOR',
      hsl: hslRef.current,
      expectedRound: game.roundIndex,
      actorRole: activeRole,
    });
  };

  return (
    <div className="flex-1 flex flex-col justify-between px-5 pt-1 gap-4">
      {/* Visual Warna Utama */}
      <div className="space-y-4">
        {game.phase === 'memorize' && (
          <TactileCard className="space-y-4 text-center animate-card-pop">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] dark:bg-[#3F361C] text-xs font-bold text-[#92400E] dark:text-[#FEF08A]">
              <Eye className="w-4 h-4" strokeWidth={2.25} />
              <span>Ingat warna ini dalam {memCountdown} detik!</span>
            </div>

            <div
              style={{ backgroundColor: hslToCss(target) }}
              className="w-full h-48 rounded-[22px] border-[3px] border-[#1F2937] dark:border-white/30 shadow-[0_6px_0_0_rgba(0,0,0,0.18)] flex items-center justify-center"
            >
              <span className="font-display font-bold text-5xl text-white drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]">
                {memCountdown}
              </span>
            </div>
          </TactileCard>
        )}

        {game.phase === 'mix' && (
          <TactileCard className="space-y-3 animate-card-pop">
            <div className="flex items-center justify-between">
              <p className="font-display font-bold text-base">Racikan Warnamu</p>
              {game.softTimerEnabled && myGuess === null && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF3C7] dark:bg-[#3F361C] font-mono font-bold text-xs text-[#92400E] dark:text-[#FEF08A]">
                  <Timer className="w-3.5 h-3.5" strokeWidth={2.25} />
                  <span>{mixCountdown}d</span>
                </span>
              )}
            </div>

            <div
              style={{ backgroundColor: hslToCss(myGuess || hsl) }}
              className="w-full h-36 rounded-[20px] border-[3px] border-[#1F2937] dark:border-white/30 shadow-inner transition-colors duration-75"
            />
          </TactileCard>
        )}

        {game.phase === 'reveal' && latestResult && (
          <TactileCard className="space-y-4 animate-card-pop">
            <div className="text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                Hasil Ronde {latestResult.round}
              </p>
              <h2 className="font-display font-bold text-xl mt-0.5">
                {latestResult.winner === 'draw'
                  ? 'Seri! Mata kalian sama-sama tajam!'
                  : `${
                      latestResult.winner === 'host'
                        ? players.host.name
                        : players.partner?.name
                    } paling mirip!`}
              </h2>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-3 py-2 rounded-[14px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E5E7EB] dark:border-[#3F3F46]">
                <span className="text-xs font-bold">Warna Target</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs">{hslToHex(latestResult.target)}</span>
                  <div
                    style={{ backgroundColor: hslToCss(latestResult.target) }}
                    className="w-10 h-8 rounded-[10px] border-2 border-black/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-3 text-center space-y-2">
                  <div
                    style={{ backgroundColor: hslToCss(latestResult.hostGuess) }}
                    className="w-full h-16 rounded-[12px] border-2 border-black/20"
                  />
                  <p className="text-xs font-bold truncate">{players.host.name}</p>
                  <p className="font-display font-bold text-xl text-[#EF4444]">
                    {latestResult.hostSim}%
                  </p>
                </div>

                <div className="rounded-[16px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-3 text-center space-y-2">
                  <div
                    style={{ backgroundColor: hslToCss(latestResult.partnerGuess) }}
                    className="w-full h-16 rounded-[12px] border-2 border-black/20"
                  />
                  <p className="text-xs font-bold truncate">{players.partner?.name}</p>
                  <p className="font-display font-bold text-xl text-[#3B82F6]">
                    {latestResult.partnerSim}%
                  </p>
                </div>
              </div>
            </div>
          </TactileCard>
        )}
      </div>

      {/* Thumb-Zone Sliders & Controls */}
      <div className="space-y-3 pb-2">
        {game.phase === 'mix' &&
          (myGuess !== null ? (
            <div className="rounded-[20px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-5 text-center space-y-1.5">
              <Hourglass className="w-6 h-6 mx-auto text-[#3B82F6]" strokeWidth={2.25} />
              <p className="font-display font-bold text-base">
                Warnamu terkunci! Menunggu pasanganmu...
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-3 rounded-[20px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-4">
                {/* Hue */}
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span>Warna (Hue)</span>
                    <span className="font-mono">{hsl.h}°</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="359"
                    value={hsl.h}
                    onChange={(e) => setHsl((p) => ({ ...p, h: Number(e.target.value) }))}
                    style={{
                      background:
                        'linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                    }}
                    className="tactile-slider w-full"
                  />
                </div>

                {/* Saturation */}
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span>Kepekatan (Saturation)</span>
                    <span className="font-mono">{hsl.s}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={hsl.s}
                    onChange={(e) => setHsl((p) => ({ ...p, s: Number(e.target.value) }))}
                    style={{
                      background: `linear-gradient(to right, hsl(${hsl.h}, 0%, ${hsl.l}%), hsl(${hsl.h}, 100%, ${hsl.l}%))`,
                    }}
                    className="tactile-slider w-full"
                  />
                </div>

                {/* Lightness */}
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span>Kecerahan (Lightness)</span>
                    <span className="font-mono">{hsl.l}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="90"
                    value={hsl.l}
                    onChange={(e) => setHsl((p) => ({ ...p, l: Number(e.target.value) }))}
                    style={{
                      background: `linear-gradient(to right, hsl(${hsl.h}, ${hsl.s}%, 10%), hsl(${hsl.h}, ${hsl.s}%, 50%), hsl(${hsl.h}, ${hsl.s}%, 90%))`,
                    }}
                    className="tactile-slider w-full"
                  />
                </div>
              </div>

              <TactileButton variant="primary" size="lg" fullWidth onClick={handleLock}>
                <Check className="w-5 h-5" strokeWidth={2.5} />
                <span>Kunci Warna</span>
              </TactileButton>
            </div>
          ))}

        {game.phase === 'reveal' && (
          <TactileButton
            variant="primary"
            size="lg"
            fullWidth
            onClick={() =>
              onAction({ type: 'CM_NEXT_ROUND', expectedRound: game.roundIndex })
            }
          >
            <span>
              {game.roundIndex + 1 >= game.totalRounds
                ? 'Lihat Date Recap'
                : 'Ronde Berikutnya'}
            </span>
            <ArrowRight className="w-5 h-5" strokeWidth={2.5} />
          </TactileButton>
        )}
      </div>
    </div>
  );
}
