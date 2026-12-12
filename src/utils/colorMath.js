export function hslToCss({ h, s, l }) {
  return `hsl(${Math.round(h)}, ${Math.round(s)}%, ${Math.round(l)}%)`;
}

export function hslToRgb({ h, s, l }) {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) {
    r = c; g = x; b = 0;
  } else if (h < 120) {
    r = x; g = c; b = 0;
  } else if (h < 180) {
    r = 0; g = c; b = x;
  } else if (h < 240) {
    r = 0; g = x; b = c;
  } else if (h < 300) {
    r = x; g = 0; b = c;
  } else {
    r = c; g = 0; b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

export function hslToHex(hsl) {
  const { r, g, b } = hslToRgb(hsl);
  return `#${[r, g, b]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

export function calculateColorSimilarity(targetHsl, guessHsl) {
  const a = hslToRgb(targetHsl);
  const b = hslToRgb(guessHsl);
  // Weighted RGB distance (approximates human perception)
  const rMean = (a.r + b.r) / 2;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  const dist = Math.sqrt(
    (2 + rMean / 256) * dr * dr +
      4 * dg * dg +
      (2 + (255 - rMean) / 256) * db * db
  );
  const maxDist = 764.833;
  const similarity = Math.max(0, Math.min(100, Math.round((1 - dist / maxDist) * 100)));
  return similarity;
}

export function generateTargetColors(count = 5) {
  const colors = [];
  for (let i = 0; i < count; i += 1) {
    colors.push({
      h: Math.floor(Math.random() * 360),
      s: Math.floor(45 + Math.random() * 45),
      l: Math.floor(32 + Math.random() * 38),
    });
  }
  return colors;
}

export function generateBotColorGuess(target) {
  const jitter = (val, range, min, max, wrap = false) => {
    const delta = Math.round((Math.random() * 2 - 1) * range);
    if (wrap) return (val + delta + 360) % 360;
    return Math.max(min, Math.min(max, val + delta));
  };
  return {
    h: jitter(target.h, 28, 0, 359, true),
    s: jitter(target.s, 18, 10, 100),
    l: jitter(target.l, 15, 15, 85),
  };
}
