// AudioWorklet processors registered via Blob URL.
// PitchShifter (granular crossfade), BitCrusher, NoiseGate.
export const WORKLET_CODE = `
class PitchShifterProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: 'pitch', defaultValue: 1.0, minValue: 0.25, maxValue: 4.0, automationRate: 'k-rate' }];
  }
  constructor() {
    super();
    this.N = 2048;
    this.buf = new Float32Array(this.N);
    this.wr = 0;
    this.d1 = 0;
    this.d2 = this.N / 2;
  }
  process(inputs, outputs, parameters) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || input.length === 0) return true;
    const pitch = parameters.pitch[0];
    const inc = 1 - pitch;
    const N = this.N;
    const buf = this.buf;
    const inCh = input[0];
    const outCh = output[0];
    for (let i = 0; i < outCh.length; i++) {
      buf[this.wr] = inCh[i];
      this.d1 += inc; if (this.d1 >= N) this.d1 -= N; if (this.d1 < 0) this.d1 += N;
      this.d2 += inc; if (this.d2 >= N) this.d2 -= N; if (this.d2 < 0) this.d2 += N;
      const r1 = this.wr - this.d1; const i1 = Math.floor(r1); const f1 = r1 - i1;
      const a1 = buf[(i1 + N) % N]; const b1 = buf[(i1 + 1 + N) % N];
      const s1 = a1 + (b1 - a1) * f1;
      const r2 = this.wr - this.d2; const i2 = Math.floor(r2); const f2 = r2 - i2;
      const a2 = buf[(i2 + N) % N]; const b2 = buf[(i2 + 1 + N) % N];
      const s2 = a2 + (b2 - a2) * f2;
      const w1 = Math.sin(Math.PI * this.d1 / N);
      const w2 = Math.sin(Math.PI * this.d2 / N);
      const s = s1 * w1 + s2 * w2;
      outCh[i] = s;
      for (let ch = 1; ch < output.length; ch++) output[ch][i] = s;
      this.wr = (this.wr + 1) % N;
    }
    return true;
  }
}

class BitCrusherProcessor extends AudioWorkletProcessor {
  // Bit-depth quantization Q(x) = round(x * N/2) / (N/2), plus zero-order-hold
  // sample-rate reduction D(x)[i] = x[floor(i/k)*k] applied before quantizing.
  // Krush-style extras: dither (noise injected before quantizing, softens/adds grit)
  // and jitter (randomizes the sample-and-hold interval instead of a fixed period).
  static get parameterDescriptors() {
    return [
      { name: 'bits', defaultValue: 16, minValue: 1, maxValue: 16, automationRate: 'k-rate' },
      { name: 'reduction', defaultValue: 1, minValue: 1, maxValue: 50, automationRate: 'k-rate' },
      { name: 'dither', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'jitter', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    ];
  }
  constructor() { super(); this.holdValue = 0; this.counter = 0; this.nextFlip = 1; }
  process(inputs, outputs, parameters) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || input.length === 0) return true;
    const bits = parameters.bits[0];
    const step = Math.pow(2, Math.max(1, bits) - 1);
    const k = Math.max(1, Math.round(parameters.reduction[0]));
    const ditherAmt = parameters.dither[0];
    const jitterAmt = parameters.jitter[0];
    for (let ch = 0; ch < output.length; ch++) {
      const inCh = input[ch % input.length];
      const outCh = output[ch];
      for (let i = 0; i < outCh.length; i++) {
        if (this.counter >= this.nextFlip) {
          let sample = inCh[i];
          if (ditherAmt > 0) sample += (Math.random() * 2 - 1) * ditherAmt * (1 / step);
          this.holdValue = Math.round(sample * step) / step;
          this.counter = 0;
          const jitterRange = jitterAmt * k;
          this.nextFlip = Math.max(1, Math.round(k + (Math.random() * 2 - 1) * jitterRange));
        }
        outCh[i] = this.holdValue;
        this.counter++;
      }
    }
    return true;
  }
}

class MultiFilterProcessor extends AudioWorkletProcessor {
  // Chamberlin state-variable filter gives low/high/band outputs simultaneously
  // (type 0/1/2). Type 3 (comb) is a separate feedback delay line, per Krush's
  // Low-Pass/High-Pass/Band-Pass/Comb filter type selector.
  static get parameterDescriptors() {
    return [
      { name: 'freq', defaultValue: 1000, minValue: 20, maxValue: 20000, automationRate: 'k-rate' },
      { name: 'q', defaultValue: 1, minValue: 0.5, maxValue: 20, automationRate: 'k-rate' },
    ];
  }
  constructor() {
    super();
    this.yl = 0; this.yh = 0; this.yb = 0;
    this.combBuf = new Float32Array(8192);
    this.combPos = 0;
    this.type = 0;
    this.port.onmessage = (e) => { if (e.data && typeof e.data.type === 'number') this.type = e.data.type; };
  }
  process(inputs, outputs, parameters) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || input.length === 0 || !input[0] || input[0].length === 0) return true;
    if (this.type === 3) {
      const freq = Math.min(Math.max(20, parameters.freq[0]), sampleRate * 0.4);
      const q = Math.max(0.5, Math.min(20, parameters.q[0]));
      const delaySamples = Math.max(2, Math.min(this.combBuf.length - 1, Math.round(sampleRate / freq)));
      const feedback = Math.min(0.95, (q / 20) * 0.95);
      for (let ch = 0; ch < output.length; ch++) {
        const inCh = input[ch % input.length];
        const outCh = output[ch];
        for (let i = 0; i < outCh.length; i++) {
          const readPos = (this.combPos - delaySamples + this.combBuf.length) % this.combBuf.length;
          const delayed = this.combBuf[readPos];
          const y = inCh[i] + delayed * feedback;
          this.combBuf[this.combPos] = y;
          outCh[i] = y;
          this.combPos = (this.combPos + 1) % this.combBuf.length;
        }
      }
      return true;
    }
    // This recursive filter goes numerically unstable well before Nyquist (fb -> 2),
    // and even a single NaN/Infinity sample silences the *entire* Web Audio graph —
    // that was the "no sound at all" bug. Hard-cap the cutoff far from that boundary.
    const maxFreq = sampleRate * 0.12;
    const freq = Math.min(Math.max(20, parameters.freq[0]), maxFreq);
    const q = Math.max(0.5, Math.min(10, parameters.q[0]));
    const fb = 2 * Math.sin(Math.PI * freq / sampleRate);
    const r = 1 / q;
    for (let ch = 0; ch < output.length; ch++) {
      const inCh = input[ch % input.length];
      const outCh = output[ch];
      for (let i = 0; i < outCh.length; i++) {
        const vin = inCh[i];
        this.yl = this.yl + fb * this.yh;
        this.yh = vin - this.yl - r * this.yb;
        this.yb = this.yb + fb * this.yh;
        // Belt-and-suspenders: if state ever diverges anyway, reset instead of
        // letting NaN/Infinity leak downstream and mute the whole app.
        if (!Number.isFinite(this.yl) || !Number.isFinite(this.yh) || !Number.isFinite(this.yb)
          || Math.abs(this.yl) > 8 || Math.abs(this.yh) > 8 || Math.abs(this.yb) > 8) {
          this.yl = 0; this.yh = 0; this.yb = 0;
        }
        outCh[i] = this.type === 0 ? this.yl : this.type === 1 ? this.yh : this.yb;
      }
    }
    return true;
  }
}

class MultiLFOProcessor extends AudioWorkletProcessor {
  // Free-running LFO with 6 waveforms (sine/square/triangle/ramp up/ramp down/random
  // sample-and-hold), matching Krush's per-LFO waveform selector. Outputs -1..1 at
  // audio rate so it can be connected straight into any AudioParam.
  static get parameterDescriptors() {
    return [{ name: 'rate', defaultValue: 1, minValue: 0.01, maxValue: 20, automationRate: 'k-rate' }];
  }
  constructor() {
    super();
    this.phase = 0;
    this.wave = 0;
    this.holdValue = 0;
    this.port.onmessage = (e) => { if (e.data && typeof e.data.wave === 'number') this.wave = e.data.wave; };
  }
  process(inputs, outputs, parameters) {
    const output = outputs[0];
    const rate = parameters.rate[0];
    const inc = rate / sampleRate;
    for (let i = 0; i < output[0].length; i++) {
      this.phase += inc;
      let wrapped = false;
      if (this.phase >= 1) { this.phase -= 1; wrapped = true; }
      let v;
      switch (this.wave) {
        case 1: v = this.phase < 0.5 ? 1 : -1; break;
        case 2: v = this.phase < 0.5 ? (this.phase * 4 - 1) : (3 - this.phase * 4); break;
        case 3: v = this.phase * 2 - 1; break;
        case 4: v = 1 - this.phase * 2; break;
        case 5:
          if (wrapped) this.holdValue = Math.random() * 2 - 1;
          v = this.holdValue;
          break;
        default: v = Math.sin(2 * Math.PI * this.phase);
      }
      for (let ch = 0; ch < output.length; ch++) output[ch][i] = v;
    }
    return true;
  }
}

class EnvelopeFollowerProcessor extends AudioWorkletProcessor {
  // Tracks the amplitude envelope of the input so it can drive another node's
  // AudioParam (e.g. a noise gain) — fast attack, slow release.
  constructor() { super(); this.env = 0; }
  process(inputs, outputs) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || input.length === 0) return true;
    const inCh = input[0];
    const outCh = output[0];
    for (let i = 0; i < outCh.length; i++) {
      const v = Math.abs(inCh[i]);
      this.env = v > this.env ? this.env + (v - this.env) * 0.3 : this.env + (v - this.env) * 0.01;
      outCh[i] = this.env;
    }
    return true;
  }
}

class RingModulatorProcessor extends AudioWorkletProcessor {
  // Ring modulator: multiplies the voice by a carrier oscillator, producing the
  // inharmonic sidebands behind the classic "Dalek"/robot/alien voice. Mix blends
  // between the dry voice and the ring-modulated signal.
  static get parameterDescriptors() {
    return [
      { name: 'carrierFreq', defaultValue: 120, minValue: 20, maxValue: 2000, automationRate: 'k-rate' },
      { name: 'depth', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    ];
  }
  constructor() {
    super();
    this.phase = 0;
    this.wave = 0;
    this.port.onmessage = (e) => { if (e.data && typeof e.data.wave === 'number') this.wave = e.data.wave; };
  }
  process(inputs, outputs, parameters) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || input.length === 0) return true;
    const freq = parameters.carrierFreq[0];
    const depth = parameters.depth[0];
    const inc = freq / sampleRate;
    const n = output[0].length;
    for (let i = 0; i < n; i++) {
      this.phase += inc;
      if (this.phase >= 1) this.phase -= 1;
      let carrier;
      switch (this.wave) {
        case 1: carrier = this.phase < 0.5 ? 1 : -1; break;
        case 2: carrier = this.phase < 0.5 ? (this.phase * 4 - 1) : (3 - this.phase * 4); break;
        default: carrier = Math.sin(2 * Math.PI * this.phase);
      }
      const dry = input[0][i];
      const y = dry + (dry * carrier - dry) * depth;
      for (let ch = 0; ch < output.length; ch++) output[ch][i] = y;
    }
    return true;
  }
}

class TremoloProcessor extends AudioWorkletProcessor {
  // Tremolo: rhythmic amplitude wobble. An internal LFO drives a gain that swings
  // between (1-depth) and 1, for an old-radio/gangster vibrato-in-volume feel.
  static get parameterDescriptors() {
    return [
      { name: 'rate', defaultValue: 5, minValue: 0.1, maxValue: 20, automationRate: 'k-rate' },
      { name: 'depth', defaultValue: 0.7, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    ];
  }
  constructor() {
    super();
    this.phase = 0;
    this.wave = 0;
    this.port.onmessage = (e) => { if (e.data && typeof e.data.wave === 'number') this.wave = e.data.wave; };
  }
  process(inputs, outputs, parameters) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || input.length === 0) return true;
    const rate = parameters.rate[0];
    const depth = parameters.depth[0];
    const inc = rate / sampleRate;
    const n = output[0].length;
    for (let i = 0; i < n; i++) {
      this.phase += inc;
      if (this.phase >= 1) this.phase -= 1;
      let lfo;
      switch (this.wave) {
        case 1: lfo = this.phase < 0.5 ? 1 : -1; break;
        case 2: lfo = this.phase < 0.5 ? (this.phase * 4 - 1) : (3 - this.phase * 4); break;
        default: lfo = Math.sin(2 * Math.PI * this.phase);
      }
      const gain = 1 - depth * 0.5 * (1 - lfo);
      for (let ch = 0; ch < output.length; ch++) output[ch][i] = input[ch % input.length][i] * gain;
    }
    return true;
  }
}

class NoiseGateProcessor extends AudioWorkletProcessor {
  // Downward expander/gate for "Voice Isolation": envelope-follows the raw input, and
  // when it drops below "threshold" the output gain glides toward "floor" (instead of
  // hard-muting), at a speed set by attack/release. Always wired first in a channel's
  // chain (see AudioEngine.rebuildChain) so it only strips steady background noise /
  // speaker-feedback bleed from the dry voice — never the reverb/delay/bitcrush tails
  // those effects add downstream.
  static get parameterDescriptors() {
    return [
      { name: 'threshold', defaultValue: 0.05, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'floor', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'attackMs', defaultValue: 3, minValue: 0.5, maxValue: 200, automationRate: 'k-rate' },
      { name: 'releaseMs', defaultValue: 120, minValue: 5, maxValue: 1000, automationRate: 'k-rate' },
      { name: 'holdMs', defaultValue: 40, minValue: 0, maxValue: 150, automationRate: 'k-rate' },
    ];
  }
  constructor() {
    super();
    this.env = 0; this.gain = 1; this.aboveMs = 0;
    // Band-limit the detection signal (sidechain only — never the audio itself) to the
    // typical speech range (~150Hz-3400Hz) so gate decisions track voice energy rather
    // than low rumble or high hiss. This is purely acoustic/frequency-based, so it works
    // the same for any language or accent — it never looks at words, just where a human
    // voice's energy usually sits.
    this.hpAlpha = Math.exp(-2 * Math.PI * 150 / sampleRate);
    this.lpAlpha = Math.exp(-2 * Math.PI * 3400 / sampleRate);
    this.hpY = 0; this.hpXPrev = 0; this.lpY = 0;
  }
  process(inputs, outputs, parameters) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || input.length === 0 || !input[0]) return true;
    const th = parameters.threshold[0];
    const floor = parameters.floor[0];
    const holdMs = parameters.holdMs[0];
    const attackCoef = 1 - Math.exp(-1 / (Math.max(0.5, parameters.attackMs[0]) * 0.001 * sampleRate));
    const releaseCoef = 1 - Math.exp(-1 / (Math.max(5, parameters.releaseMs[0]) * 0.001 * sampleRate));
    const msPerSample = 1000 / sampleRate;
    const n = output[0].length;
    for (let i = 0; i < n; i++) {
      const x = input[0][i];
      this.hpY = this.hpAlpha * (this.hpY + x - this.hpXPrev);
      this.hpXPrev = x;
      this.lpY = this.lpY + (1 - this.lpAlpha) * (this.hpY - this.lpY);
      const v = Math.abs(this.lpY);
      this.env = v > this.env ? this.env + (v - this.env) * 0.5 : this.env + (v - this.env) * 0.05;
      // Percussive transients (typing/clapping/snapping) spike the envelope for only
      // a handful of ms; sustained speech stays above threshold much longer. Require
      // the envelope to hold above threshold for holdMs before letting the gate open,
      // so brief taps/snaps never fully open it while continuous speech still does.
      if (this.env >= th) this.aboveMs += msPerSample; else this.aboveMs = 0;
      const target = this.aboveMs >= holdMs ? 1 : floor;
      const coef = target > this.gain ? attackCoef : releaseCoef;
      this.gain += (target - this.gain) * coef;
      for (let ch = 0; ch < output.length; ch++) output[ch][i] = input[ch % input.length][i] * this.gain;
    }
    return true;
  }
}

registerProcessor('pitch-shifter', PitchShifterProcessor);
registerProcessor('bit-crusher', BitCrusherProcessor);
registerProcessor('noise-gate', NoiseGateProcessor);
registerProcessor('multi-filter', MultiFilterProcessor);
registerProcessor('multi-lfo', MultiLFOProcessor);
registerProcessor('envelope-follower', EnvelopeFollowerProcessor);
registerProcessor('ring-modulator', RingModulatorProcessor);
registerProcessor('tremolo', TremoloProcessor);

class AGCProcessor extends AudioWorkletProcessor {
  // Automatic gain control: envelope-follows the signal and gently rides gain toward
  // a target level. Quiet input is boosted up to maxGain; loud input is left alone (a
  // brickwall limiter downstream catches peaks). Slow gain smoothing avoids pumping.
  // When disabled, gain eases back to 1 (transparent passthrough).
  static get parameterDescriptors() {
    return [
      { name: 'target', defaultValue: 0.16, minValue: 0.01, maxValue: 1, automationRate: 'k-rate' },
      { name: 'maxGain', defaultValue: 6, minValue: 1, maxValue: 20, automationRate: 'k-rate' },
      { name: 'enabled', defaultValue: 1, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    ];
  }
  constructor() { super(); this.env = 0.0001; this.gain = 1; }
  process(inputs, outputs, parameters) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || input.length === 0) return true;
    const target = parameters.target[0];
    const maxGain = parameters.maxGain[0];
    const enabled = parameters.enabled[0] > 0.5;
    const n = output[0].length;
    for (let i = 0; i < n; i++) {
      const v = Math.abs(input[0][i]);
      this.env = v > this.env ? this.env + (v - this.env) * 0.4 : this.env + (v - this.env) * 0.0006;
      if (enabled) {
        // Don't ride gain up during silence/noise: below the noise floor the only
        // signal is mic hiss, so boosting toward the target would amplify it into
        // constant static. Ease gain back to unity there; only normalize real speech.
        if (this.env < 0.01) {
          this.gain += (1 - this.gain) * 0.001;
        } else {
          const tgt = Math.min(maxGain, target / Math.max(this.env, 0.001));
          this.gain += (tgt - this.gain) * 0.0008;
        }
      } else {
        this.gain += (1 - this.gain) * 0.001;
      }
      for (let ch = 0; ch < output.length; ch++) output[ch][i] = input[ch % input.length][i] * this.gain;
    }
    return true;
  }
}
registerProcessor('agc-processor', AGCProcessor);
`;