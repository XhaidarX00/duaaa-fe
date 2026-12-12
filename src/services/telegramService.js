/**
 * Telegram Mini App (TMA) Adapter — Bot API 6.1 s/d 8.0+
 * Ketat memvalidasi identitas akun Telegram (initData + user.id) dan membangun tautan chat bot.
 */

function getWebApp() {
  if (typeof window === 'undefined') return null;
  return window.Telegram?.WebApp || null;
}

export function isTelegramMiniApp() {
  const tg = getWebApp();
  if (!tg) return false;
  return Boolean(tg.initData && tg.initData.length > 0 && tg.initDataUnsafe?.user?.id);
}

export function getTelegramUser() {
  if (!isTelegramMiniApp()) return null;
  return getWebApp()?.initDataUnsafe?.user || null;
}

export function getTelegramInitData() {
  if (!isTelegramMiniApp()) return '';
  return getWebApp()?.initData || '';
}

export function getTelegramBotUsername() {
  return (import.meta.env?.VITE_TG_BOT_USERNAME || '').trim().replace(/^@+/, '');
}

export function buildTelegramBotUrl(roomCode = '') {
  const botUsername = getTelegramBotUsername();
  if (!botUsername) return '';
  const cleaned = String(roomCode || '')
    .replace(/^(room|voice)[_-]?/i, '')
    .replace(/[^A-Za-z]/g, '')
    .toUpperCase();
  if (cleaned.length === 5) {
    return `https://t.me/${botUsername}?start=room_${cleaned}`;
  }
  return `https://t.me/${botUsername}`;
}

export function getTelegramStartRoomCode() {
  const startParam = isTelegramMiniApp() ? getWebApp()?.initDataUnsafe?.start_param : null;
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const queryRoom = params?.get('room') || params?.get('voice') || null;
  const raw = startParam || queryRoom;
  if (!raw) return null;
  const cleaned = String(raw)
    .replace(/^(room|voice)[_-]?/i, '')
    .replace(/[^A-Za-z]/g, '')
    .toUpperCase();
  return cleaned.length === 5 ? cleaned : null;
}

export function getTelegramColorScheme() {
  if (!isTelegramMiniApp()) return null;
  return getWebApp()?.colorScheme || null; // 'light' | 'dark'
}

export function getTelegramViewportMetrics() {
  const tg = getWebApp();
  if (!isTelegramMiniApp() || !tg) {
    return {
      isTelegram: false,
      isFullscreen: false,
      viewportHeight: null,
      safeTop: 0,
      safeBottom: 0,
      safeLeft: 0,
      safeRight: 0,
    };
  }

  const sysSafe = tg.safeAreaInset || { top: 0, bottom: 0, left: 0, right: 0 };
  const contentSafe = tg.contentSafeAreaInset || { top: 0, bottom: 0, left: 0, right: 0 };

  const safeTop = (Number(sysSafe.top) || 0) + (Number(contentSafe.top) || 0);
  const safeBottom = Math.max(Number(sysSafe.bottom) || 0, Number(contentSafe.bottom) || 0);
  const safeLeft = (Number(sysSafe.left) || 0) + (Number(contentSafe.left) || 0);
  const safeRight = (Number(sysSafe.right) || 0) + (Number(contentSafe.right) || 0);

  return {
    isTelegram: true,
    isFullscreen: Boolean(tg.isFullscreen),
    viewportHeight: tg.viewportStableHeight || tg.viewportHeight || null,
    safeTop,
    safeBottom,
    safeLeft,
    safeRight,
  };
}

