function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth, maxLines = 4) {
  const words = String(text || '').split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

export function renderRecapCanvas(recap, isNight = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = isNight ? '#18181B' : '#FFFFFF';
  ctx.fillRect(0, 0, 1080, 1920);

  // Top subtle accent strip
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(0, 0, 1080, 28);

  // Brand header
  ctx.fillStyle = isNight ? '#F4F4F5' : '#1F2937';
  ctx.font = '700 64px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DUAAN', 540, 160, 900);

  ctx.fillStyle = isNight ? '#A1A1AA' : '#6B7280';
  ctx.font = '700 34px Nunito, sans-serif';
  ctx.fillText('DATE RECAP • ' + (recap.dateLabel || 'Hari Ini').toUpperCase(), 540, 220, 920);

  // Main Tactile Card Shadow
  drawRoundedRect(ctx, 90, 300, 900, 1180, 56);
  ctx.fillStyle = isNight ? '#09090B' : '#D1D5DB';
  ctx.fill();

  // Main Tactile Card
  drawRoundedRect(ctx, 90, 282, 900, 1180, 56);
  ctx.fillStyle = isNight ? '#27272A' : '#F9FAFB';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = isNight ? '#3F3F46' : '#E5E7EB';
  ctx.stroke();

  // Game Pill
  drawRoundedRect(ctx, 240, 355, 600, 84, 42);
  ctx.fillStyle = '#3B82F6';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 34px Fredoka, sans-serif';
  ctx.fillText(recap.gameTitle || 'Duaan Game', 540, 410, 540);

  // Couple Names (protected with maxWidth)
  ctx.fillStyle = isNight ? '#F4F4F5' : '#1F2937';
  ctx.font = '700 54px Fredoka, sans-serif';
  ctx.fillText(
    `${recap.hostName || 'Kamu'}  &  ${recap.partnerName || 'Pasangan'}`,
    540,
    540,
    800
  );

  // Big Score Highlight Card
  drawRoundedRect(ctx, 165, 610, 750, 330, 44);
  ctx.fillStyle = isNight ? '#3F361C' : '#FEF3C7';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#FACC15';
  ctx.stroke();

  ctx.fillStyle = isNight ? '#FEF08A' : '#92400E';
  ctx.font = '700 32px Nunito, sans-serif';
  ctx.fillText(recap.metricLabel || 'SKOR KECOCOKAN', 540, 690, 680);

  ctx.fillStyle = isNight ? '#FFFFFF' : '#1F2937';
  ctx.font = '700 132px Fredoka, sans-serif';
  ctx.fillText(String(recap.headlineMetric || '100%'), 540, 845, 680);

  ctx.fillStyle = isNight ? '#FDE68A' : '#78350F';
  ctx.font = '700 34px Nunito, sans-serif';
  ctx.fillText(recap.subMetric || 'Kompak banget hari ini!', 540, 905, 680);

  // Highlight Moment Box
  drawRoundedRect(ctx, 165, 995, 750, 310, 36);
  ctx.fillStyle = isNight ? '#18181B' : '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = isNight ? '#3F3F46' : '#E5E7EB';
  ctx.stroke();

  ctx.fillStyle = '#EF4444';
  ctx.font = '700 30px Fredoka, sans-serif';
  ctx.fillText('MOMEN TERBAIK', 540, 1060, 660);

  ctx.fillStyle = isNight ? '#E4E4E7' : '#374151';
  ctx.font = '600 34px Nunito, sans-serif';
  const lines = wrapTextLines(ctx, `"${recap.highlightMoment || 'Seru banget main bareng!'}"`, 650, 4);
  lines.forEach((line, idx) => {
    ctx.fillText(line, 540, 1125 + idx * 48, 660);
  });

  // Streak Pill inside card footer
  drawRoundedRect(ctx, 320, 1345, 440, 74, 37);
  ctx.fillStyle = '#FACC15';
  ctx.fill();
  ctx.fillStyle = '#1F2937';
  ctx.font = '700 32px Fredoka, sans-serif';
  ctx.fillText(`Streak Berdua: ${recap.streakAtTime || 1} Hari`, 540, 1393, 400);

  // Footer note
  ctx.fillStyle = isNight ? '#A1A1AA' : '#6B7280';
  ctx.font = '600 34px Nunito, sans-serif';
  ctx.fillText('Main bareng tanpa download • duaan.web', 540, 1630, 880);

  ctx.fillStyle = isNight ? '#71717A' : '#9CA3AF';
  ctx.font = '700 28px Roboto Mono, monospace';
  ctx.fillText(`ROOM ${recap.roomCode || 'DUAAN'}`, 540, 1700, 880);

  return canvas;
}

export function renderRecapDataURL(recap, isNight = false) {
  const canvas = renderRecapCanvas(recap, isNight);
  return canvas.toDataURL('image/png');
}

export function renderRecapCanvasBlob(recap, isNight = false) {
  const canvas = renderRecapCanvas(recap, isNight);
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        try {
          const dataUrl = canvas.toDataURL('image/png');
          const byteString = atob(dataUrl.split(',')[1]);
          const ab = new ArrayBuffer(byteString.length);
          const ia = new Uint8Array(ab);
          for (let i = 0; i < byteString.length; i += 1) {
            ia[i] = byteString.charCodeAt(i);
          }
          resolve(new Blob([ab], { type: 'image/png' }));
        } catch (err) {
          reject(err);
        }
      }, 'image/png');
      return;
    }
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const byteString = atob(dataUrl.split(',')[1]);
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i += 1) {
        ia[i] = byteString.charCodeAt(i);
      }
      resolve(new Blob([ab], { type: 'image/png' }));
    } catch (err) {
      reject(err);
    }
  });
}

export async function downloadRecapCanvasPNG(recap, isNight = false) {
  const blob = await renderRecapCanvasBlob(recap, isNight);
  const safeName = (recap?.gameId || 'duaan').replace(/[^a-z0-9-]/gi, '') || 'duaan';
  const filename = `duaan-recap-${safeName}-${Date.now()}.png`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File === 'function') {
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Date Recap • Duaan',
        });
        return { ok: true, method: 'share' };
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        return { ok: false, method: 'cancelled' };
      }
      // Lanjut ke download anchor
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  return { ok: true, method: 'download' };
}
