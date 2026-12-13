import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Shield } from 'lucide-react';
import {
  cleanupStaleRoomSnapshots,
  clearActiveRoomSession,
  clearLegacyGlobalStorage,
  getTodayISO,
  hasSavedNightMode,
  loadActiveRoomSession,
  loadHistory,
  loadNightMode,
  loadProfile,
  loadStreak,
  mergeRecapHistory,
  recordSessionComplete,
  saveActiveRoomSession,
  saveHistory,
  saveNightMode,
  saveProfile,
  saveStreak,
  setStorageNamespace,
} from './utils/storage';
import { RoomSyncService } from './services/RoomSyncService';
import { VoiceCallService } from './services/VoiceCallService';
import {
  fetchPublicGamesCatalog,
  fetchQuestionDeckRemote,
  fetchRecapsRemote,
  getIsAdmin,
  isRemoteApiConfigured,
  pingHealthRemote,
  saveRecapRemote,
  syncUserRemote,
} from './services/apiService';
import { getGamesCatalog, setDynamicGamesCatalog } from './constants/games';
import { createLogger } from './utils/logger';

const log = createLogger('App');
import {
  bindTelegramBackButton,
  closeTelegramMiniApp,
  getTelegramColorScheme,
  getTelegramStartRoomCode,
  getTelegramUser,
  getTelegramViewportMetrics,
  initTelegramMiniApp,
  isTelegramMiniApp,
  setTelegramClosingConfirmation,
  syncTelegramChromeColors,
  triggerHaptic,
} from './services/telegramService';
import MobileFrame from './components/common/MobileFrame';
import BottomNav from './components/common/BottomNav';
import ToastBanner from './components/common/ToastBanner';
import TelegramOnlyGate from './components/common/TelegramOnlyGate';
import OnboardingScreen from './components/onboarding/OnboardingScreen';
import HomeTab from './components/tabs/HomeTab';
import GamesTab from './components/tabs/GamesTab';
import HistoryTab from './components/tabs/HistoryTab';
import CurhatTab from './features/curhat/CurhatTab';
import LobbyScreen from './components/room/LobbyScreen';
import ActiveGameShell from './components/room/ActiveGameShell';
import DateRecapScreen from './components/room/DateRecapScreen';
import VoiceCallDock from './components/room/VoiceCallDock';
import AdminPanelScreen from './components/admin/AdminPanelScreen';

function resolveAccountSession() {
  const inTelegram = isTelegramMiniApp();
  const tgUser = getTelegramUser();
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const previewGate = params.get('previewGate') === '1';
  const allowDevBypass = Boolean(import.meta.env?.DEV) && !previewGate;

  // Bersihkan key global v1 lama supaya akun Telegram yang berbeda di HP sama tidak pernah saling baca
  clearLegacyGlobalStorage();

  if (inTelegram && tgUser?.id) {
    setStorageNamespace(`tg_${tgUser.id}`);
    return { allowed: true, inTelegram: true, tgUser, accountKey: `tg_${tgUser.id}` };
  }

  if (allowDevBypass) {
    const devAlias = (params.get('devUser') || 'local').replace(/[^a-zA-Z0-9_-]/g, '') || 'local';
    setStorageNamespace(`dev_${devAlias}`);
    return { allowed: true, inTelegram: false, tgUser: null, accountKey: `dev_${devAlias}` };
  }

  return { allowed: false, inTelegram: false, tgUser: null, accountKey: '' };
}

