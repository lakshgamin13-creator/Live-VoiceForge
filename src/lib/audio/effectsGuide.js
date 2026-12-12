// Plain-language explanations of every effect's settings, for the in-app Effects Guide.
export const EFFECTS_GUIDE = [
  {
    type: 'noisegate',
    label: 'Voice Isolation',
    summary: 'Cleans up background noise and feedback so only your actual voice comes through.',
    params: [
      { name: 'Sensitivity (Threshold)', desc: "How loud you need to be before your voice gets through. Example: if it barely catches you at a normal speaking distance, lower this." },
      { name: 'Noise Reduction', desc: 'How much quieter background sound gets while you\'re not talking.' },
      { name: 'Attack', desc: "How fast it opens once you start talking. Too slow and it clips the start of your words." },
      { name: 'Release', desc: "How long it stays open after you stop talking, so it doesn't chop off the end of a sentence." },
      { name: 'Transient Reject', desc: 'Ignores short sounds like typing, a clap, or a finger snap — only sustained speech opens it.' },
    ],
  },
  {
    type: 'rnnoise',
    label: 'RNNoise Denoiser',
    summary: 'AI neural-network background-noise removal that cleans your voice even while you are speaking.',
    params: [
      { name: 'Denoise amount (%)', desc: 'How much background noise gets removed. 100% strips noise fully while keeping your voice clear; lower values let some ambient sound through. Unlike Voice Isolation, this removes noise even while you talk — not just during silence.' },
    ],
  },
  {
    type: 'pitch',
    label: 'Pitch',
    summary: 'Shifts how high or low your voice sounds.',
    params: [
      { name: 'Semitones', desc: 'Shifts pitch up or down in musical half-steps. Turn it up and you sound higher, like a chipmunk; turn it down and you sound deeper, like a giant.' },
      { name: 'Cents', desc: 'Fine-tunes between semitones (100 cents = 1 semitone) for subtle detuning.' },
    ],
  },
  {
    type: 'formant',
    label: 'Formant Shift',
    summary: 'Moves the voice\'s formants — the resonances that give it its body — up or down without changing pitch. Lower = bigger, heavier body; higher = smaller, thinner voice. For a heavy cyborg voice, try Shift −5 with Pitch −3.',
    params: [
      { name: 'Shift (semitones)', desc: 'How far the formants move. Negative makes the vocal tract sound larger (a big, heavy body); positive makes it smaller and thinner. Around −5 to −7 gives a convincing "big cyborg" weight.' },
      { name: 'Mix (%)', desc: 'How much of the reshaped formant sound replaces your dry voice. 100% is the full effect; lower values keep more of your natural tone.' },
      { name: 'Resonance (Q)', desc: 'How sharp the formant peaks are. Low is smooth and natural; high gets nasal and robotic.' },
    ],
  },
  {
    type: 'delay',
    label: 'Delay',
    summary: 'Repeats your voice multiple times, each one fading and optionally drifting in pitch.',
    params: [
      { name: 'Delay level per echo (dB)', desc: 'How loud each repeat is compared to the last. More negative = echoes fade out faster.' },
      { name: 'Delay time (seconds)', desc: 'The gap between repeats. Longer gaps sound like a canyon echo; very short gaps blur into a robotic buzz.' },
      { name: 'Pitch change per echo', desc: 'Each repeat can drift in pitch a little more than the last — good for a wobbly, robotic feel.' },
      { name: 'Number of echoes', desc: 'How many repeats play before it stops.' },
    ],
  },
  {
    type: 'echo',
    label: 'Echo',
    summary: 'A single, simple repeat of your voice — like shouting into a canyon once.',
    params: [
      { name: 'Time', desc: 'How long before you hear the repeat.' },
      { name: 'Decay', desc: 'How loud that repeat is. Higher = a more noticeable echo.' },
    ],
  },
  {
    type: 'reverb',
    label: 'Reverb',
    summary: 'Simulates the sound of your voice bouncing around a room or hall.',
    params: [
      { name: 'Room Size', desc: 'How big the imaginary space sounds — small like a bathroom, large like a concert hall.' },
      { name: 'Pre-delay', desc: 'A tiny gap before the echo starts, like the sound needs a moment to reach the walls.' },
      { name: 'Reverberance', desc: 'How long the echoey tail lasts before it fades away.' },
      { name: 'Damping', desc: 'How quickly high frequencies die out in the tail — more damping sounds warmer and duller.' },
      { name: 'Tone Low / Tone High', desc: 'Boosts or cuts bass/treble in just the reverb tail, not your dry voice.' },
      { name: 'Wet Gain / Dry Gain', desc: 'Wet is the reverb-only sound, Dry is your untouched voice — balance the two.' },
      { name: 'Stereo Width', desc: 'How spread out the reverb sounds from left to right.' },
      { name: 'Wet Only', desc: 'Removes your dry voice entirely, leaving just the reverb effect.' },
    ],
  },
  {
    type: 'bitcrush',
    label: 'Bit Crush',
    summary: 'Adds lo-fi grit, distortion, and glitch — think old radios, video games, or walkie-talkies.',
    params: [
      { name: 'Drive / Character', desc: 'Adds distortion grit, like an overdriven old radio. Character adds a rougher, more aggressive edge on top.' },
      { name: 'Crush / Dither', desc: 'Crush chops your voice into fewer volume steps for a blocky, video-game sound. Dither softens the harshness a little.' },
      { name: 'Downsample / Jitter', desc: 'Downsample throws away audio samples for a choppy, retro sound. Jitter randomizes that for a more broken, glitchy feel.' },
      { name: 'Filter', desc: 'Shapes the tone of the crushed sound — Low-pass keeps it muffled and warm, High-pass makes it thin and tinny, like a cheap speaker.' },
      { name: 'Modulation (LFO A / B)', desc: 'Automatically wiggles the settings above over time, for a wobbling, unstable signal — like a radio losing reception.' },
      { name: 'Compressor', desc: 'Evens out loud and quiet parts so the effect stays consistent.' },
      { name: 'Dry / Wet', desc: 'Dry is your untouched voice, Wet is the crushed effect — blend the two together.' },
    ],
  },
  {
    type: 'eq',
    label: 'EQ',
    summary: 'Shapes the tone/warmth of your voice by boosting or cutting bass, mids, and treble. The "Mic Warmth Fix" preset in the Add Effect menu is an EQ tuned to add bass back and tame harsh highs on thin-sounding mics.',
    params: [
      { name: 'Low Gain / Freq', desc: 'Boost for a warmer, bassier voice; cut if it sounds too boomy or muddy.' },
      { name: 'Mid Gain / Freq / Q', desc: "Adjusts the 'body' of your voice — boosting can sound nasal, cutting can sound hollow or thin." },
      { name: 'High Gain / Freq', desc: 'Boost for more clarity and sharpness (can get harsh); cut for a softer, more muffled tone.' },
    ],
  },
  {
    type: 'static',
    label: 'Static',
    summary: 'Adds background hiss/static, like a radio signal or old recording.',
    params: [
      { name: 'Level', desc: 'How loud the static/hiss is.' },
      { name: 'Mode', desc: 'Constant always plays the static. Noise Activated only adds it while you\'re actually talking.' },
    ],
  },
  {
    type: 'musicbed',
    label: 'Music Bed',
    summary: 'Plays a background track under your voice — either all the time, or only while you are speaking.',
    params: [
      { name: 'Track', desc: 'Pick one of the built-in beds or upload your own MP3/WAV.' },
      { name: 'Mode', desc: 'Constant always plays the bed. Voice-Activated plays it only while you speak.' },
      { name: 'On silence (Voice-Activated)', desc: 'Resume picks up where the track paused. Restart begins the track again each time you speak.' },
      { name: 'Music Level', desc: 'How loud the bed sits under your voice.' },
      { name: 'Speed', desc: 'Playback speed. Lower is slower and heavier; higher is faster.' },
      { name: 'Pitch', desc: 'Shifts the bed up or down in semitones without changing its speed.' },
      { name: 'Loop (Constant)', desc: 'Keeps the track repeating in Constant mode. Off plays it once.' },
      { name: 'Voice Sensitivity (Voice-Activated)', desc: 'How easily the bed triggers. Raise it if background noise keeps starting the music; lower it if quiet speech does not trigger it.' },
    ],
  },
  {
    type: 'ringmod',
    label: 'Ring Modulator',
    summary: 'Multiplies your voice by a tone, creating harsh metallic sidebands — the classic robot/Dalek/alien voice.',
    params: [
      { name: 'Carrier (Hz)', desc: 'The pitch of the internal tone. Low values sound deep and grinding; high values get buzzy and shrill. Try around 50-200Hz for a voice-changer feel.' },
      { name: 'Wave', desc: 'Sine is smoother and weirder; square is harsher and more robotic; triangle sits in between.' },
      { name: 'Mix (%)', desc: 'How much of the ring-modulated sound replaces your dry voice. 100% is the full effect; lower values keep more of your normal voice.' },
    ],
  },
  {
    type: 'tremolo',
    label: 'Tremolo',
    summary: 'Rhythmic volume wobble — your voice fades in and out like an old radio or gangster movie.',
    params: [
      { name: 'Rate (Hz)', desc: 'How fast the volume wobbles. Slow (1-3Hz) sounds like an old radio fading; fast (8-15Hz) sounds like a buzzy vibrato.' },
      { name: 'Depth (%)', desc: 'How far the volume dips. 100% goes fully silent at the bottom of each wobble; lower values are a gentler pulse.' },
      { name: 'Wave', desc: 'Sine gives a smooth fade; square chops the sound on and off sharply; triangle is in between.' },
    ],
  },
  {
    type: 'plugin',
    label: 'Import Plugin (WAM)',
    summary: 'Load a browser-native WebAudioModule plugin you already know, so you can use the effects you are used to instead of learning the built-in ones.',
    steps: [
      { title: 'Find a WAM plugin', desc: 'Browse WebAudioModules at webaudiomodules.org, or any AudioWorklet processor you have a URL for. Native VST/AU plugins (like Krush .dll/.vst3) cannot run in a browser — only browser-native formats.' },
      { title: 'Copy the plugin URL', desc: 'Copy the direct URL to the plugin\'s AudioWorklet bundle (.js file). It must be CORS-enabled (cross-origin loading allowed). GitHub raw files, jsDelivr, and most CDNs work; a plain file:// link will not.' },
      { title: 'Find the processor name', desc: 'Open the plugin script and look for registerProcessor("name", ...). The quoted string is the processor name. It is usually also printed on the plugin\'s download page.' },
      { title: 'Open Import Plugin', desc: 'Tap "Add Effect", then choose "Import Plugin (WAM)…" at the bottom of the menu.' },
      { title: 'Paste & import', desc: 'Paste the URL and processor name, add an optional label, then press Import Plugin. The app loads the module and auto-discovers its parameters.' },
      { title: 'Tweak & listen', desc: 'The plugin appears in the channel\'s effect rack with a slider for each parameter it exposes. Start the mic to hear it live. A bad URL silently falls back to passthrough, so your audio never cuts out.' },
    ],
  },
];