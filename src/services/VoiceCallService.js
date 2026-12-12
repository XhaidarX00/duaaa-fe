/**
 * VoiceCallService — WebRTC P2P 2-Arah (Audio Only)
 * Signaling berjalan lewat RoomSyncService (WebSocket Go di produksi / BroadcastChannel saat uji 2 tab lokal).
 * Mendukung STUN publik Google + opsional TURN via env (VITE_TURN_URL, VITE_TURN_USERNAME, VITE_TURN_CREDENTIAL).
 */

function buildIceServers() {
  const servers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];

  const turnUrl = (import.meta.env?.VITE_TURN_URL || '').trim();
  if (turnUrl) {
    const urls = turnUrl
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean);
    if (urls.length > 0) {
      const turnEntry = { urls: urls.length === 1 ? urls[0] : urls };
      const username = (import.meta.env?.VITE_TURN_USERNAME || '').trim();
      const credential = (import.meta.env?.VITE_TURN_CREDENTIAL || '').trim();
      if (username) turnEntry.username = username;
      if (credential) turnEntry.credential = credential;
      servers.push(turnEntry);
    }
  }

  return servers;
}

const INITIAL_STATE = {
  status: 'idle', // 'idle' | 'incoming' | 'connecting' | 'connected' | 'ended' | 'error'
  isMuted: false,
  remoteMuted: false,
  localSpeaking: false,
  remoteSpeaking: false,
  durationSec: 0,
  needsAudioUnlock: false,
  errorMessage: '',
};

export class VoiceCallService {
  constructor({ sendSignal, onToast } = {}) {
    this.sendSignal = sendSignal || (() => {});
    this.onToast = onToast || (() => {});
    this.role = 'host';

    this.pc = null;
    this.localStream = null;
    this.remoteStream = null;
    this.audioEl = null;
    this.pendingIce = [];
    this.isInitiator = false;

    this.audioCtx = null;
    this.localAnalyser = null;
    this.remoteAnalyser = null;
    this.vadTimer = null;
    this.durationTimer = null;

    this.state = { ...INITIAL_STATE };
    this.listeners = new Set();
  }

  setRole(role) {
    this.role = role || 'host';
  }

  attachAudioElement(el) {
    this.audioEl = el;
    if (this.audioEl && this.remoteStream) {
      this._bindRemoteAudio(this.remoteStream);
    }
  }

  getState() {
    return this.state;
  }

  onStateChange(cb) {
    this.listeners.add(cb);
    cb(this.state);
    return () => this.listeners.delete(cb);
  }

  _setState(patch) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((cb) => cb(this.state));
  }

  async _ensureLocalAudio() {
    if (this.localStream) {
      return this.localStream;
    }
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      throw new Error('Browser ini belum mendukung akses mikrofon WebRTC.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });

    // Status awal: Unmuted
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !this.state.isMuted;
    });

    this.localStream = stream;
    this._setupLocalVAD(stream);
    return stream;
  }

  _createPeerConnection() {
    this._closePeerOnly();

    const pc = new RTCPeerConnection({
      iceServers: buildIceServers(),
    });
    this.pc = pc;
    this.pendingIce = [];

    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        pc.addTrack(track, this.localStream);
      });
    }

    pc.onicecandidate = (evt) => {
      if (evt.candidate) {
        this.sendSignal({
          kind: 'ice',
          candidate: evt.candidate.toJSON ? evt.candidate.toJSON() : evt.candidate,
        });
      }
    };

    pc.ontrack = (evt) => {
      const stream = evt.streams?.[0] || new MediaStream([evt.track]);
      this.remoteStream = stream;
      this._bindRemoteAudio(stream);
      this._setupRemoteVAD(stream);
    };

    pc.onconnectionstatechange = () => {
      if (!this.pc || this.pc !== pc) return;
      const st = pc.connectionState;
      if (st === 'connected') {
        this._startDurationTimer();
        this._setState({ status: 'connected', errorMessage: '' });
        this.sendSignal({ kind: 'mute_state', muted: this.state.isMuted });
      } else if (st === 'failed') {
        this._teardownCall('error', 'Koneksi suara terputus. Coba sambung lagi.');
      } else if (st === 'disconnected') {
        // Beri waktu singkat untuk pulih sebelum dianggap gagal
        setTimeout(() => {
          if (this.pc === pc && pc.connectionState === 'disconnected') {
            this._teardownCall('error', 'Sinyal suara terputus. Tekan Sambung Lagi.');
          }
        }, 5000);
      }
    };

    return pc;
  }

  _bindRemoteAudio(stream) {
    if (!this.audioEl) return;
    this.audioEl.srcObject = stream;
    const playPromise = this.audioEl.play?.();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (this.state.needsAudioUnlock) {
            this._setState({ needsAudioUnlock: false });
          }
        })
        .catch(() => {
          // iOS Safari / Telegram WebView butuh 1 tap untuk unlock audio playback
          this._setState({ needsAudioUnlock: true });
        });
    }
  }

  unlockRemoteAudio() {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    if (this.audioEl) {
      this.audioEl
        .play()
        .then(() => this._setState({ needsAudioUnlock: false }))
        .catch(() => {});
    }
  }

  // ==========================================================
  // VOICE ACTIVITY DETECTION (Web Audio API AnalyserNode)
  // ==========================================================
  _ensureAudioContext() {
    if (this.audioCtx) {
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      this.audioCtx = new Ctx();
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  _createAnalyser(stream) {
    const ctx = this._ensureAudioContext();
    if (!ctx) return null;
    try {
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.7;
      source.connect(analyser);
      return analyser;
    } catch {
      return null;
    }
  }

  _setupLocalVAD(stream) {
    this.localAnalyser = this._createAnalyser(stream);
    this._ensureVadLoop();
  }

  _setupRemoteVAD(stream) {
    this.remoteAnalyser = this._createAnalyser(stream);
    this._ensureVadLoop();
  }

  _measureLevel(analyser) {
    if (!analyser) return 0;
    const buf = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteTimeDomainData(buf);
    let sumSq = 0;
    for (let i = 0; i < buf.length; i += 1) {
      const v = (buf[i] - 128) / 128;
      sumSq += v * v;
    }
    return Math.sqrt(sumSq / buf.length);
  }

  _ensureVadLoop() {
    if (this.vadTimer) return;
    this.vadTimer = setInterval(() => {
      const threshold = 0.032;
      const nextLocal = !this.state.isMuted && this._measureLevel(this.localAnalyser) > threshold;
      const nextRemote =
        !this.state.remoteMuted &&
        this.state.status === 'connected' &&
        this._measureLevel(this.remoteAnalyser) > threshold;

      if (nextLocal !== this.state.localSpeaking || nextRemote !== this.state.remoteSpeaking) {
        this._setState({ localSpeaking: nextLocal, remoteSpeaking: nextRemote });
      }
    }, 120);
  }

  _startDurationTimer() {
    if (this.durationTimer) return;
    this.durationTimer = setInterval(() => {
      this._setState({ durationSec: this.state.durationSec + 1 });
    }, 1000);
  }

  // ==========================================================
  // PUBLIC CALL CONTROLS
  // ==========================================================

  async startCall() {
    if (this.state.status === 'connected' || this.state.status === 'connecting') {
      return;
    }

    this.isInitiator = true;
    this._setState({
      status: 'connecting',
      isMuted: false,
      remoteMuted: false,
      durationSec: 0,
      errorMessage: '',
      needsAudioUnlock: false,
    });

    try {
      await this._ensureLocalAudio();
      this.sendSignal({ kind: 'call_request' });
    } catch (err) {
      const msg =
        err?.name === 'NotAllowedError'
          ? 'Izin mikrofon ditolak. Aktifkan izin mic di browser lalu coba lagi.'
          : err?.message || 'Mikrofon tidak tersedia di perangkat ini.';
      this._teardownCall('error', msg);
    }
  }

  async acceptCall() {
    if (this.state.status === 'connected') return;

    this.isInitiator = false;
    this._setState({
      status: 'connecting',
      isMuted: false,
      errorMessage: '',
      needsAudioUnlock: false,
    });

    try {
      await this._ensureLocalAudio();
      this._createPeerConnection();
      this.sendSignal({ kind: 'call_ready' });
    } catch (err) {
      const msg =
        err?.name === 'NotAllowedError'
          ? 'Izin mikrofon ditolak. Aktifkan izin mic untuk ikut bicara.'
          : err?.message || 'Gagal membuka mikrofon.';
      this._teardownCall('error', msg);
    }
  }

  dismissIncoming() {
    if (this.state.status === 'incoming') {
      this.sendSignal({ kind: 'call_end' });
      this._setState({ status: 'ended', errorMessage: '' });
    }
  }

  toggleMute() {
    const nextMuted = !this.state.isMuted;
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((track) => {
        track.enabled = !nextMuted;
      });
    }
    this._setState({
      isMuted: nextMuted,
      localSpeaking: nextMuted ? false : this.state.localSpeaking,
    });
    this.sendSignal({ kind: 'mute_state', muted: nextMuted });
    return nextMuted;
  }

  endCall({ notifyPeer = true } = {}) {
    if (notifyPeer && this.state.status !== 'idle' && this.state.status !== 'ended') {
      this.sendSignal({ kind: 'call_end' });
    }
    this._teardownCall('ended', '');
  }

  handlePeerOffline(message = 'Pasangan keluar dari aplikasi.') {
    const st = this.state.status;
    if (st === 'connected' || st === 'connecting' || st === 'incoming') {
      this.onToast(message);
      this._teardownCall('ended', '');
      return true;
    }
    return false;
  }

  resetForNewRoom() {
    this._teardownCall('idle', '');
  }

  destroy() {
    this._teardownCall('idle', '');
    this.listeners.clear();
  }

  // ==========================================================
  // SIGNALING HANDLER (CALLED FROM RoomSyncService)
  // ==========================================================

  async handleSignal(payload) {
    if (!payload || !payload.kind) return;

    switch (payload.kind) {
      case 'call_request': {
        // Glare handling: jika kedua pemain menekan Sambung Lagi bersamaan, Host jadi offerer
        if (this.state.status === 'connecting' && this.isInitiator) {
          if (this.role === 'host') {
            await this._sendOffer();
          } else {
            this.isInitiator = false;
            this._createPeerConnection();
            this.sendSignal({ kind: 'call_ready' });
          }
          return;
        }

        if (this.state.status === 'connected') {
          this.sendSignal({ kind: 'call_ready' });
          return;
        }

        // Mode manual: selalu tampilkan 1-tap tombol "Aktifkan Suara" agar mikrofon tidak menyala tanpa izin
        this._setState({ status: 'incoming', errorMessage: '' });
        break;
      }

      case 'call_ready': {
        if (!this.isInitiator) return;
        await this._sendOffer();
        break;
      }

      case 'offer': {
        try {
          if (!this.localStream) {
            await this._ensureLocalAudio();
          }
          if (!this.pc) {
            this._createPeerConnection();
          }
          await this.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          await this._flushPendingIce();
          const answer = await this.pc.createAnswer();
          await this.pc.setLocalDescription(answer);
          this.sendSignal({ kind: 'answer', sdp: answer });
        } catch {
          this._teardownCall('error', 'Gagal menyambungkan panggilan suara.');
        }
        break;
      }

      case 'answer': {
        if (!this.pc) return;
        try {
          await this.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          await this._flushPendingIce();
        } catch {
          this._teardownCall('error', 'Gagal menyelesaikan sambungan suara.');
        }
        break;
      }

      case 'ice': {
        if (!payload.candidate) return;
        if (this.pc && this.pc.remoteDescription) {
          try {
            await this.pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
          } catch {
            // Abaikan kandidat usang
          }
        } else {
          this.pendingIce.push(payload.candidate);
        }
        break;
      }

      case 'mute_state': {
        this._setState({
          remoteMuted: Boolean(payload.muted),
          remoteSpeaking: payload.muted ? false : this.state.remoteSpeaking,
        });
        break;
      }

      case 'call_end': {
        if (this.state.status !== 'idle' && this.state.status !== 'ended') {
          this.onToast('Panggilan suara diakhiri.');
        }
        this._teardownCall('ended', '');
        break;
      }

      default:
        break;
    }
  }

  async _sendOffer() {
    try {
      await this._ensureLocalAudio();
      const pc = this._createPeerConnection();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      this.sendSignal({ kind: 'offer', sdp: offer });
    } catch {
      this._teardownCall('error', 'Gagal memulai panggilan suara.');
    }
  }

  async _flushPendingIce() {
    if (!this.pc || !this.pendingIce.length) return;
    const queue = [...this.pendingIce];
    this.pendingIce = [];
    for (const candidate of queue) {
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Abaikan kandidat tidak valid
      }
    }
  }

  _closePeerOnly() {
    if (this.pc) {
      this.pc.onicecandidate = null;
      this.pc.ontrack = null;
      this.pc.onconnectionstatechange = null;
      try {
        this.pc.close();
      } catch {
        // Abaikan
      }
      this.pc = null;
    }
  }

  _teardownCall(nextStatus, errorMessage) {
    this._closePeerOnly();

    if (this.vadTimer) {
      clearInterval(this.vadTimer);
      this.vadTimer = null;
    }
    if (this.durationTimer) {
      clearInterval(this.durationTimer);
      this.durationTimer = null;
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    if (this.remoteStream) {
      this.remoteStream.getTracks().forEach((t) => t.stop());
      this.remoteStream = null;
    }
    if (this.audioEl) {
      this.audioEl.srcObject = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }

    this.localAnalyser = null;
    this.remoteAnalyser = null;
    this.pendingIce = [];
    this.isInitiator = false;

    this._setState({
      ...INITIAL_STATE,
      status: nextStatus,
      errorMessage: errorMessage || '',
    });
  }
}
