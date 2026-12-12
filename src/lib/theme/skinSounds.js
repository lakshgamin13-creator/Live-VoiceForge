// Lightweight synthesized UI interaction sounds per skin (no audio files needed),
// except Undertale which uses real sampled hover/click sounds.
let ctx;
function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

const AUDIO_URLS = {
  undertale: {
    hover: 'https://media.base44.com/files/public/6a6b748d5031dd3cdd003811/b2cf565fa_undertale-select.mp3',
    click: 'https://media.base44.com/files/public/6a6b748d5031dd3cdd003811/7343a2963_undertale-hits.mp3',
  },
  analog_horror: {
    hover: 'https://media.base44.com/files/public/6a6b748d5031dd3cdd003811/94ea0c962_omnidroid-segment2.mp3',
    click: 'https://media.base44.com/files/public/6a6b748d5031dd3cdd003811/7858b6071_omnidroid-segment3.mp3',
  },
  cutie: {
    hover: 'https://media.base44.com/files/public/6a6b748d5031dd3cdd003811/0701a69c5_cute-squeaky-toy-noise.mp3',
    click: 'https://media.base44.com/files/public/6a6b748d5031dd3cdd003811/5d0699447_plush-button.mp3',
  },
  hologram: {
    hover: 'https://media.base44.com/files/public/6a6b748d5031dd3cdd003811/221b2a4dd_vadim_makes_sound-sci-fi-hud-notification-ping-547867.mp3',
    click: 'https://media.base44.com/files/public/6a6b748d5031dd3cdd003811/f759c2573_soundshelfstudio-ui-hologram-interface-blip-527096.mp3',
  },
};

const audioCache = {};
function getCachedAudio(url) {
  if (!audioCache[url]) {
    const a = new Audio(url);
    a.preload = 'auto';
    a.volume = 0.5;
    a.load();
    audioCache[url] = a;
  }
  return audioCache[url];
}
// Preload sampled sounds immediately so the first hover/click plays instantly, not after a fetch delay.
Object.values(AUDIO_URLS).forEach(({ hover, click }) => { getCachedAudio(hover); getCachedAudio(click); });

function playUrl(url) {
  const cached = getCachedAudio(url);
  const audio = cached.paused ? cached : cached.cloneNode();
  audio.volume = 0.5;
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

const CORRUPT_SYNTH = {
  hover: { type: 'sawtooth', freq: 320, duration: 0.05, detune: 60 },
  click: { type: 'sawtooth', freq: 150, duration: 0.1, detune: 90 },
};

const SOUND_CONFIG = {
  professional: { type: 'sine', freq: 600, duration: 0.05 },
  cozy_lofi: {
    hover: { type: 'sine', freq: 660, duration: 0.09, glideTo: 880 },
    click: { type: 'sine', freq: 440, duration: 0.14, glideTo: 330 },
  },
  old: {
    hover: { type: 'noise', duration: 0.04, filterFreq: 2600, filterQ: 1.5, gain: 0.08 },
    click: { type: 'noise', duration: 0.07, filterFreq: 1500, filterQ: 1.3, gain: 0.2 },
  },
};

function playSynth(cfg) {
  const audioCtx = getCtx();
  const t0 = audioCtx.currentTime;

  if (cfg.type === 'noise') {
    const size = Math.floor(audioCtx.sampleRate * cfg.duration);
    const buffer = audioCtx.createBuffer(1, size, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / size, 2);
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cfg.filterFreq || 1800;
    filter.Q.value = cfg.filterQ || 1.2;
    const gain = audioCtx.createGain();
    gain.gain.value = cfg.gain || 0.18;
    src.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination);
    src.start();
    return;
  }

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = cfg.type;
  osc.frequency.setValueAtTime(cfg.freq, t0);
  if (cfg.glideTo) osc.frequency.linearRampToValueAtTime(cfg.glideTo, t0 + cfg.duration);
  if (cfg.detune) osc.detune.setValueAtTime(cfg.detune, t0);
  gain.gain.setValueAtTime(0.12, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + cfg.duration);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(t0);
  osc.stop(t0 + cfg.duration + 0.02);
}

// event: 'hover' | 'click'
export function playSkinSound(skinKey, event = 'click') {
  if (skinKey === 'corrupted') {
    playSynth(CORRUPT_SYNTH[event] || CORRUPT_SYNTH.click);
    return;
  }
  const urls = AUDIO_URLS[skinKey];
  if (urls && urls[event]) {
    playUrl(urls[event]);
    return;
  }
  const cfg = SOUND_CONFIG[skinKey];
  if (cfg) {
    if (event === 'hover' && cfg.hover) { playSynth(cfg.hover); return; }
    if (cfg.click) { playSynth(cfg.click); return; }
    if (event === 'click') playSynth(cfg);
    return;
  }
}