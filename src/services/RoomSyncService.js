import { getGameById } from '../constants/games';
import { isAnswerMatch } from '../utils/dbGameHelpers';
import {
  KNOW_ME_DECKS,
  HONEST_CARDS_DECKS,
  TRUTH_OR_DARE_DECKS,
  LOVE_MATCH_DECKS,
  IQ_DUEL_QUESTIONS,
  ESCAPE_ROOM_STAGES,
  BOT_REPLIES_TRUTH_DARE,
  BOT_NOTES_HONEST,
  FRIENDLY_SKIP_MESSAGES,
} from '../constants/decks';
import {
  generateTargetColors,
  generateBotColorGuess,
  calculateColorSimilarity,
} from '../utils/colorMath';
import { generateRoomCode } from '../utils/roomCode';
import { saveRoomSnapshot, loadRoomSnapshot } from '../utils/storage';
import { createLogger } from '../utils/logger';
import {
  createRoomRemote,
  isRemoteApiConfigured,
  joinRoomRemote,
  leaveRoomRemote,
  requestRoomWsTicketRemote,
} from './apiService';

const log = createLogger('RoomSync');

function resolveWebSocketUrl(raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (typeof window === 'undefined') return val;
  if (val.startsWith('/')) {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}${val}`;
  }
  if (
    window.location.protocol === 'https:' &&
    /^ws:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(val)
  ) {
    return `wss://${window.location.host}/ws`;
  }
  return val;
}

const shuffle = (arr) => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const ALLOWED_QUESTION_COUNTS = [5, 10, 15, 20];

function normalizeQuestionCount(val) {
  const num = Number(val);
  if (ALLOWED_QUESTION_COUNTS.includes(num)) return num;
  return 5;
}

function collectMoodDeck(deckMap, preferredMood, getKey = (item) => item.id || item) {
  const primary = deckMap[preferredMood] || [];
  const seen = new Set(primary.map(getKey));
  const extras = [];
  Object.entries(deckMap).forEach(([m, list]) => {
    if (m === preferredMood || !Array.isArray(list)) return;
    list.forEach((item) => {
      const k = getKey(item);
      if (!seen.has(k)) {
        seen.add(k);
        extras.push(item);
      }
    });
  });
  return [...shuffle(primary), ...shuffle(extras)];
}

function buildInitialGameState(
  gameId,
  mood,
  customQuestions = [],
  hostName = 'Kamu',
  partnerName = 'Pasangan',
  softTimer = true,
  generatedDeck = null,
  questionCount = 5
) {
  const requestedCount = normalizeQuestionCount(questionCount);
  const deckItems = Array.isArray(generatedDeck) && generatedDeck.length > 0 ? generatedDeck : null;

  if (gameId === 'know-me') {
    const baseDeck = deckItems
      ? deckItems
          .filter((q) => q.questionText && Array.isArray(q.options) && q.options.length === 4)
          .map((q) => ({
            id: q.id,
            question: q.questionText,
            options: q.options,
            answerType: 'choice',
            isAI: q.source === 'ai',
          }))
      : collectMoodDeck(KNOW_ME_DECKS, mood || 'santai').map((q) => ({
          ...q,
          answerType: 'choice',
        }));

    const customCards = customQuestions
      .filter((q) => q.text?.trim())
      .map((q, idx) => ({
        id: `custom-km-${idx}-${q.id}`,
        question: q.text.trim(),
        options: [],
        answerType: 'text',
        isCustom: true,
      }));
    const targetTotal = Math.max(requestedCount, customCards.length);
    const combined = [...customCards, ...(deckItems ? baseDeck : shuffle(baseDeck))].slice(0, targetTotal);
    return {
      type: 'know-me',
      roundIndex: 0,
      totalRounds: combined.length,
      phase: 'answering',
      subjectRole: 'host',
      cards: combined,
      answers: { host: null, partner: null },
      matches: 0,
      manualMatchAwarded: false,
      history: [],
      hostName,
      partnerName,
    };
  }

  if (gameId === 'honest-cards') {
    const baseDeck = deckItems
      ? deckItems.map((q) => q.questionText).filter(Boolean)
      : collectMoodDeck(HONEST_CARDS_DECKS, mood || 'deep', (item) => item);
    const aiTexts = deckItems
      ? deckItems.filter((q) => q.source === 'ai').map((q) => q.questionText)
      : [];
    const customTexts = customQuestions.map((q) => q.text.trim()).filter(Boolean);
    const targetTotal = Math.max(requestedCount, customTexts.length);
    const cards = [...customTexts, ...baseDeck].slice(0, targetTotal);
    return {
      type: 'honest-cards',
      cardIndex: 0,
      totalCards: cards.length,
      turnRole: 'host',
      cards,
      aiTexts,
      notes: [],
      currentNote: '',
    };
  }

  if (gameId === 'truth-or-dare') {
    const preferred = mood || 'santai';
    const fallbackTruthMap = Object.fromEntries(
      Object.entries(TRUTH_OR_DARE_DECKS).map(([k, v]) => [k, v.truth || []])
    );
    const fallbackDareMap = Object.fromEntries(
      Object.entries(TRUTH_OR_DARE_DECKS).map(([k, v]) => [k, v.dare || []])
    );
    const aiTruths = deckItems
      ? deckItems.filter((q) => q.category === 'truth').map((q) => q.questionText).filter(Boolean)
      : [];
    const aiDares = deckItems
      ? deckItems.filter((q) => q.category === 'dare').map((q) => q.questionText).filter(Boolean)
      : [];
    const truthBase =
      aiTruths.length > 0
        ? [...aiTruths, ...collectMoodDeck(fallbackTruthMap, preferred, (item) => item)]
        : collectMoodDeck(fallbackTruthMap, preferred, (item) => item);
    const dareBase =
      aiDares.length > 0
        ? [...aiDares, ...collectMoodDeck(fallbackDareMap, preferred, (item) => item)]
        : collectMoodDeck(fallbackDareMap, preferred, (item) => item);
    const aiTexts = deckItems
      ? deckItems.filter((q) => q.source === 'ai').map((q) => q.questionText)
      : [];
    const customTexts = customQuestions.map((q) => q.text.trim()).filter(Boolean);
    return {
      type: 'truth-or-dare',
      roundIndex: 0,
      totalRounds: requestedCount,
      turnRole: 'host',
      phase: 'choose',
      choice: null,
      currentPrompt: '',
      botReply: '',
      skipMessage: '',
      truthPool: [...customTexts, ...truthBase],
      darePool: dareBase,
      aiTexts,
      scores: { host: 0, partner: 0 },
      completedHighlights: [],
    };
  }

  if (gameId === 'love-match') {
    const baseDeck = deckItems
      ? deckItems
          .filter((q) => q.questionText && Array.isArray(q.options) && q.options.length === 2)
          .map((q) => ({
            id: q.id,
            prompt: q.questionText,
            optionA: q.options[0],
            optionB: q.options[1],
            answerType: 'choice',
            isAI: q.source === 'ai',
          }))
      : collectMoodDeck(LOVE_MATCH_DECKS, mood || 'romantis').map((q) => ({
          ...q,
          answerType: 'choice',
        }));

    const customPairs = customQuestions
      .filter((q) => q.text?.trim())
      .map((q, idx) => ({
        id: `custom-lm-${idx}-${q.id}`,
        prompt: q.text.trim(),
        answerType: 'text',
        isCustom: true,
      }));
    const targetTotal = Math.max(requestedCount, customPairs.length);
    const cards = [...customPairs, ...baseDeck].slice(0, targetTotal);
    return {
      type: 'love-match',
      roundIndex: 0,
      totalRounds: cards.length,
      phase: 'picking', // picking | reveal
      cards,
      picks: { host: null, partner: null },
      matches: 0,
      manualMatchAwarded: false,
      history: [],
    };
  }

  if (gameId === 'iq-duel') {
    const bank = deckItems
      ? deckItems
          .filter(
            (q) =>
              q.questionText &&
              Array.isArray(q.options) &&
              q.options.length === 4 &&
              typeof q.correctIndex === 'number'
          )
          .map((q) => ({
            id: q.id,
            category: q.category || 'Logika',
            question: q.questionText,
            options: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation || '',
            isAI: q.source === 'ai',
          }))
      : IQ_DUEL_QUESTIONS;
    const questions = (deckItems ? bank : shuffle(bank.length > 0 ? bank : IQ_DUEL_QUESTIONS)).slice(
      0,
      requestedCount
    );
    return {
      type: 'iq-duel',
      roundIndex: 0,
      totalRounds: questions.length,
      phase: 'answering', // answering | reveal
      softTimerEnabled: Boolean(softTimer),
      questions,
      answers: { host: null, partner: null }, // { optionIndex, fast }
      scores: { host: 0, partner: 0 },
      correctCounts: { host: 0, partner: 0 },
      history: [],
    };
  }

  if (gameId === 'escape-room') {
    return {
      type: 'escape-room',
      stageIndex: 0,
      totalStages: ESCAPE_ROOM_STAGES.length,
      stages: ESCAPE_ROOM_STAGES,
      phase: 'solving', // solving | unlocked
      currentCode: '',
      attempts: 0,
      hintsUsed: 0,
      hintRevealed: false,
      botClueShared: false,
      feedback: '',
    };
  }

  if (gameId !== 'color-match') {
    const meta = getGameById(gameId);
    const arenaType = meta?.arenaType || 'db-quiz';
    const questions = Array.isArray(deckItems) ? deckItems.slice(0, requestedCount) : [];
    return {
      type: arenaType,
      gameId,
      roundIndex: 0,
      totalRounds: Math.max(1, questions.length),
      phase: 'answering',
      questions,
      answers: { host: null, partner: null },
      revealedSlots: {},
      scores: { host: 0, partner: 0 },
      correctCounts: { host: 0, partner: 0 },
      history: [],
    };
  }

  // color-match
  const targets = generateTargetColors(5);
  return {
    type: 'color-match',
    roundIndex: 0,
    totalRounds: 5,
    phase: 'memorize',
    softTimerEnabled: Boolean(softTimer),
    targets,
    guesses: { host: null, partner: null },
    scores: { host: 0, partner: 0 },
    roundResults: [],
  };
}

