/* eslint-disable no-undef -- AudioWorkletProcessor, sampleRate, and registerProcessor
   are globals provided by the AudioWorkletGlobalScope, not imports. */
import { Rnnoise } from '@shiguredo/rnnoise-wasm';

// AudioWorklet processor wrapping @shiguredo/rnnoise-wasm. RNNoise is a
// neural-network denoiser that removes background noise even WHILE you speak
// (unlike a noise gate, which only suppresses noise during silence). It runs at
// 48 kHz and processes fixed 480-sample (10 ms) frames, so we buffer the 128-sample
// blocks the worklet gives us, denoise a full frame at once, then emit the cleaned
// samples through a ring buffer with ~10 ms latency. The WASM model is base64-
// embedded in the @shiguredo package, so it loads with no separate asset fetch.
const FRAME = 480;        // RNNoise frame size @ 48 kHz
const RING = 8192;        // power-of-two output ring size
const MASK = RING - 1;

// The 4.8 MB model is loaded once per audio thread and reused across every
// RNNoise node on that context (each node gets its own DenoiseState from it).
let rnnoisePromise = null;
function getRnnoise() {
  if (!rnnoisePromise) {
    rnnoisePromise = Rnnoise.load().catch((e) => {
      console.error('RNNoise load failed', e);
      rnnoisePromise = null;
      throw e;
    });
  }
  return rnnoisePromise;
}

class RnnoiseProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'mix', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'k-rate' }];
  }
  constructor() {
    super();
    this.ready = false;
    this.state = null;
    this.inFrame = new Float32Array(FRAME);
    this.inCount = 0;
    this.outRing = new Float32Array(RING);
    this.outW = 0; this.outR = 0;
    this.dryRing = new Float32Array(FRAME);
    this.dryIdx = 0;
    // RNNoise only operates at 48 kHz. The live context is forced to 48 kHz; for any
    // other rate we pass audio through untouched so the chain never breaks.
    this.ok = sampleRate === 48000;
    if (this.ok) {
      getRnnoise().then((r) => { this.state = r.createDenoiseState(); this.ready = true; }).catch(() => {});
    }
  }
  process(inputs, outputs, parameters) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || input.length === 0 || !input[0] || input[0].length === 0) {
      for (let ch = 0; ch < output.length; ch++) output[ch].fill(0);
      return true;
    }
    if (!this.ok) {
      for (let ch = 0; ch < output.length; ch++) {
        const inCh = input[ch % input.length];
        const outCh = output[ch];
        for (let i = 0; i < outCh.length; i++) outCh[i] = inCh[i];
      }
      return true;
    }
    const n = output[0].length;
    const mix = parameters.mix[0];
    const inCh = input[0];
    for (let i = 0; i < n; i++) {
      const x = inCh[i];
      // dry delayed by FRAME so it lines up with the (FRAME-delayed) wet path
      const dry = this.dryRing[this.dryIdx];
      this.dryRing[this.dryIdx] = x;
      this.dryIdx = (this.dryIdx + 1) % FRAME;

      this.inFrame[this.inCount++] = x;
      if (this.inCount === FRAME) {
        if (this.ready) this.state.processFrame(this.inFrame); // denoises in place
        for (let j = 0; j < FRAME; j++) {
          this.outRing[this.outW & MASK] = this.inFrame[j];
          this.outW++;
        }
        this.inCount = 0;
      }

      let wet;
      if (this.outW > this.outR) { wet = this.outRing[this.outR & MASK]; this.outR++; }
      else { wet = dry; } // first FRAME samples: model not ready / still filling
      const y = dry * (1 - mix) + wet * mix;
      for (let ch = 0; ch < output.length; ch++) output[ch][i] = y;
    }
    return true;
  }
}
registerProcessor('rnnoise-processor', RnnoiseProcessor);