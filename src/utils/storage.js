const LEGACY_GLOBAL_KEYS = [
  'duaan_profile_v1',
  'duaan_guest_id_v1',
  'duaan_history_v1',
  'duaan_streak_v1',
  'duaan_night_mode_v1',
];

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

let activeNamespace = 'default';

function sanitizeNamespace(ns) {
  const cleaned = String(ns || 'default').replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || 'default';
}

export function setStorageNamespace(ns) {
  activeNamespace = sanitizeNamespace(ns);
}

export function getStorageNamespace() {
  return activeNamespace;
}

// Hapus key global v1 lama agar cache akun Telegram sebelumnya tidak pernah bocor antar akun.
export function clearLegacyGlobalStorage() {
  try {
    LEGACY_GLOBAL_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Abaikan jika storage terbatas
  }
}

function keyFor(name) {
  return `duaan_${activeNamespace}_${name}_v2`;
}

function roomPrefix() {
  return `duaan_${activeNamespace}_room_snapshot_`;
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysBetweenISO(isoA, isoB) {
  if (!isoA || !isoB) return 999;
  const a = new Date(`${isoA}T00:00:00`);
  const b = new Date(`${isoB}T00:00:00`);
  return Math.round((b - a) / ONE_DAY_MS);
}

export function loadProfile() {
  try {
    const raw = localStorage.getItem(keyFor('profile'));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.name) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(keyFor('profile'), JSON.stringify(profile));
  } catch {
    // Abaikan
  }
}

export function hasSavedNightMode() {
  try {
    return localStorage.getItem(keyFor('night_mode')) !== null;
  } catch {
    return false;
  }
}

export function loadNightMode(fallback = false) {
  try {
    const raw = localStorage.getItem(keyFor('night_mode'));
    if (raw === null) return Boolean(fallback);
    return raw === 'true';
  } catch {
    return Boolean(fallback);
  }
}

export function saveNightMode(isNight) {
  try {
    localStorage.setItem(keyFor('night_mode'), String(Boolean(isNight)));
  } catch {
    // Abaikan
  }
}

export function saveStreak(streak) {
  try {
    localStorage.setItem(keyFor('streak'), JSON.stringify(streak));
  } catch {
    // Abaikan jika storage penuh
  }
}

export function loadStreak() {
  try {
    const raw = localStorage.getItem(keyFor('streak'));
    if (!raw) {
      return { count: 0, lastPlayedDate: null, totalScore: 0 };
    }
    const data = JSON.parse(raw);
    const today = getTodayISO();
    const diff = daysBetweenISO(data.lastPlayedDate, today);
    // Reset streak jika terlewat lebih dari 1 hari
    const activeCount = diff > 1 ? 0 : data.count || 0;
    return {
      count: activeCount,
      lastPlayedDate: data.lastPlayedDate || null,
      totalScore: data.totalScore || 0,
    };
  } catch {
    return { count: 0, lastPlayedDate: null, totalScore: 0 };
  }
}

export function saveHistory(list) {
  try {
    const safeList = Array.isArray(list) ? list.slice(0, 30) : [];
    localStorage.setItem(keyFor('history'), JSON.stringify(safeList));
  } catch {
    // Abaikan
  }
}

export function recordSessionComplete(recap) {
  const today = getTodayISO();
  const prev = loadStreak();
  let nextCount = prev.count;

  if (!prev.lastPlayedDate) {
    nextCount = 1;
  } else {
    const diff = daysBetweenISO(prev.lastPlayedDate, today);
    if (diff === 0) {
      nextCount = Math.max(1, prev.count);
    } else if (diff === 1) {
      nextCount = prev.count + 1;
    } else {
      nextCount = 1;
    }
  }

  const nextStreak = {
    count: nextCount,
    lastPlayedDate: today,
    totalScore: (prev.totalScore || 0) + (Number(recap.pointsEarned) || 0),
  };

  saveStreak(nextStreak);

  const enrichedRecap = {
    ...recap,
    streakAtTime: nextCount,
    savedAt: Date.now(),
  };

  const history = loadHistory();
  const deduped = history.filter((item) => item.id !== enrichedRecap.id);
  const updated = [enrichedRecap, ...deduped].slice(0, 30);
  saveHistory(updated);

  return { streak: nextStreak, history: updated, recap: enrichedRecap };
}

