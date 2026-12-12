export const AVATAR_COLORS = [
  { id: 'red', label: 'Merah Hangat', hex: '#EF4444', text: '#FFFFFF' },
  { id: 'blue', label: 'Biru Langit', hex: '#3B82F6', text: '#FFFFFF' },
  { id: 'yellow', label: 'Kuning Cerah', hex: '#FACC15', text: '#1F2937' },
  { id: 'green', label: 'Hijau Segar', hex: '#22C55E', text: '#FFFFFF' },
  { id: 'orange', label: 'Oranye Senja', hex: '#F59E0B', text: '#FFFFFF' },
];

export const QUICK_REACTIONS = [
  { id: 'heart', emoji: '❤️', label: 'Sayang' },
  { id: 'laugh', emoji: '😂', label: 'Ngakak' },
  { id: 'blush', emoji: '😳', label: 'Salting' },
  { id: 'clap', emoji: '👏', label: 'Keren' },
];

export const MOOD_OPTIONS = [
  { id: 'santai', label: 'Santai & Lucu', shortLabel: 'Santai', desc: 'Ringan, receh, cocok buat cairin suasana' },
  { id: 'deep', label: 'Deep Talk', shortLabel: 'Deep Talk', desc: 'Obrolan jujur dari hati ke hati' },
  { id: 'romantis', label: 'Romantis Ringan', shortLabel: 'Romantis', desc: 'Manis, hangat, bikin kangen' },
];

export const FILTER_TABS = [
  { id: 'all', label: 'Semua' },
  { id: 'santai', label: 'Santai' },
  { id: 'deep', label: 'Deep Talk' },
  { id: 'romantis', label: 'Romantis' },
];

export function getGreetingByTime() {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return 'Pagi';
  if (hour >= 11 && hour < 15) return 'Siang';
  if (hour >= 15 && hour < 19) return 'Sore';
  return 'Malam';
}
