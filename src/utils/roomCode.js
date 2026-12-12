import { buildTelegramBotUrl } from '../services/telegramService';

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export function generateRoomCode() {
  let out = '';
  for (let i = 0; i < 5; i += 1) {
    out += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return out;
}

// Selalu mengarahkan ke chat bot Telegram (?start=room_XXXXX) agar pasangan
// otomatis tercatat di bot lalu mendapat tombol "Gabung Room XXXXX".
export function buildShareUrl(roomCode) {
  const tgBotUrl = buildTelegramBotUrl(roomCode);
  if (tgBotUrl) {
    return tgBotUrl;
  }

  // Fallback hanya bila VITE_TG_BOT_USERNAME belum disetel saat dev lokal
  const url = new URL(window.location.href);
  url.searchParams.set('room', roomCode);
  return url.toString();
}

export function buildTelegramShareLink(roomCode, hostName) {
  const link = buildShareUrl(roomCode);
  const text = `Yuk main bareng di Duaan! Masuk ke Ruang Berdua ${roomCode} lewat bot Telegram — dari ${hostName}`;
  return `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
}
