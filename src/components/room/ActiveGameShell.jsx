import React from 'react';
import { getGameById } from '../../constants/games';
import TopHeader from '../common/TopHeader';
import GracePeriodBanner from '../common/GracePeriodBanner';
import QuickInteractionBar from './QuickInteractionBar';
import PassPhoneInterstitial from './PassPhoneInterstitial';
import KnowMeArena from '../games/KnowMeArena';
import HonestCardsArena from '../games/HonestCardsArena';
import TruthOrDareArena from '../games/TruthOrDareArena';
import ColorMatchArena from '../games/ColorMatchArena';
import LoveMatchArena from '../games/LoveMatchArena';
import IqDuelArena from '../games/IqDuelArena';
import EscapeRoomArena from '../games/EscapeRoomArena';
import DbQuizArena from '../games/DbQuizArena';
import WordScrambleArena from '../games/WordScrambleArena';
import VisualGuessArena from '../games/VisualGuessArena';
import AudioGuessArena from '../games/AudioGuessArena';
import Family100Arena from '../games/Family100Arena';

export default function ActiveGameShell({
  roomState,
  myRole,
  isNight,
  onToggleNight,
  onAction,
  onExitToLobby,
  onLeaveRoom,
  onReact,
  onNudge,
  voiceDock = null,
}) {
  const game = roomState.game;
  const meta = getGameById(roomState.gameId);
  const otherRole = myRole === 'host' ? 'partner' : 'host';
  const showGrace =
    roomState.mode === 'sync' && roomState.presence?.[otherRole] === 'away';

  const effectiveRole = roomState.mode === 'pass' ? roomState.passActiveRole : myRole;

  let progressLabel = '';
  if (game?.type === 'know-me') progressLabel = `Ronde ${game.roundIndex + 1}/${game.totalRounds}`;
  if (game?.type === 'honest-cards') progressLabel = `Kartu ${game.cardIndex + 1}/${game.totalCards}`;
  if (game?.type === 'truth-or-dare') progressLabel = `Giliran ${game.roundIndex + 1}/${game.totalRounds}`;
  if (game?.type === 'color-match') progressLabel = `Ronde ${game.roundIndex + 1}/${game.totalRounds}`;
  if (game?.type === 'love-match') progressLabel = `Ronde ${game.roundIndex + 1}/${game.totalRounds}`;
  if (game?.type === 'iq-duel') progressLabel = `Soal ${game.roundIndex + 1}/${game.totalRounds}`;
  if (game?.type === 'escape-room') progressLabel = `Pintu ${game.stageIndex + 1}/${game.totalStages}`;
  if (['db-quiz', 'db-scramble', 'db-visual', 'db-audio', 'db-family100'].includes(game?.type)) {
    progressLabel = `Soal ${game.roundIndex + 1}/${game.totalRounds}`;
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <TopHeader
        showBack
        onBack={onExitToLobby}
        subtitle={`ROOM ${roomState.roomCode} • ${progressLabel}`}
        title={meta.shortTitle}
        isNight={isNight}
        onToggleNight={onToggleNight}
      />

      <GracePeriodBanner
        active={showGrace}
        partnerName={roomState.players[otherRole]?.name || 'Pasanganmu'}
        onLeaveRoom={onLeaveRoom}
      />

      {voiceDock}

      <QuickInteractionBar onReact={onReact} onNudge={onNudge} />

      <div className="flex-1 flex flex-col overflow-y-auto pb-10">
        {roomState.mode === 'pass' && roomState.passHandoffPending ? (
          <PassPhoneInterstitial
            nextPlayer={roomState.players[roomState.passActiveRole]}
            onReady={() => onAction({ type: 'PASS_HANDOFF_DONE' })}
          />
        ) : (
          <>
            {game?.type === 'know-me' && (
              <KnowMeArena
                game={game}
                players={roomState.players}
                activeRole={effectiveRole}
                mode={roomState.mode}
                onAction={onAction}
              />
            )}
            {game?.type === 'honest-cards' && (
              <HonestCardsArena
                game={game}
                players={roomState.players}
                activeRole={effectiveRole}
                mode={roomState.mode}
                onAction={onAction}
              />
            )}
            {game?.type === 'truth-or-dare' && (
              <TruthOrDareArena
                game={game}
                players={roomState.players}
                activeRole={effectiveRole}
                mode={roomState.mode}
                onAction={onAction}
              />
            )}
            {game?.type === 'color-match' && (
              <ColorMatchArena
                game={game}
                players={roomState.players}
                activeRole={effectiveRole}
                mode={roomState.mode}
                onAction={onAction}
              />
            )}
            {game?.type === 'love-match' && (
              <LoveMatchArena
                game={game}
                players={roomState.players}
                activeRole={effectiveRole}
                mode={roomState.mode}
                onAction={onAction}
              />
            )}
            {game?.type === 'iq-duel' && (
              <IqDuelArena
                game={game}
                players={roomState.players}
                activeRole={effectiveRole}
                mode={roomState.mode}
                onAction={onAction}
              />
            )}
            {game?.type === 'escape-room' && (
              <EscapeRoomArena
                game={game}
                players={roomState.players}
                activeRole={effectiveRole}
                mode={roomState.mode}
                onAction={onAction}
              />
            )}
            {game?.type === 'db-quiz' && (
              <DbQuizArena
                game={game}
                players={roomState.players}
                activeRole={effectiveRole}
                onAction={onAction}
              />
            )}
            {game?.type === 'db-scramble' && (
              <WordScrambleArena
                game={game}
                players={roomState.players}
                activeRole={effectiveRole}
                onAction={onAction}
              />
            )}
            {game?.type === 'db-visual' && (
              <VisualGuessArena
                game={game}
                players={roomState.players}
                activeRole={effectiveRole}
                onAction={onAction}
              />
            )}
            {game?.type === 'db-audio' && (
              <AudioGuessArena
                game={game}
                players={roomState.players}
                activeRole={effectiveRole}
                onAction={onAction}
              />
            )}
            {game?.type === 'db-family100' && (
              <Family100Arena
                game={game}
                players={roomState.players}
                activeRole={effectiveRole}
                onAction={onAction}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