export function initTelegramMiniApp({ onMetricsChange, onThemeChange } = {}) {
  const tg = getWebApp();
  if (!isTelegramMiniApp() || !tg) {
    return () => {};
  }

  try {
    tg.ready();
    tg.expand();

    // Mencegah gestur swipe vertikal menutup Mini App saat main kartu / geser slider
    if (typeof tg.disableVerticalSwipes === 'function') {
      tg.disableVerticalSwipes();
    }

    // Aktifkan fullscreen edge-to-edge (Bot API 8.0+) agar header solid Telegram hilang
    if (
      typeof tg.requestFullscreen === 'function' &&
      (!tg.isVersionAtLeast || tg.isVersionAtLeast('8.0'))
    ) {
      try {
        tg.requestFullscreen();
      } catch {
        // Fallback aman ke expanded mode di klien yang belum mendukung fullscreen
      }
    }
  } catch {
    // Tetap lanjut jika ada method yang tidak didukung versi klien lama
  }

  const handleMetrics = () => {
    if (onMetricsChange) onMetricsChange(getTelegramViewportMetrics());
  };

  const handleTheme = () => {
    if (onThemeChange) onThemeChange(tg.colorScheme === 'dark');
  };

  if (typeof tg.onEvent === 'function') {
    tg.onEvent('viewportChanged', handleMetrics);
    tg.onEvent('safeAreaChanged', handleMetrics);
    tg.onEvent('contentSafeAreaChanged', handleMetrics);
    tg.onEvent('fullscreenChanged', handleMetrics);
    tg.onEvent('themeChanged', handleTheme);
  }

  handleMetrics();

  return () => {
    if (typeof tg.offEvent === 'function') {
      tg.offEvent('viewportChanged', handleMetrics);
      tg.offEvent('safeAreaChanged', handleMetrics);
      tg.offEvent('contentSafeAreaChanged', handleMetrics);
      tg.offEvent('fullscreenChanged', handleMetrics);
      tg.offEvent('themeChanged', handleTheme);
    }
  };
}

export function syncTelegramChromeColors(isNight) {
  const tg = getWebApp();
  if (!isTelegramMiniApp() || !tg) return;
  const hex = isNight ? '#18181B' : '#FFFFFF';
  try {
    if (typeof tg.setHeaderColor === 'function') tg.setHeaderColor(hex);
    if (typeof tg.setBackgroundColor === 'function') tg.setBackgroundColor(hex);
    if (typeof tg.setBottomBarColor === 'function') tg.setBottomBarColor(hex);
  } catch {
    // Abaikan pada versi lama
  }
}

export function setTelegramClosingConfirmation(enabled) {
  const tg = getWebApp();
  if (!isTelegramMiniApp() || !tg) return;
  try {
    if (enabled && typeof tg.enableClosingConfirmation === 'function') {
      tg.enableClosingConfirmation();
    } else if (!enabled && typeof tg.disableClosingConfirmation === 'function') {
      tg.disableClosingConfirmation();
    }
  } catch {
    // Abaikan
  }
}

export function bindTelegramBackButton(handler) {
  const tg = getWebApp();
  if (!isTelegramMiniApp() || !tg?.BackButton) {
    return () => {};
  }

  if (!handler) {
    try {
      tg.BackButton.hide();
    } catch {
      // Abaikan
    }
    return () => {};
  }

  try {
    tg.BackButton.show();
    tg.BackButton.onClick(handler);
  } catch {
    // Abaikan
  }

  return () => {
    try {
      tg.BackButton.offClick(handler);
    } catch {
      // Abaikan
    }
  };
}

export function triggerHaptic(type = 'light') {
  const tg = getWebApp();
  if (isTelegramMiniApp() && tg?.HapticFeedback) {
    try {
      if (type === 'success' || type === 'warning' || type === 'error') {
        tg.HapticFeedback.notificationOccurred(type);
      } else {
        tg.HapticFeedback.impactOccurred(type);
      }
      return;
    } catch {
      // Lanjut ke fallback
    }
  }
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(type === 'heavy' || type === 'warning' ? [80, 40, 80] : 25);
  }
}

export function openExternalUrl(url, { telegramLink = false } = {}) {
  const tg = getWebApp();
  if (isTelegramMiniApp() && tg) {
    try {
      if (telegramLink && typeof tg.openTelegramLink === 'function') {
        tg.openTelegramLink(url);
        return;
      }
      if (typeof tg.openLink === 'function') {
        tg.openLink(url);
        return;
      }
    } catch {
      // Fallback ke window.open
    }
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function closeTelegramMiniApp() {
  const tg = getWebApp();
  if (tg) {
    try {
      if (typeof tg.disableClosingConfirmation === 'function') {
        tg.disableClosingConfirmation();
      }
      if (typeof tg.close === 'function') {
        tg.close();
        return true;
      }
    } catch {
      // Abaikan
    }
  }
  return false;
}
