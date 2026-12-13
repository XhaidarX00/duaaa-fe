import { buildCurhatWsUrl, requestCurhatTicket } from './curhatApi';

/**
 * Klien WebSocket Voice Call 2 Arah untuk Ruang Curhat AI:
 * - Input: AudioWorklet 16kHz PCM Int16 (auto-downsample iOS WebView)
 * - Output: PCM 24kHz Int16 -> Float32 dengan jitter buffer 50ms & barge-in
 * - Subtitle: AI-only streaming word chunks (tanpa transkrip input user)
 */
export class CurhatVoiceClient {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.ws = null;
    this.inputCtx = null;
    this.outputCtx = null;
    this.stream = null;
    this.workletNode = null;
    this.nextPlayTime = 0;
    this.activeSources = [];
    this.isMuted = false;
    this.durationTimer = null;
    this.startedAt = 0;
    this.sessionId = '';
    this.closed = false;
  }

  async start(topic = 'bebas') {
    this.closed = false;
    this.callbacks.onStateChange?.({ status: 'connecting', errorMessage: '' });

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        sampleRate: 16000,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.inputCtx = new AudioCtx({ sampleRate: 16000 });
    this.outputCtx = new AudioCtx({ sampleRate: 24000 });
    await Promise.all([
      this.inputCtx.resume().catch(() => {}),
      this.outputCtx.resume().catch(() => {}),
    ]);

    const ticketRes = await requestCurhatTicket(topic);
    if (this.closed) return;

    const wsUrl = buildCurhatWsUrl(ticketRes.ticket, topic);
    this.ws = new WebSocket(wsUrl);
    this.ws.binaryType = 'arraybuffer';

    this.ws.onopen = async () => {
      try {
        await this.startMicWorklet();
      } catch {
        this.callbacks.onError?.('Mikrofon gagal diproses di perangkat ini.');
        this.stop();
      }
    };

    this.ws.onmessage = (ev) => {
      if (typeof ev.data === 'string') {
        this.handleControlMessage(ev.data);
        return;
      }
      if (ev.data instanceof ArrayBuffer && ev.data.byteLength > 0) {
        this.enqueuePCM24k(ev.data);
      }
    };

    this.ws.onerror = () => {
      if (!this.closed) {
        this.callbacks.onError?.('Koneksi suara terganggu. Coba sambungkan lagi.');
      }
    };

    this.ws.onclose = () => {
      const elapsedSec = this.startedAt
        ? Math.max(1, Math.round((Date.now() - this.startedAt) / 1000))
        : 0;
      const sessionId = this.sessionId;
      this.cleanup();
      this.callbacks.onEnded?.({ elapsedSec, sessionId });
    };
  }

  async startMicWorklet() {
    if (!this.inputCtx || !this.stream) return;
    await this.inputCtx.audioWorklet.addModule('/pcm-capture-processor.js');
    const source = this.inputCtx.createMediaStreamSource(this.stream);
    const node = new AudioWorkletNode(this.inputCtx, 'pcm-capture-processor');
    this.workletNode = node;

    node.port.onmessage = (event) => {
      const { type, pcm, rms } = event.data || {};
      if (type !== 'audio') return;
      this.callbacks.onLocalSpeaking?.(!this.isMuted && rms > 0.02);
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(pcm);
      }
    };

    source.connect(node);
  }

  handleControlMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    switch (msg.type) {
      case 'ready':
        this.startedAt = Date.now();
        this.sessionId = msg.sessionId || '';
        this.startDurationClock();
        this.callbacks.onStateChange?.({
          status: 'connected',
          maxDurationSec: msg.maxDurationSec || 300,
          remainingQuotaSec:
            typeof msg.remainingQuotaSec === 'number' ? msg.remainingQuotaSec : undefined,
          warning30s: false,
        });
        break;
      case 'quota_sync':
        if (typeof msg.remainingQuotaSec === 'number') {
          this.callbacks.onQuotaSync?.(msg.remainingQuotaSec);
        }
        break;
      case 'ai_subtitle':
        if (msg.text) {
          this.callbacks.onAiSubtitleChunk?.(msg.text);
        }
        break;
      case 'turn_complete':
        this.callbacks.onTurnComplete?.();
        break;
      case 'interrupted':
        this.clearPlaybackQueue();
        this.callbacks.onInterrupted?.();
        break;
      case 'warning_30s':
        this.callbacks.onStateChange?.({ warning30s: true });
        break;
      case 'crisis_alert':
        this.callbacks.onCrisisAlert?.(msg.category || 'self_harm');
        break;
      case 'go_away':
        this.callbacks.onToast?.(msg.message || 'Sesi suara akan segera berakhir.');
        break;
      case 'error':
        this.callbacks.onError?.(msg.message || 'Terjadi kendala pada panggilan.');
        break;
      default:
        break;
    }
  }

  enqueuePCM24k(arrayBuffer) {
    if (!this.outputCtx) return;
    const pcm16 = new Int16Array(arrayBuffer);
    if (pcm16.length === 0) return;

    const float32 = new Float32Array(pcm16.length);
    for (let i = 0; i < pcm16.length; i += 1) {
      float32[i] = pcm16[i] / 32768;
    }

    const audioBuf = this.outputCtx.createBuffer(1, float32.length, 24000);
    audioBuf.copyToChannel(float32, 0);

    const src = this.outputCtx.createBufferSource();
    src.buffer = audioBuf;
    src.connect(this.outputCtx.destination);

    const now = this.outputCtx.currentTime;
    const startAt = this.nextPlayTime > now ? this.nextPlayTime : now + 0.05;
    src.start(startAt);
    this.nextPlayTime = startAt + audioBuf.duration;

    this.activeSources.push(src);
    this.callbacks.onAiSpeaking?.(true);

    src.onended = () => {
      this.activeSources = this.activeSources.filter((s) => s !== src);
      if (this.activeSources.length === 0) {
        this.callbacks.onAiSpeaking?.(false);
      }
    };
  }

  clearPlaybackQueue() {
    this.activeSources.forEach((s) => {
      try {
        s.stop();
      } catch {
        // Abaikan jika sudah berhenti
      }
    });
    this.activeSources = [];
    this.nextPlayTime = 0;
    this.callbacks.onAiSpeaking?.(false);
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    this.workletNode?.port.postMessage({ muted: this.isMuted });
    if (this.isMuted) {
      this.callbacks.onLocalSpeaking?.(false);
    }
  }

  startDurationClock() {
    if (this.durationTimer) clearInterval(this.durationTimer);
    this.durationTimer = setInterval(() => {
      if (!this.startedAt) return;
      const sec = Math.floor((Date.now() - this.startedAt) / 1000);
      this.callbacks.onDuration?.(sec);
    }, 1000);
  }

  stop() {
    this.closed = true;
    if (this.ws && this.ws.readyState <= WebSocket.OPEN) {
      this.ws.close(1000, 'user_ended');
    } else {
      const elapsedSec = this.startedAt
        ? Math.max(1, Math.round((Date.now() - this.startedAt) / 1000))
        : 0;
      const sessionId = this.sessionId;
      this.cleanup();
      this.callbacks.onEnded?.({ elapsedSec, sessionId });
    }
  }

  cleanup() {
    if (this.durationTimer) {
      clearInterval(this.durationTimer);
      this.durationTimer = null;
    }
    this.clearPlaybackQueue();
    this.workletNode?.disconnect();
    this.workletNode = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.inputCtx?.close().catch(() => {});
    this.outputCtx?.close().catch(() => {});
    this.inputCtx = null;
    this.outputCtx = null;
    this.ws = null;
    this.startedAt = 0;
    this.sessionId = '';
  }
}