/**
 * RoomSyncService — Abstraksi State Sinkronisasi (Siap WebSocket)
 * Driver default: BroadcastChannel (2 tab) + Pass-and-Play + BotSimulator.
 * Host bertindak sebagai sumber otoritatif tunggal untuk mencegah split-brain.
 */
export class RoomSyncService {
  constructor() {
    this.channel = null;
    this.ws = null;
    this.wsUrl = resolveWebSocketUrl(import.meta.env?.VITE_WS_URL);
    this.reconnectTimer = null;
    this.reconnectAttempt = 0;
    this.shouldReconnect = false;
    this.pendingQueue = [];
    this.pendingJoinProfile = null;
    this.skipInitialHostSync = false;
    this._disposed = false;
    this._opSeq = 0;
    this._abortController = null;

    this.role = 'host';
    this.roomCode = null;
    this.state = null;
    this.stateListeners = new Set();
    this.eventListeners = new Set();
    this.botTimers = new Set();
    this.joinTimeout = null;
  }

  get transportMode() {
    return this.wsUrl ? 'websocket' : 'broadcast';
  }

  onStateChange(cb) {
    this.stateListeners.add(cb);
    if (this.state) cb(this.state);
    return () => this.stateListeners.delete(cb);
  }

  onEvent(cb) {
    this.eventListeners.add(cb);
    return () => this.eventListeners.delete(cb);
  }

  _emitState() {
    if (!this.state) return;
    if (this.roomCode && this.role === 'host') {
      saveRoomSnapshot(this.roomCode, this.state);
    }
    this.stateListeners.forEach((cb) => cb(this.state));
  }

  _emitEvent(evt) {
    this.eventListeners.forEach((cb) => cb(evt));
  }

  _clearBotTimers() {
    this.botTimers.forEach((t) => clearTimeout(t));
    this.botTimers.clear();
  }

  _scheduleBot(fn, delayMs) {
    const id = setTimeout(() => {
      this.botTimers.delete(id);
      fn();
    }, delayMs);
    this.botTimers.add(id);
  }

