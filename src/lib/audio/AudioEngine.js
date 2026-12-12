import { WORKLET_CODE } from './workletProcessors';
import rnnoiseWorkletUrl from '@/lib/audio/rnnoiseWorklet.js?url';
import { resolveMusicBedUrl } from './musicBeds';

export function defaultChannel(name, idx) {
  return {
    id: `ch-${Date.now()}-${idx}`,
    name: name || `Voice ${idx}`,
    enabled: true,
    color: ['#e879f9', '#a78bfa', '#34d399', '#f472b6', '#fbbf24', '#60a5fa'][idx % 6],
    pan: 0,
    volume: 1.0,
    effects: [],
  };
}

function dbToGain(db, floor = -100) {
  return db <= floor ? 0 : Math.pow(10, db / 20);
}

function musicThreshold(sensitivity) {
  const s = Math.max(0, Math.min(100, Number.isFinite(sensitivity) ? sensitivity : 50));
  return 0.004 + Math.pow(1 - s / 100, 2) * 0.12;
}

function musicLevelGain(levelDb) {
  return dbToGain(Number.isFinite(levelDb) ? levelDb : -12, -47.5);
}

// Offline voice-activity detection: turns the recorded voice into on/off segments
// (with a little pre-roll and tail) so the music bed can be scheduled exactly.
function computeGateSegments(inputBuffer, sensitivity) {
  const data = inputBuffer.getChannelData(0);
  const sr = inputBuffer.sampleRate;
  const win = Math.max(256, Math.round(sr * 0.02));
  const thr = musicThreshold(sensitivity);
  const openThr = thr * 1.25;
  const closeThr = thr * 0.7;
  const releaseSec = 0.22;
  const segments = [];
  let open = false;
  let start = 0;
  let belowFor = 0;
  for (let i = 0; i < data.length; i += win) {
    const end = Math.min(data.length, i + win);
    let sum = 0;
    for (let j = i; j < end; j++) sum += data[j] * data[j];
    const rms = Math.sqrt(sum / Math.max(1, end - i));
    const t = i / sr;
    if (!open) {
      if (rms > openThr) {
        open = true;
        start = Math.max(0, t - 0.05);
        belowFor = 0;
      }
    } else if (rms < closeThr) {
      belowFor += (end - i) / sr;
      if (belowFor >= releaseSec) {
        const endT = Math.min(inputBuffer.duration, t + 0.1);
        if (endT > start) segments.push({ start, end: endT });
        open = false;
        belowFor = 0;
      }
    } else {
      belowFor = 0;
    }
  }
  if (open) {
    const endT = inputBuffer.duration;
    if (endT > start) segments.push({ start, end: endT });
  }
  return segments;
}

const FILTER_TYPES = ['lowpass', 'highpass', 'bandpass', 'comb'];
const WAVE_TYPES = ['sine', 'square', 'triangle', 'ramp_up', 'ramp_down', 'random'];

// Formant Shift: three vocal-tract formant regions, re-emphasised at scaled
// frequencies so the voice gains (or loses) body without changing pitch.
const FORMANT_FREQS = [500, 1500, 2500];
const FORMANT_GAINS = [8, 7, 5];

function formantValues(p) {
  const shift = Number.isFinite(p.shift) ? p.shift : 0;
  const ratio = Math.pow(2, shift / 12);
  const amt = Math.min(1, Math.abs(shift) / 6);
  const mix = Math.max(0, Math.min(100, Number.isFinite(p.mix) ? p.mix : 70)) / 100;
  const q = Number.isFinite(p.resonance) ? p.resonance : 2.5;
  return {
    freqs: FORMANT_FREQS.map((f) => Math.min(12000, Math.max(80, f * ratio))),
    gains: FORMANT_GAINS.map((g) => g * mix * amt),
    low: -shift * 0.45 * mix,
    high: shift * 0.45 * mix,
    q,
    dry: 1 - mix,
    wet: mix,
  };
}

function makeDriveCurve(amount, character = 0) {
  const n = 1024;
  const curve = new Float32Array(n);
  const k = (amount / 100) * 8;
  const asym = (character / 100) * 0.6; // adds even-harmonic bias for a more forward, aggressive tone
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * (1 + k) + asym * Math.abs(x) * x);
  }
  return curve;
}

function crushBits(crush) {
  const t = Math.pow(crush / 100, 1.5); // curved so low settings stay gentle
  return Math.max(1, 16 - Math.round(t * 15));
}

