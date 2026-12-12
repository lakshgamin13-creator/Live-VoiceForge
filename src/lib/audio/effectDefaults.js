let counter = 0;

export function createEffect(type, overrides) {
  counter += 1;
  return { id: `fx-${Date.now()}-${counter}`, type, enabled: true, params: { ...defaultParams(type), ...(overrides || {}) } };
}

function defaultParams(type) {
  switch (type) {
    case 'pitch':
      return { semitones: 0, cents: 0 };
    case 'formant':
      return { shift: -5, mix: 70, resonance: 2.5 };
    case 'delay':
      return { levelDb: -6, timeSec: 0.3, pitchSemitones: 0, echoes: 5 };
    case 'echo':
      return { timeSec: 0.3, decay: 0.5 };
    case 'reverb':
      return {
        roomSize: 50, preDelay: 10, reverberance: 50, damping: 50,
        toneLow: 100, toneHigh: 100, wetGainDb: -1, dryGainDb: -1, stereoWidth: 100, wetOnly: false,
      };
    case 'bitcrush':
      return {
        drive: 26, character: 0,
        crush: 4, dither: 0,
        downsample: 16, jitter: 0,
        filterOn: false, filterType: 'lowpass', filterFreq: 20000, filterRes: 0.5, filterPos: 'post',
        lfoARate: 2, lfoAWave: 'sine', lfoBRate: 2, lfoBWave: 'sine',
        modDriveDepth: 0, modDriveLFO: 'A',
        modCrushDepth: 0, modCrushLFO: 'A',
        modDownsampleDepth: 0, modDownsampleLFO: 'A',
        modFilterFreqDepth: 0, modFilterFreqLFO: 'A',
        modFilterResDepth: 0, modFilterResLFO: 'A',
        compOn: false, compAmount: 30, compPhat: false,
        dryOn: false, dryDb: -47.5, wetOn: true, wetDb: -1.5,
      };
    case 'static':
      return { level: 10, mode: 'constant' };
    case 'musicbed':
      return {
        sourceType: 'builtin', builtinId: 'warm-pad', fileUrl: '', fileName: '',
        mode: 'constant', resumeMode: 'resume',
        speed: 1, pitch: 0, levelDb: -12, loop: true, sensitivity: 50,
      };
    case 'noisegate':
      return { threshold: 4, reduction: 60, attackMs: 2, releaseMs: 150, holdMs: 20 };
    case 'rnnoise':
      return { mix: 100 };
    case 'eq':
      return {
        lowGainDb: 0, lowFreq: 200,
        midGainDb: 0, midFreq: 1000, midQ: 1,
        highGainDb: 0, highFreq: 4000,
      };
    case 'ringmod':
      return { carrierFreq: 120, wave: 'sine', mix: 100 };
    case 'tremolo':
      return { rate: 5, depth: 70, wave: 'sine' };
    case 'plugin':
      return { url: '', processorName: '', label: 'Plugin', values: {}, descriptors: [] };
    default:
      return {};
  }
}