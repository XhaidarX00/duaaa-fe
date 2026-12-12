export function normalizeAnswer(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isAnswerMatch(guess, expected) {
  const g = normalizeAnswer(guess);
  const e = normalizeAnswer(expected);
  if (!g || !e) return false;
  if (g === e) return true;
  // Toleransi jika jawaban berupa frasa dan user menulis tanpa spasi atau sebaliknya
  if (g.replace(/\s+/g, '') === e.replace(/\s+/g, '')) return true;
  return false;
}

export function buildAnswerHint(answer) {
  const clean = String(answer || '').trim();
  if (!clean) return '';
  return clean
    .split(/\s+/)
    .map((word) => {
      if (word.length <= 1) return word;
      if (word.length <= 3) return word[0] + ' _'.repeat(word.length - 1);
      return word[0] + ' _'.repeat(word.length - 2) + ' ' + word[word.length - 1];
    })
    .join('   ');
}
