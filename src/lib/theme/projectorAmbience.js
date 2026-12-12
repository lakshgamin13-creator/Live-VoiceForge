// Continuous 1930s-style film projector ambience for the 'Old' skin:
// a low mechanical rumble + steady filtered hiss + a soft periodic gate "clack".
// Started when the skin is active (and not muted), stopped on change/unmount.
let ctx = null;
let rumbleOsc = null;
let noiseSrc = null;
let masterGain = null;
let clackTimer = null;
let started = false;

function makeNoiseBuffer(audioCtx, seconds = 2) {
  const len = Math.floor(audioCtx.sampleRate * seconds);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function clack() {
  if (!ctx || !masterGain) return;
  const now = ctx.currentTime;
  const size = Math.floor(ctx.sampleRate * 0.05);
  const buf = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / size, 2);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1200;
  filter.Q.value = 1.5;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  src.connect(filter); filter.connect(gain); gain.connect(masterGain);
  src.start(now);
}

export function startProjector() {
  if (started) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  if (ctx.state === 'suspended') ctx.resume();

  masterGain = ctx.createGain();
  masterGain.gain.value = 0.5;
  masterGain.connect(ctx.destination);

  // Low mechanical rumble (motor)
  rumbleOsc = ctx.createOscillator();
  rumbleOsc.type = 'sawtooth';
  rumbleOsc.frequency.value = 56;
  const rumbleFilter = ctx.createBiquadFilter();
  rumbleFilter.type = 'lowpass';
  rumbleFilter.frequency.value = 110;
  const rumbleGain = ctx.createGain();
  rumbleGain.gain.value = 0.06;
  rumbleOsc.connect(rumbleFilter); rumbleFilter.connect(rumbleGain); rumbleGain.connect(masterGain);
  rumbleOsc.start();

  // Steady celluloid hiss
  noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = makeNoiseBuffer(ctx, 2);
  noiseSrc.loop = true;
  const hissFilter = ctx.createBiquadFilter();
  hissFilter.type = 'bandpass';
  hissFilter.frequency.value = 700;
  hissFilter.Q.value = 0.6;
  const hissGain = ctx.createGain();
  hissGain.gain.value = 0.025;
  noiseSrc.connect(hissFilter); hissFilter.connect(hissGain); hissGain.connect(masterGain);
  noiseSrc.start();

  // Periodic film-gate clack
  clackTimer = setInterval(clack, 460);
  started = true;
}

export function stopProjector() {
  if (!started) return;
  if (clackTimer) clearInterval(clackTimer);
  try { if (rumbleOsc) rumbleOsc.stop(); } catch {}
  try { if (noiseSrc) noiseSrc.stop(); } catch {}
  try { if (ctx) ctx.close(); } catch {}
  ctx = null; rumbleOsc = null; noiseSrc = null; masterGain = null; clackTimer = null;
  started = false;
}