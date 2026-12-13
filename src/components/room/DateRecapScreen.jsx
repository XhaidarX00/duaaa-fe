import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Download, ExternalLink, Flame, Headphones, Heart, Home, RotateCcw, Send, X } from 'lucide-react';
import {
  downloadRecapCanvasPNG,
  renderRecapCanvasBlob,
  renderRecapDataURL,
} from '../../utils/recapCanvas';
import { hasRecapImageSaved, markRecapImageSaved } from '../../utils/storage';
import {
  buildTelegramBotUrl,
  isTelegramMiniApp,
  openExternalUrl,
} from '../../services/telegramService';
import { isRemoteApiConfigured, sendRecapPhotoToTelegram } from '../../services/apiService';
import { createLogger } from '../../utils/logger';
import TopHeader from '../common/TopHeader';
import TactileButton from '../common/TactileButton';

const log = createLogger('DateRecap');

export default function DateRecapScreen({
  recap,
  isNight,
  onToggleNight,
  onPlayAgain,
  onGoHome,
  canPlayAgain = true,
  fromHistory = false,
  onToast,
  voiceDock = null,
}) {
  const isCurhat = recap?.gameId === 'curhat-ai';
  const inTelegram = isTelegramMiniApp() && isRemoteApiConfigured();
  const [saveStatus, setSaveStatus] = useState(() =>
    !fromHistory && hasRecapImageSaved(recap?.id) ? 'sent' : 'idle'
  );
  const [previewModal, setPreviewModal] = useState(null);

  useEffect(() => {
    setSaveStatus(!fromHistory && hasRecapImageSaved(recap?.id) ? 'sent' : 'idle');
    setPreviewModal(null);
  }, [recap?.id, fromHistory]);

  useEffect(() => {
    if (!fromHistory || saveStatus !== 'sent') return undefined;
    const timer = window.setTimeout(() => {
      setSaveStatus('idle');
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [fromHistory, saveStatus]);

  const handleDownload = async () => {
    if (saveStatus !== 'idle') return;
    setSaveStatus('sending');

    try {
      if (inTelegram) {
        const blob = await renderRecapCanvasBlob(recap, isNight);
        const res = await sendRecapPhotoToTelegram({ blob, recap });
        if (res.ok) {
          markRecapImageSaved(recap?.id);
          setSaveStatus('sent');
          if (onToast) onToast('Poster dikirim ke chat Telegram-mu!');
          return;
        }

        log.warn('Fallback ke modal preview karena kirim Telegram gagal', res);
        setSaveStatus('idle');
        const dataUrl = renderRecapDataURL(recap, isNight);
        setPreviewModal({
          url: dataUrl,
          needsBotStart: res.code === 'BOT_NOT_STARTED',
          errorMessage: res.error || 'Gagal mengirim poster ke Telegram.',
        });
        if (onToast) onToast(res.error || 'Gagal mengirim ke Telegram.');
        return;
      }

      const dlRes = await downloadRecapCanvasPNG(recap, isNight);
      if (dlRes.ok) {
        markRecapImageSaved(recap?.id);
        setSaveStatus('sent');
        if (onToast) {
          onToast(
            dlRes.method === 'share'
              ? 'Poster siap disimpan atau dibagikan!'
              : 'Date Recap 9:16 berhasil diunduh!'
          );
        }
        return;
      }

      setSaveStatus('idle');
    } catch (err) {
      log.error('Gagal memproses poster Date Recap', err);
      setSaveStatus('idle');
      try {
        const dataUrl = renderRecapDataURL(recap, isNight);
        setPreviewModal({
          url: dataUrl,
          needsBotStart: false,
          errorMessage: 'Tekan & tahan gambar di bawah untuk menyimpan manual.',
        });
      } catch {
        if (onToast) onToast('Gagal menyiapkan gambar poster.');
      }
    }
  };

  const botUrl = buildTelegramBotUrl();

  const buttonLabel =
    saveStatus === 'sending'
      ? inTelegram
        ? 'Mengirim ke Telegram...'
        : 'Menyiapkan Gambar...'
      : saveStatus === 'sent'
      ? inTelegram
        ? 'Terkirim ke Chat Telegram ✓'
        : 'Gambar Tersimpan ✓'
      : inTelegram
      ? 'Kirim Poster ke Chat Telegram'
      : 'Simpan Gambar (PNG 9:16)';

  const posterButton = (
    <TactileButton
      variant={saveStatus === 'sent' ? 'neutral' : 'primary'}
      size="lg"
      fullWidth
      disabled={saveStatus !== 'idle'}
      onClick={handleDownload}
    >
      {saveStatus === 'sent' ? (
        <Check className="w-5 h-5" strokeWidth={2.5} />
      ) : inTelegram ? (
        <Send className="w-5 h-5" strokeWidth={2.25} />
      ) : (
        <Download className="w-5 h-5" strokeWidth={2.25} />
      )}
      <span>{buttonLabel}</span>
    </TactileButton>
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <TopHeader
        subtitle={fromHistory ? 'Riwayat Kencan' : 'Sesi Selesai'}
        title={isCurhat ? 'Ringkasan Curhat' : 'Date Recap'}
        isNight={isNight}
        onToggleNight={onToggleNight}
      />

      {voiceDock}

      <div className="flex-1 overflow-y-auto px-5 pt-2 pb-12 space-y-5">
        {/* Kartu Poster Vertikal 9:16 */}
        <div className="mx-auto w-full max-w-[330px] aspect-[9/16] rounded-[28px] bg-[#F9FAFB] dark:bg-[#27272A] border-[3px] border-[#E5E7EB] dark:border-[#3F3F46] shadow-[0_8px_0_0_#D1D5DB] dark:shadow-[0_8px_0_0_#09090B] overflow-hidden flex flex-col justify-between p-5 relative">
          <div className="absolute top-0 inset-x-0 h-2.5 bg-[#EF4444]" />

          <div className="text-center pt-2 space-y-1">
            <p className="font-display font-bold text-lg tracking-wide text-[#1F2937] dark:text-[#F4F4F5]">
              DUAAN
            </p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
              DATE RECAP • {recap.dateLabel}
            </p>
            <div className="pt-2">
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#3B82F6] text-white font-display font-semibold text-xs">
                {recap.gameTitle}
              </span>
            </div>
            <p className="font-display font-bold text-xl text-[#1F2937] dark:text-[#F4F4F5] pt-1.5 flex items-center justify-center gap-1.5 truncate">
              <span className="truncate">{recap.hostName}</span>
              {isCurhat ? (
                <Headphones className="w-4 h-4 text-[#3B82F6] shrink-0" />
              ) : (
                <Heart className="w-4 h-4 text-[#EF4444] fill-[#EF4444] shrink-0" />
              )}
              <span className="truncate">{recap.partnerName}</span>
            </p>
          </div>

          {/* Highlight Metric */}
          <div className="rounded-[22px] bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] p-4 text-center space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#92400E] dark:text-[#FEF08A]">
              {recap.metricLabel}
            </p>
            <p className="font-display font-bold text-[44px] leading-none text-[#1F2937] dark:text-white py-1">
              {recap.headlineMetric}
            </p>
            <p className="text-xs font-bold text-[#78350F] dark:text-[#FDE68A]">
              {recap.subMetric}
            </p>
          </div>

          {/* Best Moment */}
          <div className="rounded-[18px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-3.5 text-center space-y-1">
            <p className="font-display font-bold text-[11px] uppercase tracking-wider text-[#EF4444]">
              Momen Terbaik
            </p>
            <p className="text-xs font-semibold text-[#374151] dark:text-[#E4E4E7] leading-relaxed line-clamp-3">
              &ldquo;{recap.highlightMoment}&rdquo;
            </p>
          </div>

          {/* Footer Badge */}
          {isCurhat ? (
            <div className="flex flex-col items-center gap-1.5">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#DBEAFE] dark:bg-[#1E3A8A]/60 text-[#1D4ED8] dark:text-[#BFDBFE] font-display font-bold text-xs">
                <Headphones className="w-3.5 h-3.5" />
                <span>Sesi Solo Privat</span>
              </div>
              <p className="font-mono text-[10px] font-bold text-[#9CA3AF]">
                RUANG CURHAT AI
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FACC15] text-[#1F2937] font-display font-bold text-xs">
                <Flame className="w-3.5 h-3.5 text-[#EF4444] fill-[#EF4444]" />
                <span>Streak Berdua: {recap.streakAtTime || 1} Hari</span>
              </div>
              <p className="font-mono text-[10px] font-bold text-[#9CA3AF]">
                ROOM {recap.roomCode}
              </p>
            </div>
          )}
        </div>

        {/* Sticky Thumb-Zone Actions */}
        <div className="space-y-3 pt-2 pb-2">
          {fromHistory ? (
            <>
              {!isCurhat && posterButton}

              <TactileButton
                variant="neutral"
                size="lg"
                fullWidth
                onClick={onGoHome}
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={2.25} />
                <span>Kembali</span>
              </TactileButton>
            </>
          ) : (
            <>
              {posterButton}

              <div className="grid grid-cols-2 gap-3">
                {canPlayAgain && (
                  <TactileButton variant="secondary" size="md" onClick={onPlayAgain}>
                    <RotateCcw className="w-4 h-4" strokeWidth={2.25} />
                    <span>Main Lagi</span>
                  </TactileButton>
                )}
                <TactileButton
                  variant="neutral"
                  size="md"
                  className={canPlayAgain ? '' : 'col-span-2'}
                  onClick={onGoHome}
                >
                  <Home className="w-4 h-4" strokeWidth={2.25} />
                  <span>Beranda</span>
                </TactileButton>
              </div>
            </>
          )}
        </div>
      </div>

      {previewModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-[360px] rounded-[24px] bg-[#FFFFFF] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display font-bold text-sm text-[#1F2937] dark:text-[#F4F4F5]">
                Preview Poster 9:16
              </p>
              <button
                type="button"
                aria-label="Tutup preview"
                onClick={() => setPreviewModal(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F3F4F6] dark:bg-[#27272A] text-[#374151] dark:text-[#D4D4D8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {previewModal.errorMessage && (
              <p className="text-xs font-semibold text-[#B45309] dark:text-[#FDE68A] bg-[#FEF3C7] dark:bg-[#3F361C] rounded-[12px] px-3 py-2">
                {previewModal.errorMessage}
              </p>
            )}

            <div className="max-h-[55vh] overflow-y-auto rounded-[16px] border border-[#E5E7EB] dark:border-[#3F3F46]">
              <img
                src={previewModal.url}
                alt="Date Recap Poster"
                className="w-full h-auto block"
              />
            </div>

            <p className="text-[11px] text-center text-[#6B7280] dark:text-[#A1A1AA] font-semibold">
              Tekan dan tahan gambar di atas untuk menyimpan ke galeri.
            </p>

            {previewModal.needsBotStart && botUrl && (
              <TactileButton
                variant="secondary"
                size="sm"
                fullWidth
                onClick={() => openExternalUrl(botUrl, { telegramLink: true })}
              >
                <Send className="w-4 h-4" />
                <span>Buka Chat Bot &amp; Tekan /start</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </TactileButton>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
