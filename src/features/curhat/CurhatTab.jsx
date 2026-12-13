import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryLow,
  Brain,
  Captions,
  CheckCircle2,
  Clock,
  Gamepad2,
  Heart,
  Home,
  Mic,
  MicOff,
  Phone,
  PhoneCall,
  PhoneOff,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
  User,
} from 'lucide-react';
import TopHeader from '../../components/common/TopHeader';
import TactileCard from '../../components/common/TactileCard';
import TactileButton from '../../components/common/TactileButton';
import { triggerHaptic } from '../../services/telegramService';
import {
  getCurhatStatus,
  resetCurhatMemory,
  submitCurhatFeedback,
} from './curhatApi';
import { CurhatVoiceClient } from './CurhatVoiceClient';

const TOPICS = [
  { id: 'relasi', label: 'LDR & Hubungan', sub: 'Rindu, HTS, virtual', icon: Heart },
  { id: 'keluarga', label: 'Rumah & Ortu', sub: 'Strict parents, konflik', icon: Home },
  { id: 'introvert', label: 'Sepi & Lelah', sub: 'Social battery habis', icon: User },
  { id: 'overthinking', label: 'Overthinking', sub: 'Pikiran berputar, cemas', icon: Brain },
  { id: 'hampa', label: 'Lagi Capek Aja', sub: 'Burnout, datar, berat', icon: BatteryLow },
  { id: 'bebas', label: 'Curhat Bebas', sub: 'Cerita apa saja', icon: Sparkles },
];

const VALID_TOPIC_IDS = new Set(TOPICS.map((t) => t.id));

const FEEDBACK_TAGS = [
  'Suara Natural',
  'Bikin Lega',
  'Respons Lambat',
  'Kurang Nyambung',
  'Audio Putus-putus',
];

