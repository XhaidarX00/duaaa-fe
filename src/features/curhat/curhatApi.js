import { getTelegramInitData } from '../../services/telegramService';
import { getStorageNamespace } from '../../utils/storage';

const RAW_API_URL = (import.meta.env?.VITE_API_URL || '').trim();
const API_BASE =
  RAW_API_URL === '/' || RAW_API_URL === 'same-origin'
    ? ''
    : RAW_API_URL.replace(/\/+$/, '');

function buildHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const tgInitData = getTelegramInitData();
  if (tgInitData) {
    headers['X-Telegram-Init-Data'] = tgInitData;
    return headers;
  }
  if (import.meta.env?.DEV) {
    headers['X-Guest-Id'] = getStorageNamespace();
  }
  return headers;
}

export function isCurhatApiConfigured() {
  return RAW_API_URL !== '';
}

export function buildCurhatWsUrl(ticket, topic = 'bebas') {
  const originBase =
    API_BASE || (typeof window !== 'undefined' ? window.location.origin : '');
  const base = originBase
    .replace(/^http:\/\//i, 'ws://')
    .replace(/^https:\/\//i, 'wss://');
  const q = new URLSearchParams({ ticket, topic });
  return `${base}/ws/curhat?${q.toString()}`;
}

export async function getCurhatStatus() {
  if (!isCurhatApiConfigured()) return { enabled: false };
  const res = await fetch(`${API_BASE}/api/v1/curhat/status`, {
    headers: buildHeaders(),
  });
  if (res.status === 404 || res.status === 503) {
    return { enabled: false };
  }
  if (!res.ok) {
    throw new Error(`Status gagal (${res.status})`);
  }
  return res.json();
}

export async function resetCurhatMemory() {
  if (!isCurhatApiConfigured()) return { cleared: true };
  const res = await fetch(`${API_BASE}/api/v1/curhat/memory`, {
    method: 'DELETE',
    headers: buildHeaders(),
  });
  if (!res.ok) {
    throw new Error('Gagal menghapus ingatan sesi.');
  }
  return res.json();
}

export async function requestCurhatTicket(topic = 'bebas') {
  if (!isCurhatApiConfigured()) {
    throw new Error('Server belum terhubung.');
  }
  const res = await fetch(`${API_BASE}/api/v1/curhat/ticket`, {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({ topic }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || 'Gagal memulai panggilan.');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function submitCurhatFeedback({ rating, tags, message, lastTopic }) {
  if (!isCurhatApiConfigured()) {
    throw new Error('Server belum terhubung.');
  }
  const res = await fetch(`${API_BASE}/api/v1/curhat/feedback`, {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify({
      rating: rating || null,
      tags: Array.isArray(tags) ? tags : [],
      message: (message || '').trim(),
      lastTopic: lastTopic || '',
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || 'Gagal mengirim masukan.');
    err.status = res.status;
    throw err;
  }
  return data;
}