  _closeTransport() {
    this.shouldReconnect = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onerror = null;
      this.ws.onclose = null;
      try {
        this.ws.close(1000, 'client_closed');
      } catch {
        // Abaikan
      }
      this.ws = null;
    }
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
    this.pendingQueue = [];
  }

  _openTransport(code, role, wsTicket = '') {
    this._closeTransport();

    if (this.wsUrl) {
      this.shouldReconnect = true;
      this.reconnectAttempt = 0;
      this._connectWebSocket(code, role, wsTicket);
      return;
    }

    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(`duaan_room_${code}`);
      this.channel.onmessage = (e) => this._handleChannelMessage(e.data);
    }
  }

  async _connectWebSocket(code, role, initialTicket = '') {
    let ticket = initialTicket;
    let resolvedRole = role;

    if (!ticket && isRemoteApiConfigured()) {
      const ticketRes = await requestRoomWsTicketRemote(code);
      if (!this.shouldReconnect || this.roomCode !== code || ticketRes.aborted) {
        return;
      }
      if (!ticketRes.ok) {
        if (ticketRes.status === 404 || ticketRes.status === 403) {
          this.shouldReconnect = false;
          this._emitEvent({
            type: 'ROOM_NOT_FOUND',
            message: ticketRes.error || `Room ${code} tidak ditemukan atau sudah berakhir.`,
          });
          return;
        }
        const delay = Math.min(10000, 1000 * Math.pow(2, this.reconnectAttempt));
        this.reconnectAttempt += 1;
        this.reconnectTimer = setTimeout(() => {
          if (this.shouldReconnect && this.roomCode === code) {
            this._connectWebSocket(code, this.role);
          }
        }, delay);
        return;
      }
      ticket = ticketRes.data.wsTicket;
      if (ticketRes.data.role && ticketRes.data.role !== this.role) {
        resolvedRole = ticketRes.data.role;
        this.role = resolvedRole;
        this._emitEvent({ type: 'ROLE_CHANGED', role: resolvedRole });
      }
    }

    if (!this.shouldReconnect || this.roomCode !== code) return;

    const sep = this.wsUrl.includes('?') ? '&' : '?';
    const endpoint = ticket
      ? `${this.wsUrl}${sep}ticket=${encodeURIComponent(ticket)}`
      : `${this.wsUrl}${sep}room=${encodeURIComponent(code)}&role=${encodeURIComponent(resolvedRole)}`;
    log.info('Menghubungkan WebSocket', { code, role: resolvedRole, hasTicket: Boolean(ticket) });

    try {
      const socket = new WebSocket(endpoint);
      this.ws = socket;

      socket.onopen = () => {
        const wasReconnect = this.reconnectAttempt > 0;
        this.reconnectAttempt = 0;
        log.info('WebSocket terhubung', { code, role: this.role, wasReconnect, queued: this.pendingQueue.length });

        // Flush pesan tertunda
        while (this.pendingQueue.length > 0 && socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify(this.pendingQueue.shift()));
        }

        // Saat reconnect sebagai Host, kirim state terbaru ke server/Redis.
        // Saat koneksi pertama setelah REST createRoom, server sudah menyimpan initial state.
        if (this.role === 'host' && this.state) {
          if (this.skipInitialHostSync) {
            this.skipInitialHostSync = false;
          } else {
            this._post({ type: 'STATE_SYNC', state: this.state });
          }
        } else if (this.role === 'partner' && this.pendingJoinProfile) {
          this._post({ type: 'JOIN_REQUEST', player: this.pendingJoinProfile });
        }

        if (wasReconnect) {
          this._emitEvent({ type: 'TOAST', message: 'Tersambung kembali ke room!' });
        }
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          log.debug('WS pesan masuk', { type: data?.type, role: this.role, code });
          this._handleChannelMessage(data);
        } catch {
          // Abaikan payload non-JSON
        }
      };

      socket.onclose = (evt) => {
        log.warn('WebSocket tertutup', { code, role: this.role, wsCode: evt?.code, reason: evt?.reason });
        if (!this.shouldReconnect || this.roomCode !== code) return;
        const delay = Math.min(10000, 1000 * Math.pow(2, this.reconnectAttempt));
        this.reconnectAttempt += 1;
        if (this.reconnectAttempt === 1) {
          this._emitEvent({ type: 'TOAST', message: 'Koneksi terputus, menyambung ulang...' });
        }
        this.reconnectTimer = setTimeout(() => {
          if (this.shouldReconnect && this.roomCode === code) {
            this._connectWebSocket(code, this.role);
          }
        }, delay);
      };

      socket.onerror = (err) => {
        log.error('WebSocket error', { code, role: this.role, err });
      };
    } catch (err) {
      log.error('Gagal inisialisasi WebSocket', err);
      this._emitEvent({ type: 'TOAST', message: 'Gagal menyambung ke server WebSocket.' });
    }
  }

  _post(msg) {
    if (this.wsUrl) {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify(msg));
      } else {
        this.pendingQueue.push(msg);
      }
      return;
    }
    if (this.channel) {
      this.channel.postMessage(msg);
    }
  }

  async createRoom({ profile, gameId = 'know-me', mood, status = 'lobby' }) {
    if (this._disposed) return { aborted: true };
    this.destroy();
    const opId = this._opSeq;
    const gameMeta = getGameById(gameId);
    const chosenMood = mood || gameMeta.defaultMood || 'santai';
    const initialStatus = status === 'home' ? 'home' : 'lobby';

    if (isRemoteApiConfigured()) {
      const controller = new AbortController();
      this._abortController = controller;
      const res = await createRoomRemote({
        gameId: gameMeta.id,
        mood: chosenMood,
        status: initialStatus,
        displayName: profile.name,
        avatarColor: profile.color,
        signal: controller.signal,
      });
      if (this._abortController === controller) {
        this._abortController = null;
      }
      if (this._disposed || this._opSeq !== opId || res.aborted) {
        return { aborted: true };
      }
      if (!res.ok || !res.data?.roomCode || !res.data?.state) {
        throw new Error(res.error || 'Gagal membuat room di server.');
      }
      this.roomCode = res.data.roomCode;
      this.role = res.data.role || 'host';
      this.state = res.data.state;
      this.skipInitialHostSync = true;
      this._openTransport(this.roomCode, this.role, res.data.wsTicket || '');
      this._emitState();
      return { code: this.roomCode, role: this.role, state: this.state };
    }

    const code = generateRoomCode();
    this.roomCode = code;
    this.role = 'host';

    this.state = {
      roomCode: code,
      mode: 'sync',
      status: initialStatus,
      gameId: gameMeta.id,
      mood: chosenMood,
      questionCount: 5,
      softTimerEnabled: true,
      autoCallEnabled: false,
      topicDescription: '',
      customQuestions: [],
      players: {
        host: { name: profile.name, color: profile.color, ready: true },
        partner: null,
      },
      presence: {
        host: 'online',
        partner: 'offline',
      },
      passActiveRole: 'host',
      passHandoffPending: false,
      game: null,
      recap: null,
    };

    this._openTransport(code, 'host');
    this._broadcastState();
    return { code, role: 'host', state: this.state };
  }

  async joinRoom({ code, profile }) {
    if (this._disposed) return { ok: false, aborted: true };
    this.destroy();
    const opId = this._opSeq;
    const cleanCode = String(code || '').trim().toUpperCase();

    if (isRemoteApiConfigured()) {
      const controller = new AbortController();
      this._abortController = controller;
      const res = await joinRoomRemote({
        code: cleanCode,
        displayName: profile.name,
        avatarColor: profile.color,
        signal: controller.signal,
      });
      if (this._abortController === controller) {
        this._abortController = null;
      }
      if (this._disposed || this._opSeq !== opId || res.aborted) {
        return { ok: false, aborted: true };
      }
      if (!res.ok || !res.data?.state) {
        const errMessage =
          res.error ||
          `Room ${cleanCode} tidak ditemukan. Pastikan kode 5 huruf benar dan Host sudah membuat room.`;
        this._emitEvent({
          type: 'ROOM_NOT_FOUND',
          message: errMessage,
        });
        return { ok: false, error: errMessage };
      }

      this.roomCode = res.data.roomCode || cleanCode;
      this.role = res.data.role || 'partner';
      this.state = res.data.state;
      this.skipInitialHostSync = this.role === 'host';
      this._openTransport(this.roomCode, this.role, res.data.wsTicket || '');
      this._emitState();
      return { ok: true, code: this.roomCode, role: this.role, state: this.state };
    }

    this.roomCode = cleanCode;
    this.role = 'partner';
    this.pendingJoinProfile = { name: profile.name, color: profile.color };

    this._openTransport(cleanCode, 'partner');

    if (!this.wsUrl) {
      this._post({
        type: 'JOIN_REQUEST',
        player: this.pendingJoinProfile,
      });
    }

    const timeoutMs = this.wsUrl ? 5000 : 1400;
    this.joinTimeout = setTimeout(() => {
      if (!this.state) {
        const snapshot = loadRoomSnapshot(cleanCode);
        if (!this.wsUrl && snapshot && snapshot.status !== 'recap') {
          this._emitEvent({
            type: 'ROOM_NOT_FOUND',
            message: `Host room ${cleanCode} sedang tidak aktif di tab lain.`,
          });
        } else {
          this._emitEvent({
            type: 'ROOM_NOT_FOUND',
            message: `Room ${cleanCode} tidak ditemukan. Pastikan kode 5 huruf benar dan Host sudah membuat room.`,
          });
        }
      }
    }, timeoutMs);
    return { ok: true, code: cleanCode, role: 'partner' };
  }

  _handleChannelMessage(msg) {
    if (!msg || !msg.type) return;

    if (msg.type === 'ROOM_ERROR') {
      log.warn('ROOM_ERROR diterima', msg);
      this.shouldReconnect = false;
      if (this.joinTimeout) {
        clearTimeout(this.joinTimeout);
        this.joinTimeout = null;
      }
      this._emitEvent({
        type: 'ROOM_NOT_FOUND',
        message: msg.message || 'Room tidak ditemukan.',
      });
      return;
    }

    if (this.role === 'host') {
      if (msg.type === 'STATE_SYNC' && msg.state) {
        const hadPartner = Boolean(this.state?.players?.partner);
        this.state = msg.state;
        this._emitState();
        if (!hadPartner && msg.state?.players?.partner?.name) {
          this._emitEvent({
            type: 'TOAST',
            message: `${msg.state.players.partner.name} baru saja masuk room!`,
          });
        }
      } else if (msg.type === 'JOIN_REQUEST' && this.state) {
        this.state = {
          ...this.state,
          mode: 'sync',
          players: {
            ...this.state.players,
            partner: { name: msg.player.name, color: msg.player.color, ready: true },
          },
          presence: { ...this.state.presence, partner: 'online' },
        };
        this._broadcastState();
        this._emitEvent({ type: 'TOAST', message: `${msg.player.name} baru saja masuk room!` });
      } else if (msg.type === 'PARTNER_ACTION') {
        this._applyAction(msg.action, 'partner');
      } else if (msg.type === 'PRESENCE' && this.state) {
        const prevStatus = this.state.presence?.partner;
        this.state = {
          ...this.state,
          presence: { ...this.state.presence, partner: msg.status },
        };
        this._broadcastState();
        if (msg.status === 'away' && prevStatus !== 'away') {
          this._emitEvent({ type: 'PEER_AWAY', role: 'partner' });
        } else if (msg.status === 'online' && prevStatus === 'away') {
          this._emitEvent({ type: 'PEER_ONLINE', role: 'partner' });
        }
      } else if (msg.type === 'PLAYER_LEFT' && this.state) {
        const nextStatus =
          this.state.status === 'playing' && this.state.mode === 'sync'
            ? 'lobby'
            : this.state.status;
        this.state = {
          ...this.state,
          status: nextStatus,
          game: nextStatus === 'lobby' && this.state.status === 'playing' ? null : this.state.game,
          recap: nextStatus === 'lobby' && this.state.status === 'playing' ? null : this.state.recap,
          players: { ...this.state.players, partner: null },
          presence: { ...this.state.presence, partner: 'offline' },
        };
        this._broadcastState();
        this._emitEvent({ type: 'PEER_AWAY', role: 'partner' });
        this._emitEvent({ type: 'TOAST', message: 'Pasanganmu keluar dari room.' });
      } else if (msg.type === 'GAME_SUGGESTION') {
        this._emitEvent({
          type: 'TOAST',
          message: `${msg.senderName || 'Pasanganmu'} mengajak main ${msg.gameTitle || 'game'}!`,
        });
        this._emitEvent(msg);
      } else if (msg.type === 'REACTION' || msg.type === 'NUDGE' || msg.type === 'RTC_SIGNAL') {
        this._emitEvent(msg);
      }
      return;
    }

    if (this.role === 'partner') {
      if (msg.type === 'HOST_PROMOTED') {
        if (this.joinTimeout) {
          clearTimeout(this.joinTimeout);
          this.joinTimeout = null;
        }
        this.role = 'host';
        if (msg.state) {
          this.state = msg.state;
        }
        this._emitEvent({
          type: 'ROLE_CHANGED',
          role: 'host',
          previousHostName: msg.previousHostName || 'Host',
        });
        this._emitEvent({
          type: 'TOAST',
          message: `${msg.previousHostName || 'Host'} keluar dari room — sekarang kamu jadi Host!`,
        });
        this._emitState();
        return;
      }
      if (msg.type === 'STATE_SYNC') {
        if (this.joinTimeout) {
          clearTimeout(this.joinTimeout);
          this.joinTimeout = null;
        }
        this.state = msg.state;
        this._emitState();
      } else if (msg.type === 'PRESENCE' && this.state && msg.role === 'host') {
        const prevStatus = this.state.presence?.host;
        this.state = {
          ...this.state,
          presence: { ...this.state.presence, host: msg.status },
        };
        this._emitState();
        if (msg.status === 'away' && prevStatus !== 'away') {
          this._emitEvent({ type: 'PEER_AWAY', role: 'host' });
        } else if (msg.status === 'online' && prevStatus === 'away') {
          this._emitEvent({ type: 'PEER_ONLINE', role: 'host' });
        }
      } else if (msg.type === 'PLAYER_LEFT') {
        if (!isRemoteApiConfigured() && this.state && msg.role === 'host') {
          const prevHostName = this.state.players?.host?.name || 'Host';
          const promotedPlayers = {
            host: this.state.players?.partner
              ? { ...this.state.players.partner, ready: true }
              : { name: 'Host', color: '#3B82F6', ready: true },
            partner: null,
          };
          const nextStatus = this.state.status === 'playing' ? 'lobby' : this.state.status;
          this.role = 'host';
          this.state = {
            ...this.state,
            status: nextStatus,
            game: nextStatus === 'lobby' && this.state.status === 'playing' ? null : this.state.game,
            recap: nextStatus === 'lobby' && this.state.status === 'playing' ? null : this.state.recap,
            players: promotedPlayers,
            presence: { host: 'online', partner: 'offline' },
          };
          this._emitEvent({ type: 'ROLE_CHANGED', role: 'host', previousHostName: prevHostName });
          this._emitEvent({
            type: 'TOAST',
            message: `${prevHostName} keluar dari room — sekarang kamu jadi Host!`,
          });
          this._broadcastState();
          return;
        }
        if (this.state) {
          this.state = {
            ...this.state,
            presence: { ...this.state.presence, host: 'away' },
          };
          this._emitState();
        }
        this._emitEvent({ type: 'PEER_AWAY', role: 'host' });
        this._emitEvent({ type: 'TOAST', message: 'Host meninggalkan room.' });
      } else if (msg.type === 'GAME_SUGGESTION') {
        this._emitEvent({
          type: 'TOAST',
          message: `${msg.senderName || 'Pasanganmu'} mengajak main ${msg.gameTitle || 'game'}!`,
        });
        this._emitEvent(msg);
      } else if (msg.type === 'REACTION' || msg.type === 'NUDGE' || msg.type === 'RTC_SIGNAL') {
        this._emitEvent(msg);
      }
    }
  }

  _broadcastState() {
    this._emitState();
    if (this.role === 'host') {
      this._post({ type: 'STATE_SYNC', state: this.state });
    }
  }

  sendAction(action) {
    if (!this.state) return;

    if (this.state.mode === 'pass' || this.role === 'host') {
      const actorRole =
        this.state.mode === 'pass'
          ? action.actorRole || this.state.passActiveRole || 'host'
          : 'host';
      this._applyAction(action, actorRole);
      return;
    }

    if (this.state.mode === 'sync' && this.state.presence?.host === 'away') {
      this._emitEvent({
        type: 'TOAST',
        message: 'Host sedang offline. Menunggu Host kembali atau tekan Keluar.',
      });
      return;
    }

    this._post({ type: 'PARTNER_ACTION', action });
  }

  sendReaction(emoji, senderName) {
    const evt = { type: 'REACTION', emoji, senderName, id: `${Date.now()}-${Math.random()}` };
    this._emitEvent(evt);
    this._post(evt);
  }

  sendNudge(senderName) {
    const evt = { type: 'NUDGE', senderName, id: `${Date.now()}-${Math.random()}` };
    this._post(evt);
    if (this.state?.mode === 'bot' || this.state?.mode === 'pass') {
      this._emitEvent({
        type: 'TOAST',
        message: `Colekan terkirim ke ${this.state.players.partner?.name || 'pasanganmu'}!`,
      });
    } else {
      this._emitEvent({ type: 'TOAST', message: 'Colekan terkirim!' });
    }
  }

  sendGameSuggestion(gameId, gameTitle, senderName) {
    if (!this.state) return;
    if (this.state.mode === 'sync' && this.state.presence?.host === 'away') {
      this._emitEvent({
        type: 'TOAST',
        message: 'Host sedang offline. Tunggu Host kembali untuk mengajak main.',
      });
      return;
    }
    this._post({ type: 'GAME_SUGGESTION', gameId, gameTitle, senderName });
    this._emitEvent({
      type: 'TOAST',
      message: `Usulan ${gameTitle} terkirim ke ${this.state.players?.host?.name || 'Host'}!`,
    });
  }

  sendSignal(payload) {
    if (!this.state || this.state.mode !== 'sync') return;
    this._post({ type: 'RTC_SIGNAL', from: this.role, payload });
  }

  setPresence(status) {
    if (!this.state || this.state.mode !== 'sync') return;
    if (this.role === 'host') {
      this.state = {
        ...this.state,
        presence: { ...this.state.presence, host: status },
      };
      this._broadcastState();
    } else {
      this._post({ type: 'PRESENCE', role: 'partner', status });
    }
  }

  leaveRoom() {
    const codeToLeave = this.roomCode;
    const remoteEnabled = Boolean(isRemoteApiConfigured() && codeToLeave);
    this.shouldReconnect = false;
    if (this.state?.mode === 'sync' && !remoteEnabled) {
      this._post({ type: 'PLAYER_LEFT', role: this.role });
    }
    this.destroy();
    if (remoteEnabled) {
      leaveRoomRemote(codeToLeave);
    }
  }

  _abortPendingRequest() {
    if (this._abortController) {
      this._abortController.abort();
      this._abortController = null;
    }
  }

  destroy() {
    this._opSeq += 1;
    this._abortPendingRequest();
    this._clearBotTimers();
    if (this.joinTimeout) {
      clearTimeout(this.joinTimeout);
      this.joinTimeout = null;
    }
    this._closeTransport();
    this.state = null;
    this.roomCode = null;
    this.pendingJoinProfile = null;
    this.skipInitialHostSync = false;
  }

  dispose() {
    this._disposed = true;
    this.destroy();
    this.stateListeners.clear();
    this.eventListeners.clear();
  }

  // ==========================================================
  // AUTHORITATIVE REDUCER (HOST ONLY)
  // ==========================================================
  _applyAction(action, actorRole) {
    if (!this.state) return;
    const s = this.state;

    switch (action.type) {
      case 'SET_GAME': {
        const meta = getGameById(action.gameId);
        this.state = { ...s, gameId: meta.id };
        this._broadcastState();
        break;
      }

      case 'SET_MOOD': {
        this.state = { ...s, mood: action.mood };
        this._broadcastState();
        break;
      }

      case 'SET_DESCRIPTION': {
        const desc = String(action.description || '').slice(0, 180);
        this.state = { ...s, topicDescription: desc };
        this._broadcastState();
        break;
      }

      case 'SET_QUESTION_COUNT': {
        const nextCount = normalizeQuestionCount(action.count);
        this.state = { ...s, questionCount: nextCount };
        this._broadcastState();
        break;
      }

      case 'TOGGLE_SOFT_TIMER': {
        this.state = { ...s, softTimerEnabled: !s.softTimerEnabled };
        this._broadcastState();
        break;
      }

      case 'TOGGLE_AUTO_CALL': {
        this.state = { ...s, autoCallEnabled: !(s.autoCallEnabled ?? true) };
        this._broadcastState();
        break;
      }

      case 'ADD_CUSTOM_QUESTION': {
        const text = String(action.text || '').trim().slice(0, 120);
        if (!text) return;
        const nextList = [
          ...s.customQuestions,
          { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text },
        ];
        this.state = { ...s, customQuestions: nextList };
        this._broadcastState();
        break;
      }

      case 'REMOVE_CUSTOM_QUESTION': {
        this.state = {
          ...s,
          customQuestions: s.customQuestions.filter((q) => q.id !== action.id),
        };
        this._broadcastState();
        break;
      }

      case 'ENABLE_BOT_MODE': {
        this.state = {
          ...s,
          mode: 'bot',
          players: {
            ...s.players,
            partner: { name: 'Raka (Bot)', color: '#3B82F6', ready: true, isBot: true },
          },
          presence: { host: 'online', partner: 'online' },
        };
        this._broadcastState();
        break;
      }

      case 'ENABLE_PASS_MODE': {
        const partnerName = String(action.partnerName || 'Pasangan').trim().slice(0, 16) || 'Pasangan';
        this.state = {
          ...s,
          mode: 'pass',
          players: {
            ...s.players,
            partner: { name: partnerName, color: '#3B82F6', ready: true },
          },
          presence: { host: 'online', partner: 'online' },
          passActiveRole: 'host',
          passHandoffPending: false,
        };
        this._broadcastState();
        break;
      }

      case 'START_GAME': {
        if (!s.players.partner) return;
        this._clearBotTimers();
        const game = buildInitialGameState(
          s.gameId,
          s.mood,
          s.customQuestions,
          s.players.host.name,
          s.players.partner.name,
          s.softTimerEnabled,
          action.generatedDeck || null,
          action.questionCount ?? s.questionCount ?? 5
        );
        this.state = {
          ...s,
          status: 'playing',
          game,
          recap: null,
          passActiveRole: 'host',
          passHandoffPending: false,
        };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      case 'OPEN_GAME_LOBBY': {
        const meta = getGameById(action.gameId);
        this._clearBotTimers();
        this.state = {
          ...s,
          status: 'lobby',
          gameId: meta.id,
          mood: action.mood || meta.defaultMood || s.mood || 'santai',
          game: null,
          recap: null,
          passActiveRole: 'host',
          passHandoffPending: false,
        };
        this._broadcastState();
        break;
      }

      case 'BACK_TO_HOME': {
        this._clearBotTimers();
        this.state = {
          ...s,
          status: 'home',
          game: null,
          recap: null,
          passActiveRole: 'host',
          passHandoffPending: false,
        };
        this._broadcastState();
        break;
      }

      case 'BACK_TO_LOBBY': {
        this._clearBotTimers();
        this.state = {
          ...s,
          status: 'lobby',
          game: null,
          recap: null,
          passActiveRole: 'host',
          passHandoffPending: false,
        };
        this._broadcastState();
        break;
      }

      case 'PASS_HANDOFF_DONE': {
        this.state = { ...s, passHandoffPending: false };
        this._broadcastState();
        break;
      }

      // --------------------------------------------------
      // GAME 1: HOW WELL DO YOU KNOW ME
      // --------------------------------------------------
      case 'KM_SUBMIT_ANSWER': {
        const g = s.game;
        if (!g || g.type !== 'know-me' || g.phase !== 'answering') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;
        if (g.answers[actorRole] !== null) return;

        const card = g.cards[g.roundIndex];
        const isTextCard = card?.answerType === 'text';
        const submittedValue = isTextCard
          ? String(action.textAnswer || '').trim().slice(0, 160)
          : action.optionIndex;
        if (isTextCard && !submittedValue) return;

        const nextAnswers = { ...g.answers, [actorRole]: submittedValue };
        let nextGame = { ...g, answers: nextAnswers };
        let passActiveRole = s.passActiveRole;
        let passHandoffPending = s.passHandoffPending;

        if (nextAnswers.host !== null && nextAnswers.partner !== null) {
          const isMatch = isTextCard
            ? String(nextAnswers.host).trim().toLowerCase() ===
              String(nextAnswers.partner).trim().toLowerCase()
            : nextAnswers.host === nextAnswers.partner;
          const hostOpt = isTextCard ? String(nextAnswers.host) : card.options[nextAnswers.host];
          const partnerOpt = isTextCard
            ? String(nextAnswers.partner)
            : card.options[nextAnswers.partner];
          nextGame = {
            ...nextGame,
            phase: 'reveal',
            matches: g.matches + (isMatch ? 1 : 0),
            manualMatchAwarded: isMatch,
            history: [
              ...g.history,
              {
                question: card.question,
                hostOpt,
                partnerOpt,
                isMatch,
                isCustomText: Boolean(isTextCard),
              },
            ],
          };
          passHandoffPending = false;
        } else if (s.mode === 'pass') {
          passActiveRole = actorRole === 'host' ? 'partner' : 'host';
          passHandoffPending = true;
        }

        this.state = { ...s, game: nextGame, passActiveRole, passHandoffPending };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      case 'KM_MARK_CUSTOM_MATCH': {
        const g = s.game;
        if (!g || g.type !== 'know-me' || g.phase !== 'reveal' || g.manualMatchAwarded) return;
        const nextHistory = g.history.map((item, idx) =>
          idx === g.history.length - 1 ? { ...item, isMatch: true } : item
        );
        this.state = {
          ...s,
          game: {
            ...g,
            matches: g.matches + 1,
            manualMatchAwarded: true,
            history: nextHistory,
          },
        };
        this._broadcastState();
        break;
      }

      case 'KM_NEXT_ROUND': {
        const g = s.game;
        if (!g || g.type !== 'know-me' || g.phase !== 'reveal') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;

        if (g.roundIndex + 1 >= g.totalRounds) {
          this._finishGame();
          return;
        }

        const nextIdx = g.roundIndex + 1;
        this.state = {
          ...s,
          passActiveRole: 'host',
          passHandoffPending: false,
          game: {
            ...g,
            roundIndex: nextIdx,
            phase: 'answering',
            subjectRole: nextIdx % 2 === 0 ? 'host' : 'partner',
            answers: { host: null, partner: null },
            manualMatchAwarded: false,
          },
        };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      // --------------------------------------------------
      // GAME 2: HONEST CARDS
      // --------------------------------------------------
      case 'HC_NEXT_CARD': {
        const g = s.game;
        if (!g || g.type !== 'honest-cards') return;
        if (action.expectedCard !== undefined && action.expectedCard !== g.cardIndex) return;

        const noteText = String(action.note || '').trim();
        const nextNotes = noteText
          ? [
              ...g.notes,
              {
                card: g.cards[g.cardIndex],
                author: g.turnRole === 'host' ? s.players.host.name : s.players.partner.name,
                text: noteText,
              },
            ]
          : g.notes;

        if (g.cardIndex + 1 >= g.totalCards) {
          this.state = { ...s, game: { ...g, notes: nextNotes } };
          this._finishGame();
          return;
        }

        const nextTurn = g.turnRole === 'host' ? 'partner' : 'host';
        this.state = {
          ...s,
          passActiveRole: nextTurn,
          game: {
            ...g,
            cardIndex: g.cardIndex + 1,
            turnRole: nextTurn,
            notes: nextNotes,
          },
        };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      // --------------------------------------------------
      // GAME 3: TRUTH OR DARE
      // --------------------------------------------------
      case 'TD_PICK_TYPE': {
        const g = s.game;
        if (!g || g.type !== 'truth-or-dare' || g.phase !== 'choose') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;

        const isTruth = action.choice === 'truth';
        const pool = isTruth ? [...g.truthPool] : [...g.darePool];
        const prompt = pool.shift() || 'Ceritain satu hal manis tentang pasanganmu hari ini!';

        this.state = {
          ...s,
          game: {
            ...g,
            phase: 'prompt',
            choice: action.choice,
            currentPrompt: prompt,
            botReply: '',
            skipMessage: '',
            truthPool: isTruth ? pool : g.truthPool,
            darePool: isTruth ? g.darePool : pool,
          },
        };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      case 'TD_RESOLVE': {
        const g = s.game;
        if (!g || g.type !== 'truth-or-dare' || g.phase !== 'prompt') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;

        const completed = Boolean(action.completed);
        const nextScores = { ...g.scores };
        if (completed) {
          nextScores[g.turnRole] += 1;
        }
        const highlights = completed
          ? [...g.completedHighlights, g.currentPrompt]
          : g.completedHighlights;

        if (g.roundIndex + 1 >= g.totalRounds) {
          this.state = {
            ...s,
            game: { ...g, scores: nextScores, completedHighlights: highlights },
          };
          this._finishGame();
          return;
        }

        const nextTurn = g.turnRole === 'host' ? 'partner' : 'host';
        const skipMessage = completed
          ? ''
          : FRIENDLY_SKIP_MESSAGES[Math.floor(Math.random() * FRIENDLY_SKIP_MESSAGES.length)];

        this.state = {
          ...s,
          passActiveRole: nextTurn,
          game: {
            ...g,
            roundIndex: g.roundIndex + 1,
            turnRole: nextTurn,
            phase: 'choose',
            choice: null,
            currentPrompt: '',
            botReply: '',
            skipMessage,
            scores: nextScores,
            completedHighlights: highlights,
          },
        };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      // --------------------------------------------------
      // GAME 4: COLOR MATCH
      // --------------------------------------------------
      case 'CM_START_MIX': {
        const g = s.game;
        if (!g || g.type !== 'color-match' || g.phase !== 'memorize') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;

        this.state = {
          ...s,
          game: { ...g, phase: 'mix' },
        };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      case 'CM_LOCK_COLOR': {
        const g = s.game;
        if (!g || g.type !== 'color-match' || g.phase !== 'mix') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;
        if (g.guesses[actorRole] !== null) return;

        const nextGuesses = { ...g.guesses, [actorRole]: action.hsl };
        let nextGame = { ...g, guesses: nextGuesses };
        let passActiveRole = s.passActiveRole;
        let passHandoffPending = s.passHandoffPending;

        if (nextGuesses.host !== null && nextGuesses.partner !== null) {
          const target = g.targets[g.roundIndex];
          const hostSim = calculateColorSimilarity(target, nextGuesses.host);
          const partnerSim = calculateColorSimilarity(target, nextGuesses.partner);
          const winner =
            hostSim === partnerSim ? 'draw' : hostSim > partnerSim ? 'host' : 'partner';

          const nextScores = {
            host: g.scores.host + (winner === 'host' ? 1 : 0),
            partner: g.scores.partner + (winner === 'partner' ? 1 : 0),
          };

          nextGame = {
            ...nextGame,
            phase: 'reveal',
            scores: nextScores,
            roundResults: [
              ...g.roundResults,
              {
                round: g.roundIndex + 1,
                target,
                hostGuess: nextGuesses.host,
                partnerGuess: nextGuesses.partner,
                hostSim,
                partnerSim,
                winner,
              },
            ],
          };
          passHandoffPending = false;
        } else if (s.mode === 'pass') {
          passActiveRole = actorRole === 'host' ? 'partner' : 'host';
          passHandoffPending = true;
          nextGame = { ...nextGame, phase: 'memorize' };
        }

        this.state = { ...s, game: nextGame, passActiveRole, passHandoffPending };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      case 'CM_NEXT_ROUND': {
        const g = s.game;
        if (!g || g.type !== 'color-match' || g.phase !== 'reveal') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;

        if (g.roundIndex + 1 >= g.totalRounds) {
          this._finishGame();
          return;
        }

        this.state = {
          ...s,
          passActiveRole: 'host',
          passHandoffPending: false,
          game: {
            ...g,
            roundIndex: g.roundIndex + 1,
            phase: 'memorize',
            guesses: { host: null, partner: null },
          },
        };
        this._broadcastState();
        break;
      }

      // --------------------------------------------------
      // GAME 5: LOVE MATCH (THIS OR THAT)
      // --------------------------------------------------
      case 'LM_SUBMIT_PICK': {
        const g = s.game;
        if (!g || g.type !== 'love-match' || g.phase !== 'picking') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;
        if (g.picks[actorRole] !== null) return;

        const card = g.cards[g.roundIndex];
        const isTextCard = card?.answerType === 'text';
        const submittedVal = isTextCard
          ? String(action.textAnswer || '').trim().slice(0, 160)
          : action.pick;
        if (isTextCard && !submittedVal) return;

        const nextPicks = { ...g.picks, [actorRole]: submittedVal };
        let nextGame = { ...g, picks: nextPicks };
        let passActiveRole = s.passActiveRole;
        let passHandoffPending = s.passHandoffPending;

        if (nextPicks.host !== null && nextPicks.partner !== null) {
          const isMatch = isTextCard
            ? String(nextPicks.host).trim().toLowerCase() ===
              String(nextPicks.partner).trim().toLowerCase()
            : nextPicks.host === nextPicks.partner;
          const chosenText = isTextCard
            ? String(nextPicks.host)
            : nextPicks.host === 'A'
            ? card.optionA
            : card.optionB;
          nextGame = {
            ...nextGame,
            phase: 'reveal',
            matches: g.matches + (isMatch ? 1 : 0),
            manualMatchAwarded: isMatch,
            history: [
              ...g.history,
              {
                prompt: card.prompt,
                hostPick: nextPicks.host,
                partnerPick: nextPicks.partner,
                chosenText,
                isMatch,
                isCustomText: Boolean(isTextCard),
              },
            ],
          };
          passHandoffPending = false;
        } else if (s.mode === 'pass') {
          passActiveRole = actorRole === 'host' ? 'partner' : 'host';
          passHandoffPending = true;
        }

        this.state = { ...s, game: nextGame, passActiveRole, passHandoffPending };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      case 'LM_MARK_CUSTOM_MATCH': {
        const g = s.game;
        if (!g || g.type !== 'love-match' || g.phase !== 'reveal' || g.manualMatchAwarded) return;
        const nextHistory = g.history.map((item, idx) =>
          idx === g.history.length - 1 ? { ...item, isMatch: true } : item
        );
        this.state = {
          ...s,
          game: {
            ...g,
            matches: g.matches + 1,
            manualMatchAwarded: true,
            history: nextHistory,
          },
        };
        this._broadcastState();
        break;
      }

      case 'LM_NEXT_ROUND': {
        const g = s.game;
        if (!g || g.type !== 'love-match' || g.phase !== 'reveal') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;

        if (g.roundIndex + 1 >= g.totalRounds) {
          this._finishGame();
          return;
        }

        this.state = {
          ...s,
          passActiveRole: 'host',
          passHandoffPending: false,
          game: {
            ...g,
            roundIndex: g.roundIndex + 1,
            phase: 'picking',
            picks: { host: null, partner: null },
            manualMatchAwarded: false,
          },
        };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      // --------------------------------------------------
      // GAME 6: IQ DUEL
      // --------------------------------------------------
      case 'IQ_SUBMIT_ANSWER': {
        const g = s.game;
        if (!g || g.type !== 'iq-duel' || g.phase !== 'answering') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;
        if (g.answers[actorRole] !== null) return;

        const nextAnswers = {
          ...g.answers,
          [actorRole]: {
            optionIndex: action.optionIndex, // -1 jika waktu habis
            fast: Boolean(action.fast),
          },
        };

        let nextGame = { ...g, answers: nextAnswers };
        let passActiveRole = s.passActiveRole;
        let passHandoffPending = s.passHandoffPending;

        if (nextAnswers.host !== null && nextAnswers.partner !== null) {
          const q = g.questions[g.roundIndex];
          const hostCorrect = nextAnswers.host.optionIndex === q.correctIndex;
          const partnerCorrect = nextAnswers.partner.optionIndex === q.correctIndex;

          const hostPts = hostCorrect ? 10 + (nextAnswers.host.fast && g.softTimerEnabled ? 5 : 0) : 0;
          const partnerPts = partnerCorrect
            ? 10 + (nextAnswers.partner.fast && g.softTimerEnabled ? 5 : 0)
            : 0;

          nextGame = {
            ...nextGame,
            phase: 'reveal',
            scores: {
              host: g.scores.host + hostPts,
              partner: g.scores.partner + partnerPts,
            },
            correctCounts: {
              host: g.correctCounts.host + (hostCorrect ? 1 : 0),
              partner: g.correctCounts.partner + (partnerCorrect ? 1 : 0),
            },
            history: [
              ...g.history,
              {
                category: q.category,
                question: q.question,
                hostCorrect,
                partnerCorrect,
                hostPts,
                partnerPts,
              },
            ],
          };
          passHandoffPending = false;
        } else if (s.mode === 'pass') {
          passActiveRole = actorRole === 'host' ? 'partner' : 'host';
          passHandoffPending = true;
        }

        this.state = { ...s, game: nextGame, passActiveRole, passHandoffPending };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      case 'DB_SUBMIT_ANSWER': {
        const g = s.game;
        if (!g || !g.type?.startsWith('db-') || g.phase !== 'answering') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;
        if (g.answers[actorRole] !== null) return;

        const q = g.questions[g.roundIndex];
        const correct = q ? isAnswerMatch(action.text, q.answerText) : false;

        const nextAnswers = {
          ...g.answers,
          [actorRole]: {
            text: String(action.text || '').trim(),
            correct,
            usedHint: Boolean(action.usedHint),
          },
        };

        let nextGame = { ...g, answers: nextAnswers };
        let passActiveRole = s.passActiveRole;
        let passHandoffPending = s.passHandoffPending;

        if (nextAnswers.host !== null && nextAnswers.partner !== null) {
          const hostPts = nextAnswers.host.correct ? (nextAnswers.host.usedHint ? 7 : 10) : 0;
          const partnerPts = nextAnswers.partner.correct ? (nextAnswers.partner.usedHint ? 7 : 10) : 0;
          nextGame = {
            ...nextGame,
            phase: 'reveal',
            scores: {
              host: g.scores.host + hostPts,
              partner: g.scores.partner + partnerPts,
            },
            correctCounts: {
              host: g.correctCounts.host + (nextAnswers.host.correct ? 1 : 0),
              partner: g.correctCounts.partner + (nextAnswers.partner.correct ? 1 : 0),
            },
          };
          passHandoffPending = false;
        } else if (s.mode === 'pass') {
          passActiveRole = actorRole === 'host' ? 'partner' : 'host';
          passHandoffPending = true;
        }

        this.state = { ...s, game: nextGame, passActiveRole, passHandoffPending };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      case 'F100_GUESS': {
        const g = s.game;
        if (!g || g.type !== 'db-family100' || g.phase === 'reveal') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;

        const q = g.questions[g.roundIndex];
        const options = Array.isArray(q?.options) ? q.options : [];
        const revealed = { ...(g.revealedSlots || {}) };
        let matchedIdx = -1;

        for (let i = 0; i < options.length; i += 1) {
          if (!revealed[i] && isAnswerMatch(action.text, options[i])) {
            matchedIdx = i;
            break;
          }
        }

        if (matchedIdx === -1) return;

        revealed[matchedIdx] = actorRole;
        const allFound = Object.keys(revealed).length >= options.length;

        this.state = {
          ...s,
          game: {
            ...g,
            revealedSlots: revealed,
            phase: allFound ? 'reveal' : 'answering',
            scores: {
              ...g.scores,
              [actorRole]: (g.scores[actorRole] || 0) + 10,
            },
            correctCounts: {
              ...g.correctCounts,
              [actorRole]: (g.correctCounts[actorRole] || 0) + 1,
            },
          },
        };
        this._broadcastState();
        break;
      }

      case 'F100_REVEAL_ALL': {
        const g = s.game;
        if (!g || g.type !== 'db-family100') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;
        this.state = {
          ...s,
          game: { ...g, phase: 'reveal' },
        };
        this._broadcastState();
        break;
      }

      case 'DB_NEXT_ROUND': {
        const g = s.game;
        if (!g || !g.type?.startsWith('db-') || g.phase !== 'reveal') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;

        if (g.roundIndex + 1 >= g.totalRounds) {
          this._finishGame();
          return;
        }

        this.state = {
          ...s,
          passActiveRole: 'host',
          passHandoffPending: false,
          game: {
            ...g,
            roundIndex: g.roundIndex + 1,
            phase: 'answering',
            answers: { host: null, partner: null },
            revealedSlots: {},
          },
        };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      case 'IQ_NEXT_ROUND': {
        const g = s.game;
        if (!g || g.type !== 'iq-duel' || g.phase !== 'reveal') return;
        if (action.expectedRound !== undefined && action.expectedRound !== g.roundIndex) return;

        if (g.roundIndex + 1 >= g.totalRounds) {
          this._finishGame();
          return;
        }

        this.state = {
          ...s,
          passActiveRole: 'host',
          passHandoffPending: false,
          game: {
            ...g,
            roundIndex: g.roundIndex + 1,
            phase: 'answering',
            answers: { host: null, partner: null },
          },
        };
        this._broadcastState();
        this._maybeTriggerBotMove();
        break;
      }

      // --------------------------------------------------
      // GAME 7: ESCAPE ROOM (CO-OP ASIMETRIS)
      // --------------------------------------------------
      case 'ER_PRESS_DIGIT': {
        const g = s.game;
        if (!g || g.type !== 'escape-room' || g.phase !== 'solving') return;
        if (g.currentCode.length >= 4) return;
        this.state = {
          ...s,
          game: {
            ...g,
            currentCode: g.currentCode + String(action.digit),
            feedback: '',
          },
        };
        this._broadcastState();
        break;
      }

      case 'ER_BACKSPACE': {
        const g = s.game;
        if (!g || g.type !== 'escape-room' || g.phase !== 'solving') return;
        this.state = {
          ...s,
          game: {
            ...g,
            currentCode: g.currentCode.slice(0, -1),
            feedback: '',
          },
        };
        this._broadcastState();
        break;
      }

      case 'ER_REQUEST_HINT': {
        const g = s.game;
        if (!g || g.type !== 'escape-room' || g.phase !== 'solving') return;
        if (g.hintRevealed) return;
        this.state = {
          ...s,
          game: {
            ...g,
            hintRevealed: true,
            hintsUsed: g.hintsUsed + 1,
          },
        };
        this._broadcastState();
        break;
      }

      case 'ER_ASK_BOT_CLUE': {
        const g = s.game;
        if (!g || g.type !== 'escape-room' || g.phase !== 'solving') return;
        this.state = {
          ...s,
          game: { ...g, botClueShared: true },
        };
        this._broadcastState();
        break;
      }

      case 'ER_SUBMIT_CODE': {
        const g = s.game;
        if (!g || g.type !== 'escape-room' || g.phase !== 'solving') return;
        if (action.expectedStage !== undefined && action.expectedStage !== g.stageIndex) return;
        if (g.currentCode.length < 4) return;

        const stage = g.stages[g.stageIndex];
        const nextAttempts = g.attempts + 1;

        if (g.currentCode === stage.answer) {
          this.state = {
            ...s,
            game: {
              ...g,
              phase: 'unlocked',
              attempts: nextAttempts,
              feedback: '',
            },
          };
          this._broadcastState();
        } else {
          this.state = {
            ...s,
            game: {
              ...g,
              currentCode: '',
              attempts: nextAttempts,
              feedback: 'Gemboknya belum terbuka, coba gabungkan lagi petunjuk kalian berdua!',
            },
          };
          this._broadcastState();
        }
        break;
      }

      case 'ER_NEXT_STAGE': {
        const g = s.game;
        if (!g || g.type !== 'escape-room' || g.phase !== 'unlocked') return;
        if (action.expectedStage !== undefined && action.expectedStage !== g.stageIndex) return;

        if (g.stageIndex + 1 >= g.totalStages) {
          this._finishGame();
          return;
        }

        this.state = {
          ...s,
          game: {
            ...g,
            stageIndex: g.stageIndex + 1,
            phase: 'solving',
            currentCode: '',
            hintRevealed: false,
            botClueShared: false,
            feedback: '',
          },
        };
        this._broadcastState();
        break;
      }

      default:
        break;
    }
  }

  // ==========================================================
  // BOT SIMULATOR
  // ==========================================================
  _maybeTriggerBotMove() {
    if (!this.state || this.state.mode !== 'bot' || this.state.status !== 'playing') return;
    const g = this.state.game;
    if (!g) return;

    if (g.type === 'know-me' && g.phase === 'answering' && g.answers.partner === null) {
      const expectedRound = g.roundIndex;
      this._scheduleBot(() => {
        if (!this.state?.game || this.state.game.roundIndex !== expectedRound) return;
        const card = this.state.game.cards[expectedRound];
        if (card?.answerType === 'text') {
          this._applyAction(
            { type: 'KM_SUBMIT_ANSWER', textAnswer: 'Sama kayak yang sering kita obrolin!', expectedRound },
            'partner'
          );
          return;
        }
        const hostAns = this.state.game.answers.host;
        const pick =
          hostAns !== null && Math.random() < 0.65
            ? hostAns
            : Math.floor(Math.random() * 4);
        this._applyAction({ type: 'KM_SUBMIT_ANSWER', optionIndex: pick, expectedRound }, 'partner');
      }, 1100);
    }

    if (g.type === 'honest-cards' && g.turnRole === 'partner') {
      const expectedCard = g.cardIndex;
      this._scheduleBot(() => {
        if (!this.state?.game || this.state.game.cardIndex !== expectedCard) return;
        const botNote = BOT_NOTES_HONEST[expectedCard % BOT_NOTES_HONEST.length];
        this._emitEvent({
          type: 'TOAST',
          message: `${this.state.players.partner.name}: "${botNote}"`,
        });
      }, 1000);
    }

    if (g.type === 'truth-or-dare' && g.turnRole === 'partner') {
      const expectedRound = g.roundIndex;
      if (g.phase === 'choose') {
        this._scheduleBot(() => {
          if (!this.state?.game || this.state.game.roundIndex !== expectedRound) return;
          const choice = Math.random() < 0.5 ? 'truth' : 'dare';
          this._applyAction({ type: 'TD_PICK_TYPE', choice, expectedRound }, 'partner');
        }, 900);
      } else if (g.phase === 'prompt' && !g.botReply) {
        this._scheduleBot(() => {
          if (!this.state?.game || this.state.game.roundIndex !== expectedRound) return;
          const reply =
            BOT_REPLIES_TRUTH_DARE[Math.floor(Math.random() * BOT_REPLIES_TRUTH_DARE.length)];
          this.state = {
            ...this.state,
            game: { ...this.state.game, botReply: reply },
          };
          this._broadcastState();
        }, 1200);
      }
    }

    if (g.type === 'color-match' && g.phase === 'mix' && g.guesses.partner === null) {
      const expectedRound = g.roundIndex;
      this._scheduleBot(() => {
        if (!this.state?.game || this.state.game.roundIndex !== expectedRound) return;
        const target = this.state.game.targets[expectedRound];
        const guess = generateBotColorGuess(target);
        this._applyAction({ type: 'CM_LOCK_COLOR', hsl: guess, expectedRound }, 'partner');
      }, 1800);
    }

    if (g.type === 'love-match' && g.phase === 'picking' && g.picks.partner === null) {
      const expectedRound = g.roundIndex;
      this._scheduleBot(() => {
        if (!this.state?.game || this.state.game.roundIndex !== expectedRound) return;
        const card = this.state.game.cards[expectedRound];
        if (card?.answerType === 'text') {
          this._applyAction(
            { type: 'LM_SUBMIT_PICK', textAnswer: 'Yang penting bareng kamu!', expectedRound },
            'partner'
          );
          return;
        }
        const hostPick = this.state.game.picks.host;
        const pick =
          hostPick !== null && Math.random() < 0.7
            ? hostPick
            : Math.random() < 0.5
            ? 'A'
            : 'B';
        this._applyAction({ type: 'LM_SUBMIT_PICK', pick, expectedRound }, 'partner');
      }, 1000);
    }

    if (g.type === 'iq-duel' && g.phase === 'answering' && g.answers.partner === null) {
      const expectedRound = g.roundIndex;
      this._scheduleBot(() => {
        if (!this.state?.game || this.state.game.roundIndex !== expectedRound) return;
        const q = this.state.game.questions[expectedRound];
        const isCorrect = Math.random() < 0.65;
        let optionIndex = q.correctIndex;
        if (!isCorrect) {
          const wrongs = [0, 1, 2, 3].filter((i) => i !== q.correctIndex);
          optionIndex = wrongs[Math.floor(Math.random() * wrongs.length)];
        }
        this._applyAction(
          { type: 'IQ_SUBMIT_ANSWER', optionIndex, fast: Math.random() < 0.5, expectedRound },
          'partner'
        );
      }, 1600);
    }

    if (
      ['db-quiz', 'db-scramble', 'db-visual', 'db-audio'].includes(g.type) &&
      g.phase === 'answering' &&
      g.answers?.partner === null
    ) {
      const expectedRound = g.roundIndex;
      this._scheduleBot(() => {
        if (!this.state?.game || this.state.game.roundIndex !== expectedRound) return;
        const q = this.state.game.questions[expectedRound];
        const isCorrect = Math.random() < 0.55;
        this._applyAction(
          {
            type: 'DB_SUBMIT_ANSWER',
            text: isCorrect && q?.answerText ? q.answerText : '',
            usedHint: false,
            expectedRound,
          },
          'partner'
        );
      }, 1500);
    }
  }

  // ==========================================================
  // BUILD DATE RECAP
  // ==========================================================
  _finishGame() {
    this._clearBotTimers();
    const s = this.state;
    const g = s.game;
    const meta = getGameById(s.gameId);
    const hostName = s.players.host.name;
    const partnerName = s.players.partner?.name || 'Pasangan';
    const dateLabel = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    let headlineMetric = '100%';
    let metricLabel = 'SKOR BERDUA';
    let subMetric = 'Sesi kencan tuntas!';
    let highlightMoment = 'Seru banget ngobrol dan main bareng hari ini!';
    let pointsEarned = 50;

    if (g.type === 'know-me') {
      const pct = Math.round((g.matches / Math.max(1, g.totalRounds)) * 100);
      headlineMetric = `${pct}%`;
      metricLabel = 'TINGKAT KECOCOKAN';
      subMetric = `${g.matches} dari ${g.totalRounds} jawaban klop!`;
      const best = g.history.find((h) => h.isMatch) || g.history[0];
      highlightMoment = best
        ? `Klop di pertanyaan: "${best.question}"`
        : 'Kalian makin saling kenal hari ini!';
      pointsEarned = 30 + g.matches * 20;
    } else if (g.type === 'honest-cards') {
      headlineMetric = `${g.totalCards} Kartu`;
      metricLabel = 'OBROLAN JUJUR';
      subMetric = 'Semua kartu tuntas dibahas bareng';
      const lastNote = g.notes[g.notes.length - 1];
      highlightMoment = lastNote
        ? `${lastNote.author}: "${lastNote.text}"`
        : `Kartu penutup: "${g.cards[g.cards.length - 1]}"`;
      pointsEarned = 60;
    } else if (g.type === 'truth-or-dare') {
      const totalPts = g.scores.host + g.scores.partner;
      headlineMetric = `${g.scores.host} - ${g.scores.partner}`;
      metricLabel = 'SKOR TANTANGAN';
      subMetric = `${totalPts} tantangan berhasil diselesaikan`;
      highlightMoment =
        g.completedHighlights[g.completedHighlights.length - 1] ||
        'Saling berani jujur & seru-seruan bareng!';
      pointsEarned = 25 + totalPts * 15;
    } else if (g.type === 'color-match') {
      const avgHost = Math.round(
        g.roundResults.reduce((acc, r) => acc + r.hostSim, 0) / Math.max(1, g.roundResults.length)
      );
      const avgPartner = Math.round(
        g.roundResults.reduce((acc, r) => acc + r.partnerSim, 0) / Math.max(1, g.roundResults.length)
      );
      const bestRound = [...g.roundResults].sort(
        (a, b) => Math.max(b.hostSim, b.partnerSim) - Math.max(a.hostSim, a.partnerSim)
      )[0];
      headlineMetric = `${Math.max(avgHost, avgPartner)}%`;
      metricLabel = 'AKURASI TERTINGGI';
      subMetric = `${hostName} ${avgHost}% • ${partnerName} ${avgPartner}%`;
      highlightMoment = bestRound
        ? `Ronde ${bestRound.round} paling tajam: akurasi hingga ${Math.max(bestRound.hostSim, bestRound.partnerSim)}%!`
        : 'Mata kalian jeli banget racik warna!';
      pointsEarned = Math.round((avgHost + avgPartner) / 2);
    } else if (g.type === 'love-match') {
      const pct = Math.round((g.matches / Math.max(1, g.totalRounds)) * 100);
      headlineMetric = `${pct}%`;
      metricLabel = 'CHEMISTRY BERDUA';
      subMetric = `${g.matches} dari ${g.totalRounds} pilihan sehati!`;
      const best = g.history.find((h) => h.isMatch) || g.history[0];
      highlightMoment = best?.isMatch
        ? `Sama-sama pilih "${best.chosenText}"!`
        : 'Beda selera, tapi tetap seru saling melengkapi!';
      pointsEarned = 35 + g.matches * 15;
    } else if (g.type === 'iq-duel') {
      headlineMetric = `${g.scores.host} - ${g.scores.partner}`;
      metricLabel = 'SKOR IQ DUEL';
      const winnerText =
        g.scores.host === g.scores.partner
          ? 'Seri! Kalian sama-sama cerdas!'
          : `${g.scores.host > g.scores.partner ? hostName : partnerName} unggul tipis!`;
      subMetric = winnerText;
      const totalCorrect = g.correctCounts.host + g.correctCounts.partner;
      highlightMoment = `Total ${totalCorrect} jawaban benar berdua di 5 ronde adu logika.`;
      pointsEarned = Math.max(30, g.scores.host + g.scores.partner);
    } else if (g.type?.startsWith('db-')) {
      headlineMetric = `${g.scores?.host ?? 0} - ${g.scores?.partner ?? 0}`;
      metricLabel = `SKOR ${meta.shortTitle.toUpperCase()}`;
      subMetric =
        g.scores?.host === g.scores?.partner
          ? 'Seri! Kalian sama-sama jago!'
          : `${(g.scores?.host ?? 0) > (g.scores?.partner ?? 0) ? hostName : partnerName} unggul di ronde ini!`;
      const totalCorrect = (g.correctCounts?.host ?? 0) + (g.correctCounts?.partner ?? 0);
      highlightMoment = `Berhasil menjawab ${totalCorrect} tebakan tepat bersama.`;
      pointsEarned = Math.max(30, (g.scores?.host ?? 0) + (g.scores?.partner ?? 0));
    } else if (g.type === 'escape-room') {
      headlineMetric = `${g.totalStages}/${g.totalStages} Pintu`;
      metricLabel = 'MISI ESCAPE ROOM';
      subMetric = `Lolos dalam ${g.attempts} percobaan • ${g.hintsUsed} hint`;
      highlightMoment =
        g.hintsUsed === 0
          ? 'Komunikasi tanpa cela! Berhasil keluar dari Kafe Kenangan tanpa hint.'
          : 'Kerja sama tim yang kompak! Berhasil membuka semua gembok Kafe Kenangan.';
      pointsEarned = Math.max(40, 100 - g.hintsUsed * 10);
    }

    const recap = {
      id: `recap-${Date.now()}-${s.roomCode}`,
      roomCode: s.roomCode,
      gameId: meta.id,
      gameTitle: meta.title,
      hostName,
      partnerName,
      dateLabel,
      headlineMetric,
      metricLabel,
      subMetric,
      highlightMoment,
      pointsEarned,
    };

    this.state = {
      ...s,
      status: 'recap',
      recap,
    };
    this._broadcastState();
  }
}