function formatMMSS(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export default function CurhatTab({
  profile = null,
  isNight,
  onToggleNight,
  onToast,
  onGoToGames,
  onCallFocusChange,
  onSessionComplete,
  headerRightSlot = null,
}) {
  const [phase, setPhase] = useState('idle');
  const [selectedTopic, setSelectedTopic] = useState('bebas');
  const [crisisAlert, setCrisisAlert] = useState(null);

  const [loadingStatus, setLoadingStatus] = useState(true);
  const [serviceEnabled, setServiceEnabled] = useState(true);
  const [dailyQuotaSec, setDailyQuotaSec] = useState(900);
  const [remainingQuotaSec, setRemainingQuotaSec] = useState(900);
  const [memory, setMemory] = useState(null);
  const [confirmResetMem, setConfirmResetMem] = useState(false);

  const [durationSec, setDurationSec] = useState(0);
  const [maxDurationSec, setMaxDurationSec] = useState(300);
  const [warning30s, setWarning30s] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [localSpeaking, setLocalSpeaking] = useState(false);

  // Subtitle AI-Only (default OFF, instan hitam/putih solid vs transparan tanpa animasi)
  const [showSubtitle, setShowSubtitle] = useState(false);
  const [subtitleWords, setSubtitleWords] = useState([]);
  const [revealedCount, setRevealedCount] = useState(0);
  const [subtitleFrozen, setSubtitleFrozen] = useState(false);

  const [lastCallElapsed, setLastCallElapsed] = useState(0);

  const [fbRating, setFbRating] = useState(0);
  const [fbTags, setFbTags] = useState([]);
  const [fbMessage, setFbMessage] = useState('');
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbSubmitted, setFbSubmitted] = useState(false);
  const [fbCountToday, setFbCountToday] = useState(0);
  const [fbLimitToday, setFbLimitToday] = useState(3);

  const clientRef = useRef(null);
  const subtitleTimerRef = useRef(null);
  const subtitleWordsLenRef = useRef(0);
  const topicTouchedRef = useRef(false);
  const callBaseRemainingRef = useRef(900);
  const pendingSubtitleResetRef = useRef(false);

  const isCallFocused = phase === 'connecting' || phase === 'active';

  useEffect(() => {
    subtitleWordsLenRef.current = subtitleWords.length;
  }, [subtitleWords.length]);

  useEffect(() => {
    onCallFocusChange?.(isCallFocused);
    return () => onCallFocusChange?.(false);
  }, [isCallFocused, onCallFocusChange]);

  const refreshStatus = useCallback(async ({ allowQuotaRedirect = true } = {}) => {
    try {
      const data = await getCurhatStatus();
      if (!data) return;
      if (data.enabled === false) {
        setServiceEnabled(false);
        return;
      }
      setServiceEnabled(true);
      setDailyQuotaSec(data.dailyQuotaSec || 900);
      setRemainingQuotaSec(data.remainingQuotaSec ?? 900);
      setMemory(data.memory || null);
      if (
        !topicTouchedRef.current &&
        data.memory?.lastTopic &&
        VALID_TOPIC_IDS.has(data.memory.lastTopic)
      ) {
        setSelectedTopic(data.memory.lastTopic);
      }
      setFbCountToday(data.feedbackCountToday || 0);
      setFbLimitToday(data.feedbackLimitToday || 3);
      if (allowQuotaRedirect && (data.remainingQuotaSec ?? 900) <= 0) {
        setPhase((prev) => (prev === 'active' || prev === 'connecting' ? prev : 'quota'));
      }
    } catch {
      // Tetap tampilkan default aman jika offline sesaat
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  useEffect(() => {
    if (subtitleTimerRef.current) clearInterval(subtitleTimerRef.current);
    if (phase !== 'active' || subtitleFrozen || revealedCount >= subtitleWords.length) {
      return undefined;
    }
    subtitleTimerRef.current = setInterval(() => {
      setRevealedCount((prev) => (prev >= subtitleWords.length ? prev : prev + 1));
    }, 230);
    return () => clearInterval(subtitleTimerRef.current);
  }, [phase, subtitleFrozen, revealedCount, subtitleWords.length]);

  useEffect(() => {
    return () => {
      clientRef.current?.stop();
      if (subtitleTimerRef.current) clearInterval(subtitleTimerRef.current);
    };
  }, []);

  const handleStartCall = async () => {
    if (!serviceEnabled) {
      onToast?.('Ruang Curhat AI belum aktif di server.');
      return;
    }
    if (remainingQuotaSec <= 0) {
      setPhase('quota');
      return;
    }
    triggerHaptic('medium');
    setDurationSec(0);
    setWarning30s(false);
    setIsMuted(false);
    setAiSpeaking(false);
    setLocalSpeaking(false);
    setSubtitleWords([]);
    setRevealedCount(0);
    setSubtitleFrozen(false);
    pendingSubtitleResetRef.current = false;
    callBaseRemainingRef.current = remainingQuotaSec;
    setCrisisAlert(null);
    setFbSubmitted(false);
    setFbRating(0);
    setFbTags([]);
    setFbMessage('');
    setPhase('connecting');

    const client = new CurhatVoiceClient({
      onStateChange: (st) => {
        if (st.status === 'connected') {
          setPhase('active');
          setMaxDurationSec(st.maxDurationSec || 300);
          if (typeof st.remainingQuotaSec === 'number') {
            callBaseRemainingRef.current = st.remainingQuotaSec;
            setRemainingQuotaSec(st.remainingQuotaSec);
          }
          triggerHaptic('success');
        }
        if (st.warning30s) {
          setWarning30s(true);
          triggerHaptic('warning');
        }
      },
      onDuration: (sec) => {
        setDurationSec(sec);
        setRemainingQuotaSec(Math.max(0, callBaseRemainingRef.current - sec));
      },
      onQuotaSync: (rem) => {
        if (typeof rem === 'number') {
          setRemainingQuotaSec(rem);
        }
      },
      onAiSpeaking: (speaking) => setAiSpeaking(speaking),
      onLocalSpeaking: (speaking) => setLocalSpeaking(speaking),
      onAiSubtitleChunk: (chunk) => {
        const words = String(chunk).trim().split(/\s+/).filter(Boolean);
        if (words.length === 0) return;
        setSubtitleFrozen(false);

        if (pendingSubtitleResetRef.current) {
          pendingSubtitleResetRef.current = false;
          const next = words.slice(-45);
          subtitleWordsLenRef.current = next.length;
          setRevealedCount(0);
          setSubtitleWords(next);
          return;
        }

        setSubtitleWords((prev) => {
          const combined = [...prev, ...words];
          const trimmed = Math.max(0, combined.length - 45);
          const next = trimmed > 0 ? combined.slice(trimmed) : combined;
          if (trimmed > 0) {
            setRevealedCount((r) => Math.max(0, r - trimmed));
          }
          subtitleWordsLenRef.current = next.length;
          return next;
        });
      },
      onTurnComplete: () => {
        pendingSubtitleResetRef.current = true;
        setRevealedCount((prev) => Math.max(prev, subtitleWordsLenRef.current));
      },
      onInterrupted: () => {
        pendingSubtitleResetRef.current = true;
        setSubtitleFrozen(true);
        triggerHaptic('light');
      },
      onCrisisAlert: (category) => {
        setCrisisAlert(category);
        triggerHaptic('warning');
      },
      onToast: (msg) => onToast?.(msg),
      onError: (msg) => {
        onToast?.(msg);
        setPhase('idle');
      },
      onEnded: ({ elapsedSec, sessionId }) => {
        const usedSec = elapsedSec || 0;
        setLastCallElapsed(usedSec);
        setRemainingQuotaSec(Math.max(0, callBaseRemainingRef.current - usedSec));
        setAiSpeaking(false);
        setLocalSpeaking(false);
        setPhase((prev) => (prev === 'idle' ? 'idle' : 'post'));

        if (usedSec > 0 && onSessionComplete) {
          const topicMeta = TOPICS.find((t) => t.id === selectedTopic) || TOPICS[TOPICS.length - 1];
          const durationLabel = formatMMSS(usedSec);
          const dateLabel = new Date().toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
          onSessionComplete({
            id: sessionId || `curhat-${Date.now()}`,
            roomCode: 'CURHT',
            gameId: 'curhat-ai',
            gameTitle: 'Ruang Curhat AI',
            topicId: topicMeta.id,
            topicLabel: topicMeta.label,
            durationSec: usedSec,
            dateLabel,
            hostName: profile?.name || 'Kamu',
            partnerName: 'Teman Suara AI',
            headlineMetric: durationLabel,
            metricLabel: 'Durasi Curhat',
            subMetric: `Topik: ${topicMeta.label}`,
            highlightMoment: `Sesi curhat topik ${topicMeta.label} berlangsung selama ${durationLabel}.`,
            pointsEarned: 0,
          });
        }

        refreshStatus({ allowQuotaRedirect: false });
        setTimeout(() => {
          refreshStatus({ allowQuotaRedirect: false });
        }, 1500);
      },
    });

    clientRef.current = client;
    try {
      await client.start(selectedTopic);
    } catch (err) {
      if (err?.status === 429) {
        setRemainingQuotaSec(0);
        setPhase('quota');
      } else {
        onToast?.(err?.message || 'Izin mikrofon diperlukan untuk panggilan suara.');
        setPhase('idle');
      }
    }
  };

  const handleEndCall = () => {
    triggerHaptic('warning');
    clientRef.current?.stop();
  };

  const handleToggleMute = () => {
    triggerHaptic('light');
    setIsMuted((prev) => {
      const next = !prev;
      clientRef.current?.setMuted(next);
      return next;
    });
  };

  const handleResetMemory = async () => {
    try {
      await resetCurhatMemory();
      setMemory(null);
      setConfirmResetMem(false);
      onToast?.('Ingatan sesi sebelumnya dihapus.');
    } catch (err) {
      onToast?.(err?.message || 'Gagal menghapus ingatan.');
    }
  };

  const handleToggleFbTag = (tag) => {
    setFbTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (fbSubmitting || fbCountToday >= fbLimitToday) return;
    if (!fbRating && fbTags.length === 0 && !fbMessage.trim()) {
      onToast?.('Pilih rating, tag, atau tulis cerita singkat dulu ya.');
      return;
    }

    setFbSubmitting(true);
    try {
      const res = await submitCurhatFeedback({
        rating: fbRating || null,
        tags: fbTags,
        message: fbMessage,
        lastTopic: selectedTopic,
      });
      setFbCountToday(res.feedbackCountToday ?? fbCountToday + 1);
      setFbSubmitted(true);
      triggerHaptic('success');
      onToast?.('Terima kasih atas masukanmu!');
    } catch (err) {
      onToast?.(err?.message || 'Gagal mengirim masukan.');
    } finally {
      setFbSubmitting(false);
    }
  };

  if (isCallFocused) {
    const isConnecting = phase === 'connecting';
    const remainingSession = Math.max(0, maxDurationSec - durationSec);
    const activeTextColor = isNight ? '#FFFFFF' : '#000000';
    const pendingTextColor = isNight ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)';

    return (
      <div className="flex-1 flex flex-col justify-between px-5 pt-4 pb-10 overflow-y-auto select-none">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15]">
            <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
            <span className="font-display font-bold text-xs text-[#92400E] dark:text-[#FEF08A]">
              Ruang Curhat AI
            </span>
          </div>

          <div className="flex flex-col items-end gap-1">
            <div
              className={[
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 font-mono font-bold text-xs',
                warning30s
                  ? 'bg-[#FEE2E2] dark:bg-[#451A1A] border-[#EF4444] text-[#B91C1C] dark:text-[#FCA5A5]'
                  : 'bg-white dark:bg-[#27272A] border-[#E5E7EB] dark:border-[#3F3F46] text-[#1F2937] dark:text-[#F4F4F5]',
              ].join(' ')}
            >
              <Clock className="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>{isConnecting ? '--:--' : formatMMSS(durationSec)}</span>
            </div>
            <span className="text-[10px] font-mono font-semibold text-[#6B7280] dark:text-[#A1A1AA] pr-1">
              Sisa kuota: {formatMMSS(remainingQuotaSec)}
            </span>
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center gap-5 py-6">
          <div
            className={[
              'w-32 h-32 rounded-full flex items-center justify-center border-4 transition-transform duration-150',
              aiSpeaking
                ? 'bg-[#DBEAFE] dark:bg-[#1E3A8A]/60 border-[#3B82F6] scale-105 shadow-[0_8px_0_0_#1D4ED8]'
                : localSpeaking
                ? 'bg-[#DCFCE7] dark:bg-[#14532D]/60 border-[#22C55E] scale-105 shadow-[0_8px_0_0_#15803D]'
                : 'bg-white dark:bg-[#27272A] border-[#E5E7EB] dark:border-[#3F3F46] shadow-[0_8px_0_0_#D1D5DB] dark:shadow-[0_8px_0_0_#18181B]',
            ].join(' ')}
          >
            <Heart
              className={[
                'w-12 h-12',
                aiSpeaking
                  ? 'text-[#3B82F6] fill-[#3B82F6]'
                  : localSpeaking
                  ? 'text-[#22C55E] fill-[#22C55E]'
                  : 'text-[#EF4444] fill-[#EF4444]',
              ].join(' ')}
              strokeWidth={2}
            />
          </div>

          <div className="text-center space-y-1">
            <h2 className="font-display font-bold text-xl text-[#1F2937] dark:text-[#F4F4F5]">
              {isConnecting
                ? 'Menyambungkan suara...'
                : aiSpeaking
                ? 'Sedang berbicara...'
                : localSpeaking
                ? 'Mendengarkanmu...'
                : isMuted
                ? 'Mikrofon dimatikan'
                : 'Siap mendengarkan'}
            </h2>
            {warning30s && !isConnecting && (
              <p className="inline-flex items-center gap-1 text-xs font-bold text-[#EF4444]">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Sisa sesi kurang dari {remainingSession} detik</span>
              </p>
            )}
          </div>

          {crisisAlert && (
            <div className="w-full max-w-[360px] rounded-[18px] bg-[#FEF2F2] dark:bg-[#451A1A] border-2 border-[#EF4444] p-3.5 space-y-2.5 text-left">
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-[#DC2626] dark:text-[#FCA5A5] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-display font-bold text-xs text-[#991B1B] dark:text-[#FEE2E2]">
                    Keselamatanmu paling utama
                  </p>
                  <p className="text-[11px] text-[#7F1D1D] dark:text-[#FECACA] leading-snug">
                    {crisisAlert === 'abuse' || crisisAlert === 'sexual_violence'
                      ? 'Jika kondisi sedang tidak aman, utamakan menjauh ke tempat aman lalu hubungi layanan resmi:'
                      : 'Kamu nggak harus menanggung ini sendirian. Hubungi layanan konseling darurat 24 jam:'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <a
                  href="tel:119"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#DC2626] text-white text-[11px] font-bold"
                >
                  <PhoneCall className="w-3 h-3" />
                  <span>SEJIWA 119 (ext 8)</span>
                </a>
                <a
                  href="tel:129"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white dark:bg-[#18181B] border border-[#EF4444] text-[#B91C1C] dark:text-[#FCA5A5] text-[11px] font-bold"
                >
                  <PhoneCall className="w-3 h-3" />
                  <span>SAPA 129</span>
                </a>
                <a
                  href="tel:110"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white dark:bg-[#18181B] border border-[#EF4444] text-[#B91C1C] dark:text-[#FCA5A5] text-[11px] font-bold"
                >
                  <PhoneCall className="w-3 h-3" />
                  <span>Polisi 110</span>
                </a>
              </div>
            </div>
          )}

          {showSubtitle && !isConnecting && (
            <div className="w-full max-w-[360px] rounded-[20px] bg-white/90 dark:bg-[#18181B]/90 border-2 border-[#E5E7EB] dark:border-[#3F3F46] px-4 py-3.5 min-h-[84px] flex flex-col justify-center">
              {subtitleWords.length === 0 ? (
                <p className="text-center text-xs font-semibold text-[#6B7280] dark:text-[#A1A1AA]">
                  Subtitle suara AI akan muncul di sini...
                </p>
              ) : (
                <>
                  <p className="text-[15px] leading-relaxed font-semibold text-center">
                    {subtitleWords.map((word, idx) => (
                      <span
                        key={`${idx}-${word}`}
                        style={{
                          color: idx < revealedCount ? activeTextColor : pendingTextColor,
                        }}
                      >
                        {word}{' '}
                      </span>
                    ))}
                  </p>
                  {subtitleFrozen && (
                    <p className="mt-2 text-center text-[11px] font-bold text-[#6B7280] dark:text-[#A1A1AA]">
                      Terjeda — mendengarkanmu...
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <div className="pb-4 pt-2 flex items-start justify-center gap-7">
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              disabled={isConnecting}
              onClick={handleToggleMute}
              aria-label={isMuted ? 'Nyalakan mikrofon' : 'Bisukan mikrofon'}
              className={[
                'w-16 h-16 rounded-full flex items-center justify-center border-2 active:translate-y-[2px]',
                isMuted
                  ? 'bg-[#1F2937] dark:bg-[#F4F4F5] text-white dark:text-[#18181B] border-[#111827] dark:border-white'
                  : 'bg-white dark:bg-[#27272A] text-[#1F2937] dark:text-[#F4F4F5] border-[#E5E7EB] dark:border-[#3F3F46] shadow-[0_4px_0_0_#D1D5DB] dark:shadow-[0_4px_0_0_#18181B]',
              ].join(' ')}
            >
              {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>
            <span className="text-xs font-display font-bold text-[#4B5563] dark:text-[#D4D4D8]">
              {isMuted ? 'Unmute' : 'Mute'}
            </span>
          </div>

          <div className="flex flex-col items-center gap-2 -mt-1">
            <button
              type="button"
              onClick={handleEndCall}
              aria-label="Akhiri panggilan"
              className="w-[70px] h-[70px] rounded-full bg-[#EF4444] text-white border-2 border-[#B91C1C] shadow-[0_5px_0_0_#B91C1C] flex items-center justify-center active:translate-y-[2px]"
            >
              <PhoneOff className="w-7 h-7" strokeWidth={2.25} />
            </button>
            <span className="text-xs font-display font-bold text-[#EF4444]">
              Akhiri
            </span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              disabled={isConnecting}
              onClick={() => {
                triggerHaptic('light');
                setShowSubtitle((v) => !v);
              }}
              aria-label="Tampilkan atau sembunyikan subtitle AI"
              className={[
                'w-16 h-16 rounded-full flex items-center justify-center border-2 active:translate-y-[2px]',
                showSubtitle
                  ? 'bg-[#3B82F6] text-white border-[#1D4ED8] shadow-[0_4px_0_0_#1D4ED8]'
                  : 'bg-white dark:bg-[#27272A] text-[#1F2937] dark:text-[#F4F4F5] border-[#E5E7EB] dark:border-[#3F3F46] shadow-[0_4px_0_0_#D1D5DB] dark:shadow-[0_4px_0_0_#18181B]',
              ].join(' ')}
            >
              <Captions className="w-6 h-6" />
            </button>
            <span className="text-xs font-display font-bold text-[#4B5563] dark:text-[#D4D4D8]">
              Subtitle
            </span>
          </div>
        </div>
      </div>
    );
  }

  const renderFeedbackCard = (titleText) => {
    const limitReached = fbCountToday >= fbLimitToday;

    return (
      <TactileCard className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display font-bold text-sm text-[#1F2937] dark:text-[#F4F4F5]">
            {titleText}
          </h3>
          <span className="text-[11px] font-bold text-[#6B7280] dark:text-[#A1A1AA] shrink-0">
            {fbCountToday}/{fbLimitToday} hari ini
          </span>
        </div>

        {fbSubmitted || limitReached ? (
          <div className="rounded-[16px] bg-[#DCFCE7] dark:bg-[#14532D]/40 border-2 border-[#22C55E] p-4 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />
            <p className="text-xs font-bold text-[#166534] dark:text-[#BBF7D0]">
              {fbSubmitted
                ? 'Terima kasih! Masukanmu sudah kami terima.'
                : 'Kamu sudah mengirim 3 masukan hari ini. Terima kasih banyak ya!'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmitFeedback} className="space-y-3.5">
            <div className="flex items-center justify-between gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setFbRating(star)}
                  className={[
                    'flex-1 py-2.5 rounded-[14px] border-2 flex items-center justify-center',
                    fbRating >= star
                      ? 'bg-[#FEF3C7] dark:bg-[#3F361C] border-[#FACC15] text-[#D97706]'
                      : 'bg-white dark:bg-[#18181B] border-[#E5E7EB] dark:border-[#3F3F46] text-[#9CA3AF]',
                  ].join(' ')}
                >
                  <Star
                    className={`w-5 h-5 ${fbRating >= star ? 'fill-current' : ''}`}
                  />
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FEEDBACK_TAGS.map((tag) => {
                const active = fbTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleFbTag(tag)}
                    className={[
                      'px-3 py-1.5 rounded-full text-xs font-bold border-2',
                      active
                        ? 'bg-[#3B82F6] text-white border-[#1D4ED8]'
                        : 'bg-white dark:bg-[#18181B] text-[#4B5563] dark:text-[#D4D4D8] border-[#E5E7EB] dark:border-[#3F3F46]',
                    ].join(' ')}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-[#6B7280] dark:text-[#A1A1AA] px-0.5">
                <span>Cerita disini dong</span>
                <span className="font-mono">{fbMessage.length}/500</span>
              </div>
              <textarea
                rows={3}
                maxLength={500}
                value={fbMessage}
                onChange={(e) => setFbMessage(e.target.value)}
                placeholder="Tulis pengalaman, saran suara, atau hal yang ingin diperbaiki..."
                className="w-full rounded-[16px] bg-white dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] px-3.5 py-2.5 text-sm text-[#1F2937] dark:text-[#F4F4F5] focus:outline-none focus:border-[#3B82F6] resize-none"
              />
            </div>

            <TactileButton
              type="submit"
              variant="primary"
              size="md"
              fullWidth
              disabled={fbSubmitting}
            >
              <Send className="w-4 h-4" />
              <span>{fbSubmitting ? 'Mengirim...' : 'Kirim Masukan'}</span>
            </TactileButton>
          </form>
        )}
      </TactileCard>
    );
  };

  if (phase === 'quota') {
    return (
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopHeader
          title="Ruang Curhat"
          isNight={isNight}
          onToggleNight={onToggleNight}
          rightSlot={headerRightSlot}
        />

        <div className="flex-1 overflow-y-auto px-4 pt-3 pb-8 space-y-4">
          <TactileCard className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-[16px] bg-[#FEF3C7] dark:bg-[#3F361C] border-2 border-[#FACC15] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5 text-[#B45309] dark:text-[#FEF08A]" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display font-bold text-base text-[#1F2937] dark:text-[#F4F4F5]">
                  Kuota Curhat Hari Ini Sudah Penuh
                </h2>
                <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
                  Kamu sudah memakai jatah {Math.round(dailyQuotaSec / 60)} menit hari ini. Kuota akan segar kembali pukul <b>00:00 WIB</b>.
                </p>
              </div>
            </div>

            <div className="h-2.5 w-full rounded-full bg-[#E5E7EB] dark:bg-[#3F3F46] overflow-hidden">
              <div className="h-full w-full bg-[#F59E0B] rounded-full" />
            </div>

            {onGoToGames && (
              <TactileButton
                variant="secondary"
                size="md"
                fullWidth
                onClick={onGoToGames}
              >
                <Gamepad2 className="w-4 h-4" />
                <span>Main Game Bareng Pasangan</span>
              </TactileButton>
            )}
          </TactileCard>

          {renderFeedbackCard('Bantu kami bikin Ruang Curhat makin nyaman (Opsional)')}
        </div>
      </div>
    );
  }

  if (phase === 'post') {
    return (
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopHeader
          title="Ruang Curhat"
          isNight={isNight}
          onToggleNight={onToggleNight}
          rightSlot={headerRightSlot}
        />

        <div className="flex-1 overflow-y-auto px-4 pt-4 pb-8 space-y-4">
          <TactileCard className="text-center space-y-4 py-6">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#DCFCE7] dark:bg-[#14532D]/50 border-2 border-[#22C55E] flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7 text-[#16A34A]" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display font-bold text-lg text-[#1F2937] dark:text-[#F4F4F5]">
                Terima kasih sudah bercerita
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                Durasi sesi barusan: <b>{formatMMSS(lastCallElapsed)}</b> • Sisa kuota hari ini:{' '}
                <b>{formatMMSS(remainingQuotaSec)}</b>
              </p>
            </div>

            {memory?.summary && (
              <div className="rounded-[16px] bg-[#F9FAFB] dark:bg-[#18181B] border-2 border-[#E5E7EB] dark:border-[#3F3F46] p-3.5 text-left">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA] mb-1">
                  Catatan Hangat Sesi Ini
                </p>
                <p className="text-xs text-[#374151] dark:text-[#D4D4D8] leading-relaxed">
                  {memory.summary}
                </p>
              </div>
            )}

            <TactileButton
              variant="primary"
              size="md"
              fullWidth
              onClick={() => setPhase(remainingQuotaSec <= 0 ? 'quota' : 'idle')}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Kembali ke Ruang Curhat</span>
            </TactileButton>
          </TactileCard>

          {renderFeedbackCard('Bagaimana obrolan barusan? (Opsional)')}
        </div>
      </div>
    );
  }

  const quotaPct = Math.max(
    0,
    Math.min(100, Math.round((remainingQuotaSec / Math.max(1, dailyQuotaSec)) * 100))
  );

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <TopHeader
        title="Ruang Curhat"
        isNight={isNight}
        onToggleNight={onToggleNight}
        rightSlot={headerRightSlot}
      />

      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-8 space-y-4">
        {!serviceEnabled && !loadingStatus && (
          <TactileCard className="bg-[#FEF3C7] dark:bg-[#3F361C] border-[#FACC15]">
            <p className="text-xs font-semibold text-[#92400E] dark:text-[#FEF08A] leading-relaxed">
              Ruang Curhat AI belum diaktifkan di server. Pastikan API server terhubung dan <code>GEMINI_API_KEY</code> sudah dikonfigurasi.
            </p>
          </TactileCard>
        )}
        <TactileCard className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-sm text-[#1F2937] dark:text-[#F4F4F5]">
              Teman Cerita Suara AI
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#3B82F6]">
              <Clock className="w-3.5 h-3.5" />
              {loadingStatus ? '...' : `${formatMMSS(remainingQuotaSec)} tersisa`}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#E5E7EB] dark:bg-[#3F3F46] overflow-hidden">
            <div
              className="h-full bg-[#3B82F6] rounded-full"
              style={{ width: `${quotaPct}%` }}
            />
          </div>
          <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA]">
            Panggilan suara santai & privat. Maksimal 5 menit per sesi, reset tiap 00:00 WIB.
          </p>
        </TactileCard>

        {memory?.summary && (
          <TactileCard className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-display font-bold text-[#1F2937] dark:text-[#F4F4F5]">
                Ingatan Sesi Terakhir
              </span>
              {!confirmResetMem ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetMem(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#EF4444]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetMemory}
                    className="text-[11px] font-bold text-white bg-[#EF4444] px-2.5 py-1 rounded-full"
                  >
                    Yakin Hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetMem(false)}
                    className="text-[11px] font-bold text-[#6B7280]"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>
            <p className="text-xs text-[#4B5563] dark:text-[#D4D4D8] leading-relaxed">
              {memory.summary}
            </p>
          </TactileCard>
        )}

        <div className="space-y-2">
          <p className="text-xs font-display font-bold text-[#4B5563] dark:text-[#A1A1AA] px-1">
            Mau cerita soal apa hari ini?
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {TOPICS.map(({ id, label, sub, icon: Icon }) => {
              const active = selectedTopic === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    topicTouchedRef.current = true;
                    setSelectedTopic(id);
                  }}
                  className={[
                    'rounded-[18px] p-3 border-2 flex items-start gap-2.5 text-left min-w-0',
                    active
                      ? 'bg-[#DBEAFE] dark:bg-[#1E3A8A]/50 border-[#3B82F6] text-[#1D4ED8] dark:text-[#BFDBFE] shadow-[0_4px_0_0_#1D4ED8]'
                      : 'bg-white dark:bg-[#27272A] border-[#E5E7EB] dark:border-[#3F3F46] text-[#1F2937] dark:text-[#F4F4F5] shadow-[0_4px_0_0_#D1D5DB] dark:shadow-[0_4px_0_0_#18181B]',
                  ].join(' ')}
                >
                  <Icon className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.25} />
                  <div className="min-w-0">
                    <div className="font-display font-bold text-xs truncate">{label}</div>
                    <div className="text-[10px] opacity-75 truncate mt-0.5">{sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2">
          <TactileButton
            variant="primary"
            size="lg"
            fullWidth
            disabled={!serviceEnabled}
            onClick={handleStartCall}
          >
            <Phone className="w-5 h-5" strokeWidth={2.25} />
            <span>Mulai Panggilan Suara</span>
          </TactileButton>
        </div>
      </div>
    </div>
  );
}