export default function App() {
  // Set namespace storage SEBELUM membaca profile/streak/history
  const [accountSession] = useState(() => {
    const session = resolveAccountSession();
    log.info('Sesi akun terdeteksi', {
      allowed: session.allowed,
      inTelegram: session.inTelegram,
      accountKey: session.accountKey,
    });
    return session;
  });

  const [profile, setProfile] = useState(() =>
    accountSession.allowed ? loadProfile() : null
  );
  const [isNight, setIsNight] = useState(() =>
    loadNightMode(getTelegramColorScheme() === 'dark')
  );
  const [tmaMetrics, setTmaMetrics] = useState(() => getTelegramViewportMetrics());
  const [streak, setStreak] = useState(() =>
    accountSession.allowed ? loadStreak() : { count: 0, lastPlayedDate: null, totalScore: 0 }
  );
  const [history, setHistory] = useState(() =>
    accountSession.allowed ? loadHistory() : []
  );
  const [activeTab, setActiveTab] = useState('home');
  const [curhatCallFocused, setCurhatCallFocused] = useState(false);

  const [roomState, setRoomState] = useState(null);
  const [myRole, setMyRole] = useState('host');
  const [isRoomBusy, setIsRoomBusy] = useState(false);
  const [dismissedRecapId, setDismissedRecapId] = useState(null);
  const [historyRecapView, setHistoryRecapView] = useState(null);

  const [toast, setToast] = useState('');
  const [toastKey, setToastKey] = useState(0);
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [nudgeShake, setNudgeShake] = useState(false);
  const [voiceState, setVoiceState] = useState({
    status: 'idle',
    isMuted: false,
    remoteMuted: false,
    localSpeaking: false,
    remoteSpeaking: false,
    durationSec: 0,
    needsAudioUnlock: false,
    errorMessage: '',
  });

  const syncRef = useRef(null);
  const voiceRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const toastTimerRef = useRef(null);
  const nudgeTimerRef = useRef(null);
  const savedRecapIdsRef = useRef(new Set());
  const pendingRoomFromUrlRef = useRef(getTelegramStartRoomCode());
  const restoredRoomRef = useRef(false);
  const roomBusyRef = useRef(false);
  const startBusyRef = useRef(false);
  const [isStartingGame, setIsStartingGame] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [gamesCatalog, setGamesCatalog] = useState(() => getGamesCatalog());

  const refreshGamesCatalog = useCallback(async () => {
    const remoteGames = await fetchPublicGamesCatalog();
    if (Array.isArray(remoteGames) && remoteGames.length > 0) {
      setDynamicGamesCatalog(remoteGames);
      setGamesCatalog(remoteGames);
    }
  }, []);

  useEffect(() => {
    refreshGamesCatalog();
  }, [refreshGamesCatalog]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setToastKey((k) => k + 1);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 2800);
  }, []);

  const triggerReactionFloat = useCallback((emoji, senderName) => {
    const id = `${Date.now()}-${Math.random()}`;
    const offset = Math.random();
    setFloatingReactions((prev) => [...prev.slice(-8), { id, emoji, senderName, offset }]);
    triggerHaptic('light');
    setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((item) => item.id !== id));
    }, 1600);
  }, []);

  const triggerNudgeVisual = useCallback(
    (senderName) => {
      setNudgeShake(true);
      triggerHaptic('warning');
      showToast(`${senderName || 'Pasanganmu'} mencolek kamu!`);
      if (nudgeTimerRef.current) clearTimeout(nudgeTimerRef.current);
      nudgeTimerRef.current = setTimeout(() => setNudgeShake(false), 500);
    },
    [showToast]
  );

  // Inisialisasi Telegram Mini App (auto-detect, fullscreen, safe-area, disableVerticalSwipes)
  useEffect(() => {
    if (!accountSession.allowed) return undefined;
    const cleanupTma = initTelegramMiniApp({
      onMetricsChange: (metrics) => setTmaMetrics(metrics),
      onThemeChange: (darkFromTg) => {
        if (!hasSavedNightMode()) {
          setIsNight(darkFromTg);
        }
      },
    });
    return cleanupTma;
  }, [accountSession.allowed]);

  // Sinkronisasi warna header/background/bottom bar Telegram mengikuti Light / Night Date Mode
  useEffect(() => {
    if (!accountSession.allowed) return;
    syncTelegramChromeColors(isNight);
  }, [accountSession.allowed, isNight]);

  // Aktifkan konfirmasi tutup hanya saat sedang berada di dalam Room / Game aktif atau Call Curhat
  useEffect(() => {
    if (!accountSession.allowed) return;
    const isInActiveRoom = Boolean(
      curhatCallFocused ||
      (roomState && (roomState.status === 'lobby' || roomState.status === 'playing'))
    );
    setTelegramClosingConfirmation(isInActiveRoom);
  }, [accountSession.allowed, roomState, curhatCallFocused]);

  const handleCurhatCallFocusChange = useCallback((focused) => {
    setCurhatCallFocused(Boolean(focused));
    if (focused) {
      const st = voiceRef.current?.getState()?.status;
      if (st === 'connected' || st === 'connecting' || st === 'incoming') {
        voiceRef.current?.endCall({ notifyPeer: true });
      }
    }
  }, []);

  // Keep-alive backend Render: Render Free sleep setelah 15 menit tanpa aktivitas,
  // jadi kita ping /healthz setiap 14 menit 30 detik (870.000 ms).
  useEffect(() => {
    if (!isRemoteApiConfigured()) return undefined;
    const KEEP_ALIVE_MS = (14 * 60 + 30) * 1000;
    let lastPingAt = Date.now();

    const doPing = () => {
      lastPingAt = Date.now();
      pingHealthRemote();
    };

    const intervalId = window.setInterval(doPing, KEEP_ALIVE_MS);
    const handleVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastPingAt >= KEEP_ALIVE_MS
      ) {
        doPing();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Sinkronisasi akun Telegram dengan Supabase Postgres (100% terisolasi per telegram_id)
  useEffect(() => {
    if (!accountSession.allowed) return undefined;
    let active = true;
    const localProfile = loadProfile();

    syncUserRemote({ lookupOnly: true }).then((remoteUser) => {
      if (!active) return;
      setIsAdmin(getIsAdmin());

      if (remoteUser) {
        // Server adalah sumber otoritatif untuk streak & total skor akun ini
        const serverStreak = {
          count: remoteUser.streakCount || 0,
          lastPlayedDate: remoteUser.lastPlayedDate || null,
          totalScore: remoteUser.totalScore || 0,
        };
        saveStreak(serverStreak);
        setStreak(serverStreak);

        if (remoteUser.profileCompleted && remoteUser.displayName) {
          const syncedProfile = {
            id: remoteUser.id,
            telegramId: remoteUser.telegramId || null,
            name: remoteUser.displayName,
            color: remoteUser.avatarColor || '#EF4444',
          };
          saveProfile(syncedProfile);
          setProfile(syncedProfile);
        } else if (localProfile?.name) {
          // User sudah pernah onboarding lokal di namespace akun ini, simpan ke server
          syncUserRemote({
            displayName: localProfile.name,
            avatarColor: localProfile.color || '#EF4444',
          }).then((saved) => {
            if (!active || !saved?.id) return;
            const enriched = {
              ...localProfile,
              id: saved.id,
              telegramId: saved.telegramId || null,
            };
            saveProfile(enriched);
            setProfile(enriched);
          });
        }
        return;
      }

      // Belum ada baris user di server; jika ada profil lokal milik akun ini, daftarkan ke server
      if (localProfile?.name) {
        syncUserRemote({
          displayName: localProfile.name,
          avatarColor: localProfile.color || '#EF4444',
        }).then((saved) => {
          if (!active || !saved?.id) return;
          const enriched = {
            ...localProfile,
            id: saved.id,
            telegramId: saved.telegramId || null,
          };
          saveProfile(enriched);
          setProfile(enriched);
        });
      }
    });

    return () => {
      active = false;
    };
  }, [accountSession.allowed, accountSession.accountKey]);

  // Inisialisasi RoomSyncService + VoiceCallService (WebRTC P2P)
  useEffect(() => {
    if (!accountSession.allowed) return undefined;
    cleanupStaleRoomSnapshots();
    const service = new RoomSyncService();
    syncRef.current = service;

    const voice = new VoiceCallService({
      sendSignal: (payload) => service.sendSignal(payload),
      onToast: (msg) => showToast(msg),
    });
    voiceRef.current = voice;
    if (remoteAudioRef.current) {
      voice.attachAudioElement(remoteAudioRef.current);
    }

    const unsubVoice = voice.onStateChange((nextVoice) => {
      setVoiceState({ ...nextVoice });
    });

    const unsubState = service.onStateChange((nextState) => {
      setRoomState({ ...nextState });
      if (nextState?.status !== 'recap') {
        setDismissedRecapId(null);
      }
    });

    const unsubEvents = service.onEvent((evt) => {
      if (evt.type === 'TOAST') showToast(evt.message);
      if (evt.type === 'GAME_SUGGESTION') {
        triggerHaptic('light');
      }
      if (evt.type === 'ROLE_CHANGED' && evt.role) {
        setMyRole(evt.role);
        if (service.roomCode) {
          saveActiveRoomSession({ roomCode: service.roomCode, role: evt.role });
        }
        if (evt.role === 'host') {
          voice.resetForNewRoom();
          triggerHaptic('success');
        }
      }
      if (evt.type === 'ROOM_NOT_FOUND') {
        log.warn('Event ROOM_NOT_FOUND', evt.message);
        clearActiveRoomSession();
        voice.resetForNewRoom();
        showToast(evt.message);
        setRoomState(null);
      }
      if (evt.type === 'PEER_AWAY') {
        const peerName =
          evt.role === 'host'
            ? service.state?.players?.host?.name
            : service.state?.players?.partner?.name;
        const label = peerName || 'Pasanganmu';
        voice.handlePeerOffline(`${label} keluar dari aplikasi. Panggilan diakhiri.`);
      }
      if (evt.type === 'PEER_ONLINE') {
        const peerName =
          evt.role === 'host'
            ? service.state?.players?.host?.name
            : service.state?.players?.partner?.name;
        if (peerName) {
          showToast(`${peerName} kembali online!`);
        }
      }
      if (evt.type === 'REACTION') {
        triggerReactionFloat(evt.emoji, evt.senderName);
      }
      if (evt.type === 'NUDGE') {
        triggerNudgeVisual(evt.senderName);
      }
      if (evt.type === 'RTC_SIGNAL') {
        voice.handleSignal(evt.payload);
      }
    });

    return () => {
      unsubVoice();
      unsubState();
      unsubEvents();
      voice.destroy();
      service.dispose();
      if (syncRef.current === service) {
        syncRef.current = null;
      }
      roomBusyRef.current = false;
      setIsRoomBusy(false);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (nudgeTimerRef.current) clearTimeout(nudgeTimerRef.current);
    };
  }, [accountSession.allowed, showToast, triggerReactionFloat, triggerNudgeVisual]);

  // Sinkronkan peran ke VoiceCallService & matikan panggilan hanya bila keluar ke mode non-sync
  useEffect(() => {
    voiceRef.current?.setRole(myRole);
  }, [myRole]);

  useEffect(() => {
    if (!roomState || roomState.mode !== 'sync' || !roomState.players?.partner) {
      const st = voiceRef.current?.getState()?.status;
      if (st && st !== 'idle') {
        voiceRef.current.resetForNewRoom();
      }
    }
  }, [roomState]);

  // Muat riwayat khusus milik akun terverifikasi ini dari Supabase Postgres
  useEffect(() => {
    if (!accountSession.allowed || !profile?.name) return undefined;
    let active = true;
    fetchRecapsRemote().then((remoteItems) => {
      if (!active || remoteItems === null) return;
      const merged = mergeRecapHistory(remoteItems, loadHistory());
      saveHistory(merged);
      setHistory(merged);
    });
    return () => {
      active = false;
    };
  }, [accountSession.allowed, accountSession.accountKey, profile?.id, profile?.name]);

  // Presence Grace Period saat pindah tab / minimize Telegram
  useEffect(() => {
    if (!accountSession.allowed) return undefined;
    const handleVisibility = () => {
      if (!syncRef.current) return;
      syncRef.current.setPresence(document.hidden ? 'away' : 'online');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    const handlePageHide = () => {
      const st = voiceRef.current?.getState()?.status;
      if (st === 'connected' || st === 'connecting' || st === 'incoming') {
        voiceRef.current?.endCall({ notifyPeer: true });
      }
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [accountSession.allowed]);

  const handleCreateRoom = useCallback(
    async (gameId = 'know-me', mood, initialStatus = 'lobby') => {
      const targetService = syncRef.current;
      if (!profile || !targetService || roomBusyRef.current) return;
      log.info('Membuat room baru', { gameId, mood, initialStatus });
      roomBusyRef.current = true;
      setIsRoomBusy(true);
      setHistoryRecapView(null);
      setDismissedRecapId(null);
      try {
        const res = await targetService.createRoom({
          profile,
          gameId,
          mood,
          status: initialStatus,
        });
        if (res?.aborted || syncRef.current !== targetService) return;
        const resolvedRole = res?.role || 'host';
        setMyRole(resolvedRole);
        if (res?.code) {
          saveActiveRoomSession({ roomCode: res.code, role: resolvedRole });
        }
        if (res?.state) {
          setRoomState({ ...res.state });
        }
        showToast(
          initialStatus === 'home'
            ? `Ruang Berdua ${res?.code || ''} siap!`
            : `Room ${res?.code || ''} siap!`
        );
      } catch (err) {
        if (syncRef.current === targetService) {
          log.error('Gagal membuat room', err);
          showToast(err?.message || 'Gagal membuat room.');
        }
      } finally {
        if (syncRef.current === targetService || syncRef.current === null) {
          roomBusyRef.current = false;
          setIsRoomBusy(false);
        }
      }
    },
    [profile, showToast]
  );

  const handleSuggestGame = useCallback(
    (gameId, gameTitle) => {
      if (!profile || !syncRef.current) return;
      syncRef.current.sendGameSuggestion(gameId, gameTitle, profile.name);
    },
    [profile]
  );

  const handleSelectGame = useCallback(
    (gameId, mood) => {
      if (roomState) {
        if (myRole === 'partner') {
          handleSuggestGame(gameId, gameId);
          return;
        }
        setDismissedRecapId(null);
        syncRef.current?.sendAction({
          type: 'OPEN_GAME_LOBBY',
          gameId,
          mood,
        });
        return;
      }
      handleCreateRoom(gameId, mood, 'lobby');
    },
    [roomState, myRole, handleSuggestGame, handleCreateRoom]
  );

  const handleJoinRoom = useCallback(
    async (code) => {
      const targetService = syncRef.current;
      if (!profile || !targetService || roomBusyRef.current) return { ok: false };
      log.info('Bergabung ke room', { code });
      roomBusyRef.current = true;
      setIsRoomBusy(true);
      setHistoryRecapView(null);
      showToast(`Mencari room ${code}...`);
      try {
        const res = await targetService.joinRoom({ code, profile });
        if (res?.aborted || syncRef.current !== targetService) {
          return { ok: false, aborted: true };
        }
        if (res?.ok) {
          const resolvedRole = res.role || 'partner';
          setMyRole(resolvedRole);
          saveActiveRoomSession({ roomCode: res.code, role: resolvedRole });
          if (res.state) {
            setRoomState({ ...res.state });
          }
          showToast(
            resolvedRole === 'host'
              ? `Kembali ke room ${res.code}!`
              : `Berhasil masuk room ${res.code}!`
          );
        }
        return res;
      } catch (err) {
        if (syncRef.current === targetService) {
          log.error('Gagal masuk room', { code, err });
          showToast(err?.message || `Gagal masuk room ${code}.`);
        }
        return { ok: false };
      } finally {
        if (syncRef.current === targetService || syncRef.current === null) {
          roomBusyRef.current = false;
          setIsRoomBusy(false);
        }
      }
    },
    [profile, showToast]
  );

  // Auto-join lewat ?room=XXXXX atau pulihkan sesi room terakhir saat reload
  useEffect(() => {
    if (!accountSession.allowed || !profile || !syncRef.current || roomState) {
      return undefined;
    }

    if (pendingRoomFromUrlRef.current) {
      const code = pendingRoomFromUrlRef.current;
      let cleanedUp = false;
      pendingRoomFromUrlRef.current = null;
      restoredRoomRef.current = true;

      handleJoinRoom(code).then((res) => {
        if (cleanedUp && res?.aborted && !pendingRoomFromUrlRef.current) {
          pendingRoomFromUrlRef.current = code;
        }
      });

      return () => {
        cleanedUp = true;
        if (syncRef.current === null && !pendingRoomFromUrlRef.current) {
          pendingRoomFromUrlRef.current = code;
        }
      };
    }

    if (!restoredRoomRef.current) {
      const saved = loadActiveRoomSession();
      restoredRoomRef.current = true;
      if (saved?.roomCode) {
        handleJoinRoom(saved.roomCode).then((res) => {
          if (res?.aborted) {
            restoredRoomRef.current = false;
          }
        });
      }
    }
    return undefined;
  }, [accountSession.allowed, profile, roomState, handleJoinRoom]);

  // Simpan Date Recap & update Streak otomatis saat sesi selesai
  useEffect(() => {
    if (roomState?.status === 'recap' && roomState.recap) {
      const recapId = roomState.recap.id;
      if (!savedRecapIdsRef.current.has(recapId)) {
        savedRecapIdsRef.current.add(recapId);
        const result = recordSessionComplete(roomState.recap);
        setStreak(result.streak);
        setHistory(result.history);
        triggerHaptic('success');

        saveRecapRemote(result.recap, { playedDate: getTodayISO() }).then((resp) => {
          if (resp?.user) {
            const serverStreak = {
              count: resp.user.streakCount || result.streak.count,
              lastPlayedDate: resp.user.lastPlayedDate || result.streak.lastPlayedDate,
              totalScore: resp.user.totalScore ?? result.streak.totalScore,
            };
            saveStreak(serverStreak);
            setStreak(serverStreak);
          }
        });
      }
    }
  }, [roomState]);

  const handleCurhatSessionComplete = useCallback((curhatRecap) => {
    if (!curhatRecap?.id || savedRecapIdsRef.current.has(curhatRecap.id)) return;
    savedRecapIdsRef.current.add(curhatRecap.id);

    const result = recordSessionComplete(curhatRecap);
    setStreak(result.streak);
    setHistory(result.history);

    saveRecapRemote(result.recap, { playedDate: getTodayISO() }).then((resp) => {
      if (resp?.user) {
        const serverStreak = {
          count: resp.user.streakCount || result.streak.count,
          lastPlayedDate: resp.user.lastPlayedDate || result.streak.lastPlayedDate,
          totalScore: resp.user.totalScore ?? result.streak.totalScore,
        };
        saveStreak(serverStreak);
        setStreak(serverStreak);
      }
    });
  }, []);

  const handleToggleNight = () => {
    setIsNight((prev) => {
      const next = !prev;
      saveNightMode(next);
      return next;
    });
  };

  const handleOnboardingComplete = async (newProfile) => {
    saveProfile(newProfile);
    setProfile(newProfile);
    showToast(`Selamat datang, ${newProfile.name}!`);

    const remoteUser = await syncUserRemote({
      displayName: newProfile.name,
      avatarColor: newProfile.color,
    });
    if (remoteUser?.id) {
      const enriched = {
        ...newProfile,
        id: remoteUser.id,
        telegramId: remoteUser.telegramId || null,
      };
      saveProfile(enriched);
      setProfile(enriched);

      const serverStreak = {
        count: remoteUser.streakCount || 0,
        lastPlayedDate: remoteUser.lastPlayedDate || null,
        totalScore: remoteUser.totalScore || 0,
      };
      saveStreak(serverStreak);
      setStreak(serverStreak);
    }
  };

  const handleLeaveRoom = useCallback(() => {
    voiceRef.current?.endCall({ notifyPeer: true });
    voiceRef.current?.resetForNewRoom();
    clearActiveRoomSession();
    syncRef.current?.leaveRoom();
    setRoomState(null);
    setDismissedRecapId(null);
    setActiveTab('home');
  }, []);

  const handleBackFromLobby = useCallback(() => {
    if (roomState?.mode === 'sync' && roomState?.players?.partner) {
      if (myRole === 'partner' && roomState?.presence?.host === 'away') {
        handleLeaveRoom();
        return;
      }
      syncRef.current?.sendAction({ type: 'BACK_TO_HOME' });
      setActiveTab('home');
      return;
    }
    handleLeaveRoom();
  }, [roomState?.mode, roomState?.players?.partner, roomState?.presence?.host, myRole, handleLeaveRoom]);

  const handleBackFromRecap = useCallback(() => {
    if (roomState?.mode === 'sync' && roomState?.players?.partner) {
      if (myRole === 'host') {
        syncRef.current?.sendAction({ type: 'BACK_TO_HOME' });
      } else if (roomState?.recap?.id) {
        setDismissedRecapId(roomState.recap.id);
      }
      setActiveTab('home');
      return;
    }
    handleLeaveRoom();
  }, [roomState?.mode, roomState?.players?.partner, roomState?.recap?.id, myRole, handleLeaveRoom]);

  const handleExitMiniApp = useCallback(() => {
    if (roomState) {
      handleLeaveRoom();
    }
    triggerHaptic('light');
    const closed = closeTelegramMiniApp();
    if (!closed) {
      window.close();
      showToast('Sesi selesai. Silakan tutup tab jika tidak tertutup otomatis.');
    }
  }, [roomState, handleLeaveRoom, showToast]);

  const handleStartGame = useCallback(async () => {
    if (startBusyRef.current) return;
    const requestedCount = [5, 10, 15, 20].includes(Number(roomState?.questionCount))
      ? Number(roomState.questionCount)
      : 5;
    if (
      roomState &&
      isRemoteApiConfigured() &&
      roomState.gameId !== 'color-match' &&
      roomState.gameId !== 'escape-room'
    ) {
      startBusyRef.current = true;
      setIsStartingGame(true);
      try {
        const res = await fetchQuestionDeckRemote({
          gameId: roomState.gameId,
          mood: roomState.mood,
          description: roomState.topicDescription || '',
          count: requestedCount,
        });
        if (res.data?.fallback && res.data?.message) {
          showToast(res.data.message);
        } else if (!res.ok && roomState.topicDescription?.trim()) {
          showToast('AI lagi istirahat, lanjut pakai bank soal pilihan.');
        }
        syncRef.current?.sendAction({
          type: 'START_GAME',
          generatedDeck: res.data?.items?.length ? res.data.items : null,
          questionCount: requestedCount,
        });
      } catch {
        if (roomState.topicDescription?.trim()) {
          showToast('AI lagi istirahat, lanjut pakai bank soal pilihan.');
        }
        syncRef.current?.sendAction({ type: 'START_GAME', questionCount: requestedCount });
      } finally {
        startBusyRef.current = false;
        setIsStartingGame(false);
      }
      return;
    }
    syncRef.current?.sendAction({ type: 'START_GAME', questionCount: requestedCount });
  }, [roomState, showToast]);

  const handleAction = useCallback((action) => {
    syncRef.current?.sendAction(action);
  }, []);

  const handleExitToLobby = useCallback(() => {
    if (
      myRole === 'partner' &&
      roomState?.mode === 'sync' &&
      roomState?.presence?.host === 'away'
    ) {
      handleLeaveRoom();
      return;
    }
    handleAction({ type: 'BACK_TO_LOBBY' });
  }, [myRole, roomState?.mode, roomState?.presence?.host, handleLeaveRoom, handleAction]);

  // Sinkronisasi native Telegram BackButton sesuai layar aktif
  useEffect(() => {
    if (!accountSession.allowed || !profile) {
      return bindTelegramBackButton(null);
    }
    if (showAdminPanel && isAdmin) {
      return bindTelegramBackButton(() => {
        setShowAdminPanel(false);
        setActiveTab('home');
      });
    }

    if (historyRecapView) {
      return bindTelegramBackButton(() => {
        setHistoryRecapView(null);
        setActiveTab('history');
      });
    }
    if (roomState?.status === 'lobby') {
      return bindTelegramBackButton(() => handleBackFromLobby());
    }
    if (roomState?.status === 'playing') {
      return bindTelegramBackButton(() => handleExitToLobby());
    }
    if (roomState?.status === 'recap') {
      return bindTelegramBackButton(() => handleBackFromRecap());
    }
    return bindTelegramBackButton(null);
  }, [accountSession.allowed, profile, showAdminPanel, isAdmin, historyRecapView, roomState?.status, handleBackFromLobby, handleExitToLobby, handleBackFromRecap]);

  // Jika dibuka di browser luar Telegram (produksi), tampilkan gerbang "Buka di Telegram"
  if (!accountSession.allowed) {
    return (
      <TelegramOnlyGate
        roomCode={pendingRoomFromUrlRef.current || ''}
        isNight={isNight}
      />
    );
  }

  const tgDefaultName = accountSession.tgUser?.first_name || '';

  const otherRole = myRole === 'host' ? 'partner' : 'host';
  const canUseVoice = Boolean(
    profile && roomState && roomState.mode === 'sync' && roomState.players?.partner
  );
  const partnerOnline = roomState?.presence?.[otherRole] === 'online';
  const autoCollapseVoice =
    !roomState ||
    roomState?.status === 'home' ||
    (roomState?.status === 'playing' &&
      (roomState?.gameId === 'color-match' || roomState?.gameId === 'escape-room'));

  const voiceDockElement = canUseVoice ? (
    <VoiceCallDock
      voiceState={voiceState}
      me={myRole === 'host' ? roomState.players.host : roomState.players.partner}
      partner={myRole === 'host' ? roomState.players.partner : roomState.players.host}
      voiceCode={roomState.roomCode}
      hasPartner={Boolean(roomState.players.partner)}
      partnerOnline={partnerOnline}
      autoCollapse={autoCollapseVoice}
      isLobby={roomState?.status === 'lobby'}
      onStartCall={() => {
        triggerHaptic('light');
        voiceRef.current?.startCall();
      }}
      onAcceptCall={() => {
        triggerHaptic('success');
        voiceRef.current?.acceptCall();
      }}
      onDismissIncoming={() => voiceRef.current?.dismissIncoming()}
      onToggleMute={() => {
        triggerHaptic('light');
        voiceRef.current?.toggleMute();
      }}
      onEndCall={() => {
        triggerHaptic('warning');
        voiceRef.current?.endCall({ notifyPeer: true });
      }}
      onUnlockAudio={() => voiceRef.current?.unlockRemoteAudio()}
    />
  ) : null;

  const renderContent = () => {
    if (!profile) {
      return (
        <OnboardingScreen
          defaultName={tgDefaultName}
          onComplete={handleOnboardingComplete}
        />
      );
    }

    if (showAdminPanel && isAdmin) {
      return (
        <AdminPanelScreen
          isNight={isNight}
          onToggleNight={handleToggleNight}
          onBack={() => {
            setShowAdminPanel(false);
            setActiveTab('home');
          }}
          onToast={showToast}
          onCatalogUpdated={refreshGamesCatalog}
        />
      );
    }

    if (historyRecapView) {
      return (
        <DateRecapScreen
          recap={historyRecapView}
          isNight={isNight}
          onToggleNight={handleToggleNight}
          canPlayAgain={false}
          fromHistory
          onGoHome={() => {
            setHistoryRecapView(null);
            setActiveTab('history');
          }}
          onToast={showToast}
        />
      );
    }

    const isRecapVisible =
      roomState?.status === 'recap' &&
      roomState?.recap &&
      dismissedRecapId !== roomState.recap.id;

    if (roomState && roomState.status !== 'home') {
      if (roomState.status === 'lobby') {
        return (
          <LobbyScreen
            roomState={roomState}
            myRole={myRole}
            isNight={isNight}
            isStartingGame={isStartingGame}
            onToggleNight={handleToggleNight}
            onAction={handleAction}
            onStartGame={handleStartGame}
            onLeave={handleBackFromLobby}
            onCopyToast={showToast}
            onReact={(emoji) => syncRef.current?.sendReaction(emoji, profile.name)}
            onNudge={() => syncRef.current?.sendNudge(profile.name)}
          />
        );
      }

      if (roomState.status === 'playing') {
        return (
          <ActiveGameShell
            roomState={roomState}
            myRole={myRole}
            isNight={isNight}
            onToggleNight={handleToggleNight}
            onAction={handleAction}
            onExitToLobby={handleExitToLobby}
            onLeaveRoom={handleLeaveRoom}
            onReact={(emoji) => syncRef.current?.sendReaction(emoji, profile.name)}
            onNudge={() => syncRef.current?.sendNudge(profile.name)}
          />
        );
      }

      if (isRecapVisible) {
        return (
          <DateRecapScreen
            recap={{ ...roomState.recap, streakAtTime: streak.count || 1 }}
            isNight={isNight}
            onToggleNight={handleToggleNight}
            canPlayAgain={myRole === 'host' || roomState.mode === 'pass'}
            onPlayAgain={() => handleAction({ type: 'BACK_TO_LOBBY' })}
            onGoHome={handleBackFromRecap}
            onToast={showToast}
          />
        );
      }
    }

    const adminHeaderButton = isAdmin ? (
      <button
        type="button"
        onClick={() => setShowAdminPanel(true)}
        aria-label="Buka Admin Panel"
        title="Admin Panel"
        className="w-12 h-12 rounded-[16px] flex items-center justify-center bg-[#EFF6FF] dark:bg-[#1E3A8A]/50 border-2 border-[#93C5FD] dark:border-[#1D4ED8] text-[#3B82F6] shadow-[0_4px_0_0_#93C5FD] dark:shadow-[0_4px_0_0_#1E3A8A] active:translate-y-[2px]"
      >
        <Shield className="w-5 h-5" strokeWidth={2.25} />
      </button>
    ) : null;

    return (
      <>
        {activeTab === 'home' && (
          <HomeTab
            profile={profile}
            streak={streak}
            isNight={isNight}
            isRoomBusy={isRoomBusy}
            roomState={roomState}
            myRole={myRole}
            onToggleNight={handleToggleNight}
            onCreateCoupleRoom={() => handleCreateRoom('know-me', undefined, 'home')}
            onJoinRoom={handleJoinRoom}
            onQuickPlay={(gameId) => handleSelectGame(gameId)}
            onSuggestGame={handleSuggestGame}
            onLeaveRoom={handleLeaveRoom}
            onExitMiniApp={handleExitMiniApp}
            onCopyToast={showToast}
            headerRightSlot={adminHeaderButton}
          />
        )}
        {activeTab === 'games' && (
          <GamesTab
            isNight={isNight}
            isRoomBusy={isRoomBusy}
            roomState={roomState}
            myRole={myRole}
            onToggleNight={handleToggleNight}
            streakCount={streak.count}
            gamesCatalog={gamesCatalog}
            onSelectGame={(gameId, mood) => handleSelectGame(gameId, mood)}
            onSuggestGame={handleSuggestGame}
            headerRightSlot={adminHeaderButton}
          />
        )}
        {activeTab === 'history' && (
          <HistoryTab
            history={history}
            streakCount={streak.count}
            isNight={isNight}
            onToggleNight={handleToggleNight}
            onOpenRecap={(recap) => setHistoryRecapView(recap)}
            onGoToGames={() => setActiveTab('games')}
            headerRightSlot={adminHeaderButton}
          />
        )}
        {activeTab === 'curhat' && (
          <CurhatTab
            profile={profile}
            isNight={isNight}
            onToggleNight={handleToggleNight}
            onToast={showToast}
            onGoToGames={() => setActiveTab('games')}
            onCallFocusChange={handleCurhatCallFocusChange}
            onSessionComplete={handleCurhatSessionComplete}
            headerRightSlot={adminHeaderButton}
          />
        )}
        {!curhatCallFocused && (
          <BottomNav activeTab={activeTab} onChange={setActiveTab} />
        )}
      </>
    );
  };

  return (
    <MobileFrame isNight={isNight} nudgeShake={nudgeShake} tmaMetrics={tmaMetrics}>
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
      <ToastBanner
        toast={toast}
        toastKey={toastKey}
        floatingReactions={floatingReactions}
      />
      {!curhatCallFocused && voiceDockElement}
      {renderContent()}
    </MobileFrame>
  );
}
