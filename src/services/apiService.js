import { getTelegramInitData } from './telegramService';
import { getStorageNamespace } from '../utils/storage';
import { createLogger } from '../utils/logger';

const log = createLogger('API');

const RAW_API_URL = (import.meta.env?.VITE_API_URL || '').trim();
const API_BASE =
  RAW_API_URL === '/' || RAW_API_URL === 'same-origin'
    ? ''
    : RAW_API_URL.replace(/\/+$/, '');

export function isRemoteApiConfigured() {
  return RAW_API_URL !== '';
}

function buildAuthHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const tgInitData = getTelegramInitData();
  if (tgInitData) {
    headers['X-Telegram-Init-Data'] = tgInitData;
    return headers;
  }

  // Fallback khusus development lokal (membutuhkan DEV_ALLOW_GUEST=true di backend)
  if (import.meta.env?.DEV) {
    headers['X-Guest-Id'] = getStorageNamespace();
  }
  return headers;
}

function canCallProtectedApi() {
  if (!isRemoteApiConfigured()) return false;
  return Boolean(getTelegramInitData() || import.meta.env?.DEV);
}

let lastIsAdmin = false;

export function getIsAdmin() {
  return lastIsAdmin;
}

export async function syncUserRemote({
  displayName = '',
  avatarColor = '#EF4444',
  lookupOnly = false,
} = {}) {
  if (!canCallProtectedApi()) return null;
  try {
    const res = await fetch(`${API_BASE}/api/v1/users/sync`, {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({
        displayName,
        avatarColor,
        lookupOnly,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (typeof data?.isAdmin === 'boolean') {
      lastIsAdmin = data.isAdmin;
    }
    return data?.user || null;
  } catch {
    return null;
  }
}

export async function saveRecapRemote(recap, { playedDate = '' } = {}) {
  if (!canCallProtectedApi() || !recap?.id) return null;
  try {
    const res = await fetch(`${API_BASE}/api/v1/recaps`, {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({
        ...recap,
        playedDate,
      }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchRecapsRemote() {
  if (!canCallProtectedApi()) return null;
  try {
    const res = await fetch(`${API_BASE}/api/v1/recaps?limit=20`, {
      headers: buildAuthHeaders(),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return null;
  }
}

export async function createRoomRemote({
  gameId = 'know-me',
  mood = 'santai',
  status = 'lobby',
  displayName = '',
  avatarColor = '#EF4444',
  signal,
} = {}) {
  if (!canCallProtectedApi()) {
    log.warn('createRoomRemote dilewati: API nonaktif atau tidak ada sesi Telegram/DEV');
    return { ok: false, status: 0, error: 'Koneksi backend belum siap atau bukan sesi Telegram.' };
  }
  const url = `${API_BASE}/api/v1/rooms`;
  log.info('POST createRoom', { url, gameId, mood, status });
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({ gameId, mood, status, displayName, avatarColor }),
      signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      log.warn('POST createRoom gagal', { status: res.status, data });
      return { ok: false, status: res.status, error: data?.error || 'Gagal membuat room di server.' };
    }
    log.info('POST createRoom sukses', { roomCode: data?.roomCode, role: data?.role });
    return { ok: true, status: res.status, data };
  } catch (err) {
    if (err?.name === 'AbortError') {
      log.debug('POST createRoom dibatalkan (cleanup)');
      return { ok: false, status: 0, aborted: true, error: '' };
    }
    log.error('POST createRoom network error', err);
    return { ok: false, status: 0, error: 'Tidak dapat terhubung ke server backend.' };
  }
}

export async function joinRoomRemote({
  code,
  displayName = '',
  avatarColor = '#3B82F6',
  signal,
} = {}) {
  if (!canCallProtectedApi()) {
    log.warn('joinRoomRemote dilewati: API nonaktif atau tidak ada sesi Telegram/DEV');
    return { ok: false, status: 0, error: 'Koneksi backend belum siap atau bukan sesi Telegram.' };
  }
  const cleanCode = String(code || '').trim().toUpperCase();
  const url = `${API_BASE}/api/v1/rooms/${encodeURIComponent(cleanCode)}/join`;
  log.info('POST joinRoom', { url, code: cleanCode });
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({ displayName, avatarColor }),
      signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      log.warn('POST joinRoom gagal', { code: cleanCode, status: res.status, data });
      return {
        ok: false,
        status: res.status,
        error: data?.error || `Room ${cleanCode} tidak ditemukan.`,
      };
    }
    log.info('POST joinRoom sukses', { roomCode: data?.roomCode, role: data?.role });
    return { ok: true, status: res.status, data };
  } catch (err) {
    if (err?.name === 'AbortError') {
      log.debug('POST joinRoom dibatalkan (cleanup)', { code: cleanCode });
      return { ok: false, status: 0, aborted: true, error: '' };
    }
    log.error('POST joinRoom network error', err);
    return { ok: false, status: 0, error: 'Tidak dapat terhubung ke server backend.' };
  }
}

export async function leaveRoomRemote(code) {
  if (!canCallProtectedApi() || !code) return;
  const cleanCode = String(code).trim().toUpperCase();
  log.debug('POST leaveRoom', { code: cleanCode });
  try {
    await fetch(`${API_BASE}/api/v1/rooms/${encodeURIComponent(cleanCode)}/leave`, {
      method: 'POST',
      headers: buildAuthHeaders(),
      keepalive: true,
    });
  } catch (err) {
    log.warn('POST leaveRoom error', err);
  }
}

export async function requestRoomWsTicketRemote(code, { signal } = {}) {
  if (!canCallProtectedApi() || !code) {
    return { ok: false, status: 0, error: 'API backend belum siap.' };
  }
  const cleanCode = String(code).trim().toUpperCase();
  try {
    const res = await fetch(`${API_BASE}/api/v1/rooms/${encodeURIComponent(cleanCode)}/ws-ticket`, {
      method: 'POST',
      headers: buildAuthHeaders(),
      signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.wsTicket) {
      return {
        ok: false,
        status: res.status,
        error: data?.error || `Gagal mengambil tiket koneksi room ${cleanCode}.`,
      };
    }
    return { ok: true, status: res.status, data };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, status: 0, aborted: true, error: '' };
    }
    return { ok: false, status: 0, error: 'Tidak dapat terhubung ke server backend.' };
  }
}

export async function sendRecapPhotoToTelegram({ blob, recap }) {
  if (!isRemoteApiConfigured() || !blob) {
    return { ok: false, status: 0, code: 'NOT_CONFIGURED', error: 'API backend belum dikonfigurasi.' };
  }
  const tgInitData = getTelegramInitData();
  if (!tgInitData) {
    return {
      ok: false,
      status: 0,
      code: 'TELEGRAM_ONLY',
      error: 'Kirim ke chat Telegram hanya tersedia di Telegram Mini App.',
    };
  }

  const safeName = (recap?.gameId || 'duaan').replace(/[^a-z0-9-]/gi, '') || 'duaan';
  const form = new FormData();
  form.append('photo', blob, `duaan-recap-${safeName}.png`);
  if (recap?.id) form.append('recapId', recap.id);
  const caption = [
    recap?.gameTitle ? `🎮 ${recap.gameTitle}` : '',
    recap?.hostName && recap?.partnerName ? `${recap.hostName} ❤️ ${recap.partnerName}` : '',
    recap?.headlineMetric ? `Hasil: ${recap.headlineMetric}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  if (caption) form.append('caption', caption);

  const url = `${API_BASE}/api/v1/recaps/telegram-photo`;
  log.info('POST telegram-photo', { url, recapId: recap?.id, size: blob.size });
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'X-Telegram-Init-Data': tgInitData,
      },
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      log.warn('POST telegram-photo gagal', { status: res.status, data });
      return {
        ok: false,
        status: res.status,
        code: data?.code || 'SEND_FAILED',
        error: data?.error || 'Gagal mengirim poster ke chat Telegram.',
      };
    }
    log.info('POST telegram-photo sukses', { recapId: recap?.id });
    return { ok: true, status: res.status, data };
  } catch (err) {
    log.error('POST telegram-photo network error', err);
    return {
      ok: false,
      status: 0,
      code: 'NETWORK_ERROR',
      error: 'Tidak dapat terhubung ke server backend.',
    };
  }
}

export async function fetchQuestionDeckRemote({
  gameId,
  mood = 'santai',
  description = '',
  count,
} = {}) {
  if (!canCallProtectedApi() || !gameId) {
    return { ok: false, status: 0, data: null };
  }
  const url = `${API_BASE}/api/v1/questions/deck`;
  log.info('POST questions/deck', { gameId, mood, hasDescription: Boolean(description?.trim()) });
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: buildAuthHeaders(),
      body: JSON.stringify({
        gameId,
        mood,
        description: String(description || '').trim(),
        count,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      log.warn('POST questions/deck gagal', { status: res.status, data });
      return { ok: false, status: res.status, data: null };
    }
    log.info('POST questions/deck sukses', {
      source: data?.source,
      count: Array.isArray(data?.items) ? data.items.length : 0,
    });
    return { ok: true, status: res.status, data };
  } catch (err) {
    log.warn('POST questions/deck error, fallback ke lokal', err);
    return { ok: false, status: 0, data: null };
  }
}

export async function fetchPublicGamesCatalog() {
  if (!isRemoteApiConfigured()) return null;
  try {
    const res = await fetch(`${API_BASE}/api/v1/games`);
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data?.games) ? data.games : null;
  } catch {
    return null;
  }
}

function buildAdminHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const tgInitData = getTelegramInitData();
  if (tgInitData) {
    headers['X-Telegram-Init-Data'] = tgInitData;
  }
  return headers;
}

async function adminRequest(path, options = {}) {
  if (!isRemoteApiConfigured()) {
    return { ok: false, status: 0, error: 'API belum dikonfigurasi' };
  }
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        ...buildAdminHeaders(),
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, error: data?.error || 'Permintaan admin gagal' };
    }
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, status: 0, error: 'Gagal terhubung ke server' };
  }
}

export function fetchAdminGames() {
  return adminRequest('/api/v1/admin/games', { method: 'GET' });
}

export function createAdminGame(payload) {
  return adminRequest('/api/v1/admin/games', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAdminGame(gameId, payload) {
  return adminRequest(`/api/v1/admin/games/${encodeURIComponent(gameId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function toggleAdminGameStatus(gameId, isActive) {
  return adminRequest(`/api/v1/admin/games/${encodeURIComponent(gameId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive: Boolean(isActive) }),
  });
}

export function deleteAdminGame(gameId) {
  return adminRequest(`/api/v1/admin/games/${encodeURIComponent(gameId)}`, {
    method: 'DELETE',
  });
}

export function fetchAdminQuestions(gameId, { search = '', limit = 25, offset = 0 } = {}) {
  const params = new URLSearchParams({
    search: search || '',
    limit: String(limit),
    offset: String(offset),
  });
  return adminRequest(`/api/v1/admin/games/${encodeURIComponent(gameId)}/questions?${params.toString()}`, {
    method: 'GET',
  });
}

export function createAdminQuestion(gameId, payload) {
  return adminRequest(`/api/v1/admin/games/${encodeURIComponent(gameId)}/questions`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAdminQuestion(questionId, payload) {
  return adminRequest(`/api/v1/admin/questions/${encodeURIComponent(questionId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteAdminQuestion(questionId) {
  return adminRequest(`/api/v1/admin/questions/${encodeURIComponent(questionId)}`, {
    method: 'DELETE',
  });
}

/**
 * Ping ringan ke /healthz untuk menjaga server Render Free tetap aktif (idle timeout Render = 15 menit).
 */
export async function pingHealthRemote() {
  if (!isRemoteApiConfigured()) return false;
  try {
    const res = await fetch(`${API_BASE}/healthz`, {
      method: 'GET',
      cache: 'no-store',
    });
    log.debug('Keep-alive /healthz', { ok: res.ok, status: res.status });
    return res.ok;
  } catch (err) {
    log.warn('Keep-alive /healthz gagal', { message: err?.message });
    return false;
  }
}