function downsampleFactor(dwsp) {
  const t = Math.pow(dwsp / 100, 2); // curved so low settings stay gentle
  return 1 + Math.round(t * 39);
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.micSource = null;
    this.stream = null;
    this.channels = new Map();
    this.loadedModules = new Set();
    this.master = null;
    this.inputGain = null;
    this.agc = null;
    this.limiter = null;
    this.masterAnalyser = null;
    this.compressor = null;
    this.destinationStream = null;
    this.musicBuffers = new Map();
  }

  async init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 48000 });
    } catch (e) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const blob = new Blob([WORKLET_CODE], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    await this.ctx.audioWorklet.addModule(url);
    // RNNoise neural denoiser worklet (loaded separately so its ~4.8 MB model is
    // code-split and only fetched when an RNNoise effect is used). Optional: if it
    // fails to load, RNNoise effects gracefully fall back to passthrough.
    try { await this.ctx.audioWorklet.addModule(rnnoiseWorkletUrl); } catch (e) { /* optional */ }

    this.inputGain = this.ctx.createGain();
    this.inputGain.gain.value = 1;
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.compressor = this.ctx.createDynamicsCompressor();
    this.agc = new AudioWorkletNode(this.ctx, 'agc-processor');
    this.agc.parameters.get('enabled').value = 1;
    // Brickwall limiter — catches peaks before the stream leaves the app so Discord /
    // WhatsApp / Zoom never receive clipped audio. Always on; transparent until a peak
    // exceeds the ceiling.
    this.limiter = this.ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -1.5;
    this.limiter.knee.value = 0;
    this.limiter.ratio.value = 20;
    this.limiter.attack.value = 0.002;
    this.limiter.release.value = 0.12;
    this.masterAnalyser = this.ctx.createAnalyser();
    this.masterAnalyser.fftSize = 1024;
    this.destinationStream = this.ctx.createMediaStreamDestination();

    this.master.connect(this.compressor);
    this.compressor.connect(this.agc);
    this.agc.connect(this.limiter);
    this.limiter.connect(this.masterAnalyser);
    this.masterAnalyser.connect(this.destinationStream);
  }

  async ensurePluginModule(url) {
    if (!this.ctx) await this.init();
    if (this.loadedModules.has(url)) return;
    await this.ctx.audioWorklet.addModule(url);
    this.loadedModules.add(url);
  }

  // Creates a throwaway AudioWorkletNode on the main context to read the plugin's
  // AudioParam descriptors, so the UI can render parameter sliders before the mic
  // is even started. The node is discarded immediately.
  describePlugin(processorName) {
    const node = new AudioWorkletNode(this.ctx, processorName);
    const out = [];
    for (const [name, param] of node.parameters) {
      out.push({ name, min: param.minValue, max: param.maxValue, default: param.value });
    }
    try { node.disconnect(); } catch (e) { /* ignore */ }
    return out;
  }

  async startMic(deviceId) {
    if (!this.ctx) await this.init();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    if (this.micSource) return;
    // echoCancellation stays ON: it strips the processed audio that leaks from the
    // speakers back into the mic (the feedback howl), while preserving the direct
    // voice. noiseSuppression / autoGainControl stay OFF — those would alter the
    // raw voice character the user is trying to shape with effects.
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true, noiseSuppression: false, autoGainControl: false,
        // "ideal" (not "exact") so a remembered device that's since been unplugged
        // falls back to the system default instead of throwing OverconstrainedError.
        ...(deviceId ? { deviceId: { ideal: deviceId } } : {}),
      },
    });
    this.micSource = this.ctx.createMediaStreamSource(this.stream);
    this.micSource.connect(this.inputGain);
    this.channels.forEach((h) => this.inputGain.connect(h.input));
  }

  _makeNoise(ctx = this.ctx) {
    const size = ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.start();
    return src;
  }

  addChannel(cfg) {
    if (!this.ctx) return null;
    const input = this.ctx.createGain();
    const pan = this.ctx.createStereoPanner();
    const volume = this.ctx.createGain();
    const analyser = this.ctx.createAnalyser();
    analyser.fftSize = 1024;

    if (this.inputGain) this.inputGain.connect(input);
    pan.connect(volume);
    volume.connect(analyser);
    analyser.connect(this.master);

    const handle = { cfg, input, pan, volume, analyser, fxNodes: new Map() };
    this.channels.set(cfg.id, handle);
    this.rebuildChain(cfg);
    this.applyChannel(cfg);
    return handle;
  }

  removeChannel(id) {
    const h = this.channels.get(id);
    if (!h) return;
    this._teardownChain(h);
    [h.input, h.pan, h.volume, h.analyser].forEach((n) => { try { n.disconnect(); } catch (e) { /* ignore */ } });
    this.channels.delete(id);
  }

  _teardownChain(h) {
    h.fxNodes.forEach((nodes) => {
      if (nodes && nodes.dispose) {
        try { nodes.dispose(); } catch (e) { /* ignore */ }
      }
      Object.values(nodes).forEach((n) => {
        if (Array.isArray(n)) return;
        if (n && n.disconnect) { try { n.disconnect(); } catch (e) { /* ignore */ } }
        if (n && n.stop) { try { n.stop(); } catch (e) { /* ignore */ } }
      });
    });
    h.fxNodes.clear();
    try { h.input.disconnect(); } catch (e) { /* ignore */ }
  }

  rebuildChain(cfg) {
    const h = this.channels.get(cfg.id);
    if (!h || !this.ctx) return;
    this._teardownChain(h);

    // Voice Isolation always runs first regardless of where it sits in the list —
    // it only cleans the raw mic signal, so it never gates the reverb/delay/bitcrush
    // tails those effects generate further down the chain.
    const ordered = [...cfg.effects].sort((a, b) => {
      const aFront = (a.type === 'noisegate' || a.type === 'rnnoise') ? 0 : 1;
      const bFront = (b.type === 'noisegate' || b.type === 'rnnoise') ? 0 : 1;
      return aFront - bFront;
    });

    const bedOutputs = [];
    let prevOutput = h.input;
    ordered.forEach((fx) => {
      if (!fx.enabled) return;
      const nodes = this._createEffectNodes(fx);
      h.fxNodes.set(fx.id, nodes);
      prevOutput.connect(nodes.input);
      (nodes.extraIn || []).forEach((n) => prevOutput.connect(n));
      prevOutput = nodes.output;
      if (nodes.bedOutput) bedOutputs.push(nodes.bedOutput);
    });
    prevOutput.connect(h.pan);
    bedOutputs.forEach((bed) => bed.connect(h.pan));
  }

  _createEffectNodes(fx, ctxParam, musicPlans) {
    const ctx = ctxParam || this.ctx;
    const p = fx.params;
    switch (fx.type) {
      case 'pitch': {
        const node = new AudioWorkletNode(ctx, 'pitch-shifter');
        node.parameters.get('pitch').value = Math.pow(2, (p.semitones + p.cents / 100) / 12);
        return { input: node, output: node, node };
      }
      case 'delay': {
        // Discrete taps, one per echo, so "Number of echoes" is an exact bounded count
        // (a feedback loop would echo forever and ignore that setting). Each echo gets
        // its own pitch-shifter with the pitch change compounded by its position (i),
        // matching Audacity's Delay effect where pitch drifts further with each repeat.
        const dry = ctx.createGain();
        const merge = ctx.createGain();
        const wetBus = ctx.createGain();
        dry.gain.value = 1;
        const perEcho = dbToGain(p.levelDb);
        const count = Math.max(1, Math.round(p.echoes));
        const taps = [];
        for (let i = 1; i <= count; i++) {
          const pitchNode = new AudioWorkletNode(ctx, 'pitch-shifter');
          pitchNode.parameters.get('pitch').value = Math.pow(2, (p.pitchSemitones * i) / 12);
          const d = ctx.createDelay(5.5);
          d.delayTime.value = p.timeSec * i;
          const g = ctx.createGain();
          g.gain.value = Math.pow(perEcho, i);
          pitchNode.connect(d); d.connect(g); g.connect(wetBus);
          taps.push({ d, g, pitchNode });
        }
        wetBus.connect(merge);
        dry.connect(merge);
        return { input: dry, output: merge, extraIn: taps.map((t) => t.pitchNode), dry, wetBus, taps };
      }
      case 'echo': {
        const delay = ctx.createDelay(5.5);
        const fbGain = ctx.createGain();
        const dry = ctx.createGain();
        const merge = ctx.createGain();
        delay.delayTime.value = Math.max(0, p.timeSec);
        fbGain.gain.value = Math.min(0.95, Math.max(0, p.decay));
        dry.gain.value = 1;
        delay.connect(fbGain); fbGain.connect(delay);
        delay.connect(merge);
        dry.connect(merge);
        return { input: dry, output: merge, extraIn: [delay], dry, delay, fbGain };
      }
      case 'reverb': {
        const dry = ctx.createGain();
        const wet = ctx.createGain();
        const merge = ctx.createGain();
        const lowShelf = ctx.createBiquadFilter(); lowShelf.type = 'lowshelf'; lowShelf.frequency.value = 300;
        const highShelf = ctx.createBiquadFilter(); highShelf.type = 'highshelf'; highShelf.frequency.value = 3000;
        lowShelf.gain.value = (p.toneLow - 100) / 4;
        highShelf.gain.value = (p.toneHigh - 100) / 4;
        dry.gain.value = p.wetOnly ? 0 : dbToGain(p.dryGainDb);
        wet.gain.value = dbToGain(p.wetGainDb);

        // 5 non-harmonically-related tap ratios + a damping lowpass in each feedback loop
        // (instead of just a feedback gain) — this avoids the metallic/comb-filter ringing
        // a plain 3-tap feedback delay produces and decays high frequencies naturally.
        const taps = [0.71, 0.97, 1.31, 1.53, 1.87].map((mult, i) => {
          const d = ctx.createDelay(2);
          d.delayTime.value = (0.015 + (p.roomSize / 100) * 0.09) * mult + p.preDelay / 1000;
          const fb = ctx.createGain();
          fb.gain.value = Math.min(0.92, p.reverberance / 100);
          const dampFilter = ctx.createBiquadFilter();
          dampFilter.type = 'lowpass';
          dampFilter.frequency.value = 20000 - (p.damping / 100) * 15000;
          const panNode = ctx.createStereoPanner();
          panNode.pan.value = (i % 2 === 0 ? 1 : -1) * ((i + 1) / 5) * (p.stereoWidth / 100);
          lowShelf.connect(d); d.connect(fb); fb.connect(dampFilter); dampFilter.connect(d);
          d.connect(panNode); panNode.connect(highShelf);
          return { d, fb, dampFilter, panNode, mult };
        });

        highShelf.connect(wet); wet.connect(merge);
        dry.connect(merge);
        return { input: dry, output: merge, extraIn: [lowShelf], dry, wet, lowShelf, highShelf, taps };
      }
      case 'bitcrush': {
        // Krush-style chain: Drive/Character -> Crush/Dither + Downsample/Jitter ->
        // Filter (type + pre/post position, true bypass crossfade) -> Compressor ->
        // dry/wet mix. Two free LFOs can each modulate any of Drive/Crush/Downsample/
        // Filter Freq/Filter Res, chosen per-destination like Krush's LFO A/B routing.
        const dry = ctx.createGain();
        const inputGain = ctx.createGain(); // modulation target for "Drive" depth
        const drive = ctx.createWaveShaper();
        drive.oversample = '4x'; // avoids aliasing/grinding artifacts from the saturation curve at high Drive
        const bits = new AudioWorkletNode(ctx, 'bit-crusher');
        const filter = new AudioWorkletNode(ctx, 'multi-filter');
        const filterIn = ctx.createGain();
        const filterWet = ctx.createGain();
        const filterBypass = ctx.createGain();
        const filterOut = ctx.createGain();
        const comp = ctx.createDynamicsCompressor();
        const compIn = ctx.createGain();
        const compWet = ctx.createGain();
        const compBypass = ctx.createGain();
        const compOut = ctx.createGain();
        const wet = ctx.createGain();
        const merge = ctx.createGain();
        const lfoA = new AudioWorkletNode(ctx, 'multi-lfo');
        const lfoB = new AudioWorkletNode(ctx, 'multi-lfo');
        const modDrive = ctx.createGain();
        const modCrush = ctx.createGain();
        const modDownsample = ctx.createGain();
        const modFilterFreq = ctx.createGain();
        const modFilterRes = ctx.createGain();

        inputGain.gain.value = 1;
        drive.curve = makeDriveCurve(p.drive, p.character);
        bits.parameters.get('bits').value = crushBits(p.crush);
        bits.parameters.get('reduction').value = downsampleFactor(p.downsample);
        bits.parameters.get('dither').value = p.dither / 100;
        bits.parameters.get('jitter').value = p.jitter / 100;
        filter.parameters.get('freq').value = p.filterFreq;
        filter.parameters.get('q').value = p.filterRes;
        filter.port.postMessage({ type: FILTER_TYPES.indexOf(p.filterType) });
        filterWet.gain.value = p.filterOn ? 1 : 0;
        filterBypass.gain.value = p.filterOn ? 0 : 1;
        comp.threshold.value = -6 - (p.compAmount / 100) * 34;
        comp.ratio.value = 2 + (p.compAmount / 100) * 18;
        comp.attack.value = p.compPhat ? 0.02 : 0.003;
        comp.release.value = p.compPhat ? 0.35 : 0.15;
        comp.knee.value = p.compPhat ? 12 : 4;
        compWet.gain.value = p.compOn ? 1 : 0;
        compBypass.gain.value = p.compOn ? 0 : 1;
        dry.gain.value = p.dryOn ? dbToGain(p.dryDb, -47.5) : 0;
        wet.gain.value = p.wetOn ? dbToGain(p.wetDb, -47.5) : 0;

        lfoA.parameters.get('rate').value = p.lfoARate;
        lfoA.port.postMessage({ wave: WAVE_TYPES.indexOf(p.lfoAWave) });
        lfoB.parameters.get('rate').value = p.lfoBRate;
        lfoB.port.postMessage({ wave: WAVE_TYPES.indexOf(p.lfoBWave) });

        const wireMod = (destParam, depth, lfoChoice, scale, gainNode) => {
          gainNode.gain.value = (depth / 100) * scale;
          const src = lfoChoice === 'B' ? lfoB : lfoA;
          src.connect(gainNode);
          gainNode.connect(destParam);
        };
        wireMod(inputGain.gain, p.modDriveDepth, p.modDriveLFO, 1, modDrive);
        wireMod(bits.parameters.get('bits'), p.modCrushDepth, p.modCrushLFO, 6, modCrush);
        wireMod(bits.parameters.get('reduction'), p.modDownsampleDepth, p.modDownsampleLFO, 20, modDownsample);
        wireMod(filter.parameters.get('freq'), p.modFilterFreqDepth, p.modFilterFreqLFO, 4000, modFilterFreq);
        wireMod(filter.parameters.get('q'), p.modFilterResDepth, p.modFilterResLFO, 10, modFilterRes);

        // Filter section (true bypass crossfade so it never forces a cutoff when off)
        filterIn.connect(filter); filter.connect(filterWet); filterWet.connect(filterOut);
        filterIn.connect(filterBypass); filterBypass.connect(filterOut);

        // Drive -> Crush/Downsample section
        inputGain.connect(drive); drive.connect(bits);

        let entryNode;
        let postDistortion;
        if (p.filterPos === 'pre') {
          entryNode = filterIn;
          filterOut.connect(inputGain);
          postDistortion = bits;
        } else {
          entryNode = inputGain;
          bits.connect(filterIn);
          postDistortion = filterOut;
        }

        // Compressor section (true bypass crossfade), then dry/wet mix
        postDistortion.connect(compIn);
        compIn.connect(comp); comp.connect(compWet); compWet.connect(compOut);
        compIn.connect(compBypass); compBypass.connect(compOut);
        compOut.connect(wet);
        wet.connect(merge);
        dry.connect(merge);

        return {
          input: dry, output: merge, extraIn: [entryNode],
          dry, wet, inputGain, drive, bits, filter, filterWet, filterBypass,
          comp, compWet, compBypass, lfoA, lfoB, modDrive, modCrush, modDownsample, modFilterFreq, modFilterRes,
        };
      }
      case 'eq': {
        // Simple 3-band parametric EQ: low shelf, mid peaking, high shelf in series.
        const low = ctx.createBiquadFilter(); low.type = 'lowshelf';
        const mid = ctx.createBiquadFilter(); mid.type = 'peaking';
        const high = ctx.createBiquadFilter(); high.type = 'highshelf';
        low.frequency.value = p.lowFreq; low.gain.value = p.lowGainDb;
        mid.frequency.value = p.midFreq; mid.Q.value = p.midQ; mid.gain.value = p.midGainDb;
        high.frequency.value = p.highFreq; high.gain.value = p.highGainDb;
        low.connect(mid); mid.connect(high);
        return { input: low, output: high, low, mid, high };
      }
      case 'static': {
        // Constant mode: noise plays at a fixed level. Activated mode: an envelope
        // follower tracks the dry voice signal and drives the noise gain directly,
        // so static only sounds while the user is actually speaking.
        const dry = ctx.createGain();
        const noise = this._makeNoise(ctx);
        const noiseGain = ctx.createGain();
        const merge = ctx.createGain();
        dry.gain.value = 1;
        noise.connect(noiseGain); noiseGain.connect(merge);
        dry.connect(merge);

        const extraIn = [];
        let envNode = null;
        let envAmt = null;
        if (p.mode === 'activated') {
          envNode = new AudioWorkletNode(ctx, 'envelope-follower');
          envAmt = ctx.createGain();
          envAmt.gain.value = (p.level / 100) * 1.2;
          noiseGain.gain.value = 0;
          envNode.connect(envAmt); envAmt.connect(noiseGain.gain);
          extraIn.push(envNode);
        } else {
          noiseGain.gain.value = (p.level / 100) * 0.3;
        }
        return { input: dry, output: merge, extraIn, dry, noise, noiseGain, envNode, envAmt, mode: p.mode };
      }
      case 'formant': {
        const input = ctx.createGain();
        const dry = ctx.createGain();
        const wet = ctx.createGain();
        const merge = ctx.createGain();
        const lowShelf = ctx.createBiquadFilter();
        lowShelf.type = 'lowshelf';
        lowShelf.frequency.value = 300;
        const highShelf = ctx.createBiquadFilter();
        highShelf.type = 'highshelf';
        highShelf.frequency.value = 3000;
        const peaks = FORMANT_FREQS.map((f) => {
          const b = ctx.createBiquadFilter();
          b.type = 'peaking';
          b.frequency.value = f;
          b.Q.value = 2.5;
          b.gain.value = 0;
          return b;
        });
        const v = formantValues(p);
        lowShelf.gain.value = v.low;
        highShelf.gain.value = v.high;
        peaks.forEach((b, i) => {
          b.frequency.value = v.freqs[i];
          b.Q.value = v.q;
          b.gain.value = v.gains[i];
        });
        dry.gain.value = v.dry;
        wet.gain.value = v.wet;
        let prev = input;
        [lowShelf, highShelf, ...peaks].forEach((n) => { prev.connect(n); prev = n; });
        prev.connect(wet);
        wet.connect(merge);
        input.connect(dry);
        dry.connect(merge);
        return { input, output: merge, dry, wet, lowShelf, highShelf, peaks };
      }
      case 'noisegate': {
        const node = new AudioWorkletNode(ctx, 'noise-gate');
        node.parameters.get('threshold').value = (p.threshold / 100) * 0.3;
        node.parameters.get('floor').value = 1 - p.reduction / 100;
        node.parameters.get('attackMs').value = p.attackMs;
        node.parameters.get('releaseMs').value = p.releaseMs;
        node.parameters.get('holdMs').value = p.holdMs;
        return { input: node, output: node, node };
      }
      case 'ringmod': {
        const node = new AudioWorkletNode(ctx, 'ring-modulator');
        node.parameters.get('carrierFreq').value = p.carrierFreq;
        node.parameters.get('depth').value = p.mix / 100;
        node.port.postMessage({ wave: WAVE_TYPES.indexOf(p.wave) });
        return { input: node, output: node, node };
      }
      case 'tremolo': {
        const node = new AudioWorkletNode(ctx, 'tremolo');
        node.parameters.get('rate').value = p.rate;
        node.parameters.get('depth').value = p.depth / 100;
        node.port.postMessage({ wave: WAVE_TYPES.indexOf(p.wave) });
        return { input: node, output: node, node };
      }
      case 'rnnoise': {
        try {
          const node = new AudioWorkletNode(ctx, 'rnnoise-processor');
          node.parameters.get('mix').value = p.mix / 100;
          return { input: node, output: node, node };
        } catch (e) {
          const g = ctx.createGain(); g.gain.value = 1;
          return { input: g, output: g };
        }
      }
      case 'plugin': {
        let node;
        try { node = new AudioWorkletNode(ctx, p.processorName); } catch (e) {
          // Module not loaded or bad processor name — pass through silently so the
          // rest of the chain still makes sound instead of killing the whole graph.
          const g = ctx.createGain(); g.gain.value = 1;
          return { input: g, output: g };
        }
        if (node.parameters) {
          for (const [name, param] of node.parameters) {
            if (p.values && name in p.values) param.value = p.values[name];
          }
        }
        return { input: node, output: node, node };
      }
      case 'musicbed': {
        // Background music mixed into the voice. The music runs through a pitch
        // shifter so Speed and Pitch are independent: speed changes playback rate,
        // the shifter compensates that pitch change and adds the requested shift.
        const dry = ctx.createGain();
        dry.gain.value = 1;
        const musicGain = ctx.createGain();
        const targetGain = musicLevelGain(p.levelDb);
        const speed = Number.isFinite(p.speed) ? Math.max(0.01, p.speed) : 1;
        const pitch = Number.isFinite(p.pitch) ? p.pitch : 0;
        const pitchNode = new AudioWorkletNode(ctx, 'pitch-shifter');
        const pitchRatio = Math.pow(2, pitch / 12) / speed;
        pitchNode.parameters.get('pitch').value = Math.max(0.25, Math.min(4, pitchRatio));
        pitchNode.connect(musicGain);

        // The voice passes through dry (the effect's input/output), while the music is
        // exposed as a separate bedOutput that the channel wires straight to its pan.
        // That keeps the bed out of the effect chain, so other effects never touch it.
        const nodes = {
          input: dry, output: dry, extraIn: [], dry, musicGain, bedOutput: musicGain, pitchNode,
          analyser: null, silent: null, buffer: null, source: null, sources: [],
          config: { ...p }, targetGain, gateOpen: false, pausedOffset: 0,
          sourceOffset: 0, startedAt: 0, lastVoiceAt: 0, timer: null,
          gateData: null, disposed: false, ctx,
        };

        if (ctxParam) {
          // Offline render: renderProcessedAudio prepared the buffer and the speech
          // segments, so the music can be scheduled sample-accurately.
          const plan = musicPlans && musicPlans[fx.id];
          if (plan && plan.buffer) {
            nodes.buffer = plan.buffer;
            musicGain.gain.value = targetGain;
            if (plan.mode === 'constant') {
              const src = ctx.createBufferSource();
              src.buffer = plan.buffer;
              src.loop = !!plan.loop;
              src.playbackRate.value = plan.speed;
              src.connect(pitchNode);
              src.start(0);
              nodes.sources.push(src);
            } else {
              let played = 0;
              const dur = plan.buffer.duration;
              (plan.segments || []).forEach((seg) => {
                const len = seg.end - seg.start;
                if (len <= 0) return;
                const src = ctx.createBufferSource();
                src.buffer = plan.buffer;
                src.loop = true;
                src.playbackRate.value = plan.speed;
                const segGain = ctx.createGain();
                if (len > 0.12) {
                  segGain.gain.setValueAtTime(0, seg.start);
                  segGain.gain.linearRampToValueAtTime(1, seg.start + 0.04);
                  segGain.gain.setValueAtTime(1, Math.max(seg.start + 0.04, seg.end - 0.06));
                  segGain.gain.linearRampToValueAtTime(0, seg.end);
                } else {
                  segGain.gain.value = 1;
                }
                src.connect(segGain);
                segGain.connect(pitchNode);
                const offset = plan.resumeMode === 'restart' ? 0 : (played % dur);
                src.start(seg.start, offset);
                src.stop(seg.end);
                nodes.sources.push(src);
                if (plan.resumeMode !== 'restart') played += len * plan.speed;
              });
            }
          }
          return nodes;
        }

        // Live: watch the voice signal to gate the bed in Voice-Activated mode.
        nodes.analyser = ctx.createAnalyser();
        nodes.analyser.fftSize = 512;
        nodes.gateData = new Float32Array(nodes.analyser.fftSize);
        nodes.silent = ctx.createGain();
        nodes.silent.gain.value = 0;
        nodes.analyser.connect(nodes.silent);
        nodes.silent.connect(dry);
        nodes.extraIn = [nodes.analyser];
        musicGain.gain.value = p.mode === 'activated' ? 0 : targetGain;

        nodes.dispose = () => this._disposeMusicBed(nodes);

        const url = resolveMusicBedUrl(p);
        if (url) {
          this._loadMusicBuffer(url).then((buf) => {
            if (nodes.disposed) return;
            nodes.buffer = buf;
            this._startMusicBed(nodes);
          }).catch(() => {});
        }
        if (p.mode === 'activated') {
          nodes.timer = setInterval(() => this._tickMusicGate(nodes), 50);
        }
        return nodes;
      }
      default:
        return { input: ctx.createGain(), output: ctx.createGain() };
    }
  }

  async _loadMusicBuffer(url, ctx) {
    if (!url) throw new Error('No music file');
    const cached = this.musicBuffers.get(url);
    if (cached) return cached;
    const decodeCtx = ctx || this.ctx;
    if (!decodeCtx) throw new Error('No audio context');
    const promise = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error('Could not load music');
        return r.arrayBuffer();
      })
      .then((ab) => decodeCtx.decodeAudioData(ab));
    this.musicBuffers.set(url, promise);
    try {
      return await promise;
    } catch (e) {
      this.musicBuffers.delete(url);
      throw e;
    }
  }

  _startMusicBed(nodes) {
    if (!nodes.buffer || nodes.disposed) return;
    if (nodes.config.mode === 'constant') {
      this._startMusicSource(nodes, 0);
      nodes.musicGain.gain.setTargetAtTime(nodes.targetGain, nodes.ctx.currentTime, 0.02);
    }
  }

  _startMusicSource(nodes, offset) {
    const { ctx, buffer } = nodes;
    if (!buffer) return;
    if (nodes.source) {
      try { nodes.source.stop(); } catch (e) { /* ignore */ }
      nodes.source = null;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = nodes.config.mode === 'activated' ? true : !!nodes.config.loop;
    src.playbackRate.value = Number.isFinite(nodes.config.speed) ? Math.max(0.01, nodes.config.speed) : 1;
    src.connect(nodes.pitchNode);
    const when = ctx.currentTime + 0.02;
    const off = Math.max(0, Math.min(buffer.duration - 0.001, offset % buffer.duration));
    src.start(when, off);
    src.onended = () => { if (nodes.source === src) nodes.source = null; };
    nodes.source = src;
    nodes.sourceOffset = off;
    nodes.startedAt = when;
  }

  _currentMusicOffset(nodes) {
    if (!nodes.buffer) return 0;
    const elapsed = Math.max(0, nodes.ctx.currentTime - nodes.startedAt);
    const speed = Number.isFinite(nodes.config.speed) ? Math.max(0.01, nodes.config.speed) : 1;
    let off = nodes.sourceOffset + elapsed * speed;
    if (nodes.source && nodes.source.loop) off %= nodes.buffer.duration;
    else off = Math.min(off, nodes.buffer.duration);
    return off;
  }

  _tickMusicGate(nodes) {
    if (nodes.disposed || !nodes.analyser || !nodes.buffer) return;
    const p = nodes.config;
    if (p.mode !== 'activated') return;
    if (nodes.gateOpen && !nodes.source) {
      this._startMusicSource(nodes, p.resumeMode === 'restart' ? 0 : (nodes.pausedOffset || 0));
    }
    nodes.analyser.getFloatTimeDomainData(nodes.gateData);
    let sum = 0;
    for (let i = 0; i < nodes.gateData.length; i++) sum += nodes.gateData[i] * nodes.gateData[i];
    const rms = Math.sqrt(sum / nodes.gateData.length);
    const thr = musicThreshold(p.sensitivity);
    const now = nodes.ctx.currentTime;
    if (!nodes.gateOpen) {
      if (rms > thr * 1.25) {
        nodes.gateOpen = true;
        nodes.lastVoiceAt = now;
        const off = p.resumeMode === 'restart' ? 0 : (nodes.pausedOffset || 0);
        this._startMusicSource(nodes, off);
        nodes.musicGain.gain.setTargetAtTime(nodes.targetGain, now, 0.03);
      }
    } else if (rms > thr * 0.7) {
      nodes.lastVoiceAt = now;
    } else if (now - (nodes.lastVoiceAt || 0) > 0.25) {
      nodes.gateOpen = false;
      nodes.pausedOffset = this._currentMusicOffset(nodes);
      if (nodes.source) {
        try { nodes.source.stop(); } catch (e) { /* ignore */ }
        nodes.source = null;
      }
      nodes.musicGain.gain.setTargetAtTime(0, now, 0.05);
    }
  }

  _disposeMusicBed(nodes) {
    nodes.disposed = true;
    if (nodes.timer) { clearInterval(nodes.timer); nodes.timer = null; }
    if (nodes.source) {
      try { nodes.source.stop(); } catch (e) { /* ignore */ }
      nodes.source = null;
    }
    (nodes.sources || []).forEach((s) => {
      try { s.stop(); } catch (e) { /* ignore */ }
    });
    nodes.sources = [];
    [nodes.analyser, nodes.silent, nodes.pitchNode, nodes.musicGain, nodes.dry].forEach((n) => {
      if (n && n.disconnect) { try { n.disconnect(); } catch (e) { /* ignore */ } }
    });
  }

  applyEffect(channelId, fx) {
    const h = this.channels.get(channelId);
    if (!h) return;
    const nodes = h.fxNodes.get(fx.id);
    if (!nodes) return;
    const p = fx.params;
    const t = this.ctx.currentTime;
    switch (fx.type) {
      case 'pitch':
        nodes.node.parameters.get('pitch').value = Math.pow(2, (p.semitones + p.cents / 100) / 12);
        break;
      case 'echo':
        nodes.delay.delayTime.setTargetAtTime(Math.max(0, p.timeSec), t, 0.01);
        nodes.fbGain.gain.setTargetAtTime(Math.min(0.95, Math.max(0, p.decay)), t, 0.01);
        break;
      case 'reverb':
        nodes.dry.gain.setTargetAtTime(p.wetOnly ? 0 : dbToGain(p.dryGainDb), t, 0.01);
        nodes.wet.gain.setTargetAtTime(dbToGain(p.wetGainDb), t, 0.01);
        nodes.lowShelf.gain.setTargetAtTime((p.toneLow - 100) / 4, t, 0.01);
        nodes.highShelf.gain.setTargetAtTime((p.toneHigh - 100) / 4, t, 0.01);
        nodes.taps.forEach(({ d, fb, dampFilter, mult }) => {
          d.delayTime.setTargetAtTime((0.015 + (p.roomSize / 100) * 0.09) * mult + p.preDelay / 1000, t, 0.01);
          fb.gain.setTargetAtTime(Math.min(0.92, p.reverberance / 100), t, 0.01);
          dampFilter.frequency.setTargetAtTime(20000 - (p.damping / 100) * 15000, t, 0.01);
        });
        break;
      case 'bitcrush':
        nodes.drive.curve = makeDriveCurve(p.drive, p.character);
        nodes.bits.parameters.get('bits').setTargetAtTime(crushBits(p.crush), t, 0.01);
        nodes.bits.parameters.get('reduction').setTargetAtTime(downsampleFactor(p.downsample), t, 0.01);
        nodes.bits.parameters.get('dither').setTargetAtTime(p.dither / 100, t, 0.01);
        nodes.bits.parameters.get('jitter').setTargetAtTime(p.jitter / 100, t, 0.01);
        nodes.filter.parameters.get('freq').setTargetAtTime(p.filterFreq, t, 0.01);
        nodes.filter.parameters.get('q').setTargetAtTime(p.filterRes, t, 0.01);
        nodes.filter.port.postMessage({ type: FILTER_TYPES.indexOf(p.filterType) });
        nodes.filterWet.gain.setTargetAtTime(p.filterOn ? 1 : 0, t, 0.01);
        nodes.filterBypass.gain.setTargetAtTime(p.filterOn ? 0 : 1, t, 0.01);
        nodes.comp.threshold.setTargetAtTime(-6 - (p.compAmount / 100) * 34, t, 0.01);
        nodes.comp.ratio.setTargetAtTime(2 + (p.compAmount / 100) * 18, t, 0.01);
        nodes.comp.knee.setTargetAtTime(p.compPhat ? 12 : 4, t, 0.01);
        nodes.compWet.gain.setTargetAtTime(p.compOn ? 1 : 0, t, 0.01);
        nodes.compBypass.gain.setTargetAtTime(p.compOn ? 0 : 1, t, 0.01);
        nodes.dry.gain.setTargetAtTime(p.dryOn ? dbToGain(p.dryDb, -47.5) : 0, t, 0.01);
        nodes.wet.gain.setTargetAtTime(p.wetOn ? dbToGain(p.wetDb, -47.5) : 0, t, 0.01);
        nodes.lfoA.parameters.get('rate').setTargetAtTime(p.lfoARate, t, 0.01);
        nodes.lfoA.port.postMessage({ wave: WAVE_TYPES.indexOf(p.lfoAWave) });
        nodes.lfoB.parameters.get('rate').setTargetAtTime(p.lfoBRate, t, 0.01);
        nodes.lfoB.port.postMessage({ wave: WAVE_TYPES.indexOf(p.lfoBWave) });
        nodes.modDrive.gain.setTargetAtTime((p.modDriveDepth / 100) * 1, t, 0.01);
        nodes.modCrush.gain.setTargetAtTime((p.modCrushDepth / 100) * 6, t, 0.01);
        nodes.modDownsample.gain.setTargetAtTime((p.modDownsampleDepth / 100) * 20, t, 0.01);
        nodes.modFilterFreq.gain.setTargetAtTime((p.modFilterFreqDepth / 100) * 4000, t, 0.01);
        nodes.modFilterRes.gain.setTargetAtTime((p.modFilterResDepth / 100) * 10, t, 0.01);
        break;
      case 'eq':
        nodes.low.frequency.setTargetAtTime(p.lowFreq, t, 0.01);
        nodes.low.gain.setTargetAtTime(p.lowGainDb, t, 0.01);
        nodes.mid.frequency.setTargetAtTime(p.midFreq, t, 0.01);
        nodes.mid.Q.setTargetAtTime(p.midQ, t, 0.01);
        nodes.mid.gain.setTargetAtTime(p.midGainDb, t, 0.01);
        nodes.high.frequency.setTargetAtTime(p.highFreq, t, 0.01);
        nodes.high.gain.setTargetAtTime(p.highGainDb, t, 0.01);
        break;
      case 'formant': {
        const v = formantValues(p);
        nodes.lowShelf.gain.setTargetAtTime(v.low, t, 0.02);
        nodes.highShelf.gain.setTargetAtTime(v.high, t, 0.02);
        nodes.peaks.forEach((b, i) => {
          b.frequency.setTargetAtTime(v.freqs[i], t, 0.02);
          b.Q.setTargetAtTime(v.q, t, 0.02);
          b.gain.setTargetAtTime(v.gains[i], t, 0.02);
        });
        nodes.dry.gain.setTargetAtTime(v.dry, t, 0.02);
        nodes.wet.gain.setTargetAtTime(v.wet, t, 0.02);
        break;
      }
      case 'noisegate':
        nodes.node.parameters.get('threshold').setTargetAtTime((p.threshold / 100) * 0.3, t, 0.01);
        nodes.node.parameters.get('floor').setTargetAtTime(1 - p.reduction / 100, t, 0.01);
        nodes.node.parameters.get('attackMs').setTargetAtTime(p.attackMs, t, 0.01);
        nodes.node.parameters.get('releaseMs').setTargetAtTime(p.releaseMs, t, 0.01);
        nodes.node.parameters.get('holdMs').setTargetAtTime(p.holdMs, t, 0.01);
        break;
      case 'static':
        if (nodes.mode === 'activated') {
          nodes.envAmt.gain.setTargetAtTime((p.level / 100) * 1.2, t, 0.01);
        } else {
          nodes.noiseGain.gain.setTargetAtTime((p.level / 100) * 0.3, t, 0.01);
        }
        break;
      case 'plugin':
        if (nodes.node && nodes.node.parameters) {
          for (const [name, param] of nodes.node.parameters) {
            if (p.values && name in p.values) param.setTargetAtTime(p.values[name], t, 0.01);
          }
        }
        break;
      case 'ringmod':
        nodes.node.parameters.get('carrierFreq').setTargetAtTime(p.carrierFreq, t, 0.01);
        nodes.node.parameters.get('depth').setTargetAtTime(p.mix / 100, t, 0.01);
        nodes.node.port.postMessage({ wave: WAVE_TYPES.indexOf(p.wave) });
        break;
      case 'tremolo':
        nodes.node.parameters.get('rate').setTargetAtTime(p.rate, t, 0.01);
        nodes.node.parameters.get('depth').setTargetAtTime(p.depth / 100, t, 0.01);
        nodes.node.port.postMessage({ wave: WAVE_TYPES.indexOf(p.wave) });
        break;
      case 'rnnoise':
        if (nodes.node && nodes.node.parameters) {
          nodes.node.parameters.get('mix').setTargetAtTime(p.mix / 100, t, 0.01);
        }
        break;
      case 'musicbed': {
        nodes.config = { ...p };
        nodes.targetGain = musicLevelGain(p.levelDb);
        const speed = Number.isFinite(p.speed) ? Math.max(0.01, p.speed) : 1;
        const pitch = Number.isFinite(p.pitch) ? p.pitch : 0;
        const ratio = Math.pow(2, pitch / 12) / speed;
        nodes.pitchNode.parameters.get('pitch').setTargetAtTime(Math.max(0.25, Math.min(4, ratio)), t, 0.02);
        if (nodes.source) {
          nodes.source.playbackRate.setTargetAtTime(speed, t, 0.02);
          nodes.source.loop = p.mode === 'activated' ? true : !!p.loop;
        } else if (p.mode === 'constant' && p.loop && nodes.buffer) {
          this._startMusicSource(nodes, 0);
        }
        if (p.mode === 'constant' || nodes.gateOpen) {
          nodes.musicGain.gain.setTargetAtTime(nodes.targetGain, t, 0.02);
        } else {
          nodes.musicGain.gain.setTargetAtTime(0, t, 0.02);
        }
        break;
      }
      default:
        break;
    }
  }

  getChannel(id) { return this.channels.get(id); }

  applyChannel(cfg) {
    const h = this.channels.get(cfg.id);
    if (!h || !this.ctx) return;
    const t = this.ctx.currentTime;
    h.pan.pan.setTargetAtTime(cfg.pan, t, 0.01);
    h.volume.gain.setTargetAtTime(cfg.enabled ? cfg.volume : 0, t, 0.01);
  }

  setMasterVolume(v) {
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.01);
  }

  setInputGain(v) {
    if (this.inputGain) this.inputGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.01);
  }

  setAutoLevel(enabled) {
    if (this.agc) this.agc.parameters.get('enabled').value = enabled ? 1 : 0;
  }

  async stop() {
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.micSource = null;
    // Freeze the graph too: a Music Bed in Constant mode is an ongoing source, so
    // suspending the context is what actually silences it between mic sessions.
    if (this.ctx && this.ctx.state === 'running') {
      try { await this.ctx.suspend(); } catch (e) { /* ignore */ }
    }
  }

  // Offline render: applies every channel's effect chain to a recorded/uploaded
  // AudioBuffer (using an OfflineAudioContext), mixes the layered channels
  // together exactly like live mode, and returns the processed AudioBuffer.
  // Lets users hear / save their multi-channel voice config on a static clip.
  async renderProcessedAudio(inputBuffer, channelsCfg, masterVolume = 0.9) {
    // Force 48 kHz: RNNoise (the neural denoiser) only operates at 48 kHz. The source
    // AudioBuffer is resampled to 48 kHz automatically by AudioBufferSourceNode.
    const outRate = 48000;
    const tailSec = 1.0; // room for reverb/delay tails to decay past clip end
    const length = Math.ceil(inputBuffer.duration * outRate) + Math.ceil(outRate * tailSec);
    const OfflineCtor = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const offline = new OfflineCtor(2, length, outRate);

    const blob = new Blob([WORKLET_CODE], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    await offline.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);

    // Pre-load any imported plugin modules into the offline context too, so plugin
    // effects render correctly on recorded/uploaded audio.
    const pluginUrls = new Set();
    channelsCfg.forEach((c) => (c.effects || []).forEach((fx) => {
      if (fx.type === 'plugin' && fx.params && fx.params.url) pluginUrls.add(fx.params.url);
    }));
    for (const u of pluginUrls) {
      try { await offline.audioWorklet.addModule(u); } catch (e) { /* bad URL — plugin will passthrough */ }
    }

    // Pre-load every Music Bed track and work out its speech segments, so the
    // offline graph can schedule the music sample-accurately.
    const musicPlans = {};
    for (const cfg of channelsCfg) {
      if (cfg.enabled === false) continue;
      for (const fx of (cfg.effects || [])) {
        if (fx.type !== 'musicbed' || !fx.enabled) continue;
        const p = fx.params || {};
        const url = resolveMusicBedUrl(p);
        if (!url) continue;
        let buffer = null;
        try { buffer = await this._loadMusicBuffer(url, offline); } catch (e) { continue; }
        if (!buffer) continue;
        if (p.mode === 'activated') {
          musicPlans[fx.id] = {
            buffer,
            mode: 'activated',
            resumeMode: p.resumeMode,
            speed: Number.isFinite(p.speed) ? Math.max(0.01, p.speed) : 1,
            segments: computeGateSegments(inputBuffer, p.sensitivity),
          };
        } else {
          musicPlans[fx.id] = { buffer, mode: 'constant', speed: Number.isFinite(p.speed) ? Math.max(0.01, p.speed) : 1, loop: !!p.loop };
        }
      }
    }

    const source = offline.createBufferSource();
    source.buffer = inputBuffer;

    const inputGain = offline.createGain();
    inputGain.gain.value = 1;
    const master = offline.createGain();
    master.gain.value = masterVolume;
    const compressor = offline.createDynamicsCompressor();
    const agc = new AudioWorkletNode(offline, 'agc-processor');
    agc.parameters.get('enabled').value = 1;
    const limiter = offline.createDynamicsCompressor();
    limiter.threshold.value = -1.5; limiter.knee.value = 0; limiter.ratio.value = 20;
    limiter.attack.value = 0.002; limiter.release.value = 0.12;
    master.connect(compressor);
    compressor.connect(agc);
    agc.connect(limiter);
    limiter.connect(offline.destination);

    let connected = false;
    channelsCfg.forEach((cfg) => {
      if (cfg.enabled === false) return;
      const input = offline.createGain();
      const pan = offline.createStereoPanner();
      const volume = offline.createGain();
      pan.pan.value = cfg.pan ?? 0;
      volume.gain.value = cfg.volume ?? 1;
      pan.connect(volume); volume.connect(master);

      const ordered = [...(cfg.effects || [])].sort((a, b) => {
        const aFront = (a.type === 'noisegate' || a.type === 'rnnoise') ? 0 : 1;
        const bFront = (b.type === 'noisegate' || b.type === 'rnnoise') ? 0 : 1;
        return aFront - bFront;
      });
      const bedOutputs = [];
      let prev = input;
      ordered.forEach((fx) => {
        if (!fx.enabled) return;
        const nodes = this._createEffectNodes(fx, offline, musicPlans);
        prev.connect(nodes.input);
        (nodes.extraIn || []).forEach((n) => prev.connect(n));
        prev = nodes.output;
        if (nodes.bedOutput) bedOutputs.push(nodes.bedOutput);
      });
      prev.connect(pan);
      bedOutputs.forEach((bed) => bed.connect(pan));
      source.connect(inputGain);
      inputGain.connect(input);
      connected = true;
    });

    if (!connected) {
      const passthrough = offline.createGain();
      passthrough.gain.value = 1;
      source.connect(inputGain);
      inputGain.connect(passthrough);
      passthrough.connect(compressor);
    }

    source.start();
    return await offline.startRendering();
  }
}