export function loadHistory() {
  try {
    const raw = localStorage.getItem(keyFor('history'));
    if (!raw) return [];
    const list = JSON.parse(raw);
    const cutoff = Date.now() - SEVEN_DAYS_MS;
    const fresh = list.filter((item) => {
      const ts = item.savedAt || (item.playedAt ? Date.parse(item.playedAt) : Date.now());
      return ts >= cutoff;
    });
    if (fresh.length !== list.length) {
      saveHistory(fresh);
    }
    return fresh;
  } catch {
    return [];
  }
}

function baseRecapId(id) {
  const s = String(id || '');
  const idx = s.search(/:(tg|guest):/);
  return idx >= 0 ? s.slice(0, idx) : s;
}

export function mergeRecapHistory(remoteItems, localItems = loadHistory()) {
  const localByBase = new Map();
  for (const item of Array.isArray(localItems) ? localItems : []) {
    if (!item?.id) continue;
    localByBase.set(baseRecapId(item.id), item);
  }

  const seenBase = new Set();
  const merged = [];

  for (const item of Array.isArray(remoteItems) ? remoteItems : []) {
    if (!item?.id) continue;
    const base = baseRecapId(item.id);
    seenBase.add(base);
    const localMatch = localByBase.get(base);
    merged.push({
      ...item,
      streakAtTime: item.streakAtTime || localMatch?.streakAtTime,
      savedAt: item.playedAt ? Date.parse(item.playedAt) : localMatch?.savedAt || Date.now(),
    });
  }

  for (const item of Array.isArray(localItems) ? localItems : []) {
    if (!item?.id) continue;
    const base = baseRecapId(item.id);
    if (seenBase.has(base)) continue;
    seenBase.add(base);
    merged.push(item);
  }

  merged.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  return merged.slice(0, 30);
}

export function cleanupStaleRoomSnapshots() {
  try {
    const now = Date.now();
    const prefix = roomPrefix();
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && (key.startsWith(prefix) || key.startsWith('duaan_room_snapshot_'))) {
        try {
          const parsed = JSON.parse(localStorage.getItem(key));
          if (!parsed?.updatedAt || now - parsed.updatedAt > ONE_DAY_MS) {
            toRemove.push(key);
          }
        } catch {
          toRemove.push(key);
        }
      }
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Abaikan jika storage terbatas
  }
}

export function saveRoomSnapshot(code, state) {
  try {
    localStorage.setItem(
      `${roomPrefix()}${code}`,
      JSON.stringify({ updatedAt: Date.now(), state })
    );
  } catch {
    // Quota penuh
  }
}

export function loadRoomSnapshot(code) {
  try {
    const raw = localStorage.getItem(`${roomPrefix()}${code}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.updatedAt || Date.now() - parsed.updatedAt > ONE_DAY_MS) {
      localStorage.removeItem(`${roomPrefix()}${code}`);
      return null;
    }
    return parsed.state || null;
  } catch {
    return null;
  }
}

export function hasRecapImageSaved(recapId) {
  if (!recapId) return false;
  try {
    const raw = localStorage.getItem(keyFor('saved_recap_images'));
    if (!raw) return false;
    const list = JSON.parse(raw);
    return Array.isArray(list) && list.includes(recapId);
  } catch {
    return false;
  }
}

export function markRecapImageSaved(recapId) {
  if (!recapId) return;
  try {
    const raw = localStorage.getItem(keyFor('saved_recap_images'));
    const list = raw ? JSON.parse(raw) : [];
    const safe = Array.isArray(list) ? list : [];
    if (!safe.includes(recapId)) {
      const updated = [recapId, ...safe].slice(0, 30);
      localStorage.setItem(keyFor('saved_recap_images'), JSON.stringify(updated));
    }
  } catch {
    // Abaikan jika storage penuh
  }
}

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

export function saveActiveRoomSession({ roomCode, role }) {
  if (!roomCode) return;
  try {
    localStorage.setItem(
      keyFor('active_room'),
      JSON.stringify({ roomCode: String(roomCode).toUpperCase(), role: role || 'host', updatedAt: Date.now() })
    );
  } catch {
    // Abaikan
  }
}

export function loadActiveRoomSession() {
  try {
    const raw = localStorage.getItem(keyFor('active_room'));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.roomCode || !parsed?.updatedAt || Date.now() - parsed.updatedAt > SIX_HOURS_MS) {
      localStorage.removeItem(keyFor('active_room'));
      return null;
    }
    return { roomCode: parsed.roomCode, role: parsed.role || 'partner' };
  } catch {
    return null;
  }
}

export function clearActiveRoomSession() {
  try {
    localStorage.removeItem(keyFor('active_room'));
  } catch {
    // Abaikan
  }
}
