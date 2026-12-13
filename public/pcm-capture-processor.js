/**
 * AudioWorkletProcessor: menangkap mikrofon & melakukan downsampling linear ke 16kHz Int16 PCM
 * agar kompatibel di iOS WebView (yang sering memaksa 44.1kHz / 48kHz).
 */
class PCMCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetRate = 16000;
    this.buffer = [];
    this.chunkSamples = 1600; // ~100ms pada 16kHz
    this.muted = false;
    this.port.onmessage = (e) => {
      if (e.data && typeof e.data.muted === 'boolean') {
        this.muted = e.data.muted;
      }
    };
  }

  downsample(input, inRate, outRate) {
    if (inRate <= outRate) {
      return input;
    }
    const ratio = inRate / outRate;
    const outLen = Math.floor(input.length / ratio);
    const out = new Float32Array(outLen);
    for (let i = 0; i < outLen; i += 1) {
      const pos = i * ratio;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 = input[idx] || 0;
      const s1 = input[Math.min(idx + 1, input.length - 1)] || s0;
      out[i] = s0 + (s1 - s0) * frac;
    }
    return out;
  }

  process(inputs) {
    const channel = inputs[0]?.[0];
    if (!channel || channel.length === 0) return true;

    const samples = this.downsample(channel, sampleRate, this.targetRate);
    let sumSq = 0;

    for (let i = 0; i < samples.length; i += 1) {
      const v = this.muted ? 0 : Math.max(-1, Math.min(1, samples[i]));
      sumSq += v * v;
      this.buffer.push(v < 0 ? Math.round(v * 0x8000) : Math.round(v * 0x7fff));
    }

    if (this.buffer.length >= this.chunkSamples) {
      const chunk = new Int16Array(this.buffer.splice(0, this.chunkSamples));
      const rms = Math.sqrt(sumSq / samples.length);
      this.port.postMessage(
        { type: 'audio', pcm: chunk.buffer, rms },
        [chunk.buffer]
      );
    }
    return true;
  }
}

registerProcessor('pcm-capture-processor', PCMCaptureProcessor);
