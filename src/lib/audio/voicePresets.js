// Each preset lists the channels (and per-channel effects) needed to achieve the voice.
// Simple ones need just one channel; layered ones (Demon, Large Hall) use two so the
// dry and processed signal can be mixed independently, like a send/return bus.
export const GENERIC_VOICE_PRESETS = [
  {
    key: 'deep_voice',
    label: 'Deep Voice',
    channels: [
      {
        name: 'Deep Voice',
        effects: [
          { type: 'pitch', params: { semitones: -6, cents: 0 } },
          // Small, mostly-dry reverb with boosted lows / cut highs — adds chest
          // resonance and warmth instead of just a flat pitch-down.
          { type: 'reverb', params: { roomSize: 18, preDelay: 8, reverberance: 22, damping: 60, toneLow: 130, toneHigh: 85, wetGainDb: -16, dryGainDb: -0.5, stereoWidth: 60, wetOnly: false } },
        ],
      },
    ],
  },
  {
    key: 'chipmunk',
    label: 'Chipmunk',
    outputGain: 0.9,
    channels: [
      { name: 'Chipmunk', effects: [{ type: 'pitch', params: { semitones: 9, cents: 0 } }] },
    ],
  },
  {
    key: 'robot',
    label: 'Robot',
    outputGain: 0.82,
    channels: [
      {
        name: 'Robot',
        effects: [
          // Voice Isolation first — without it the heavy crush + 10-tap delay grind
          // the mic noise floor into constant static whenever you stop speaking.
          { type: 'noisegate', params: { threshold: 6, reduction: 90 } },
          { type: 'pitch', params: { semitones: -2, cents: 0 } },
          // Very short, dense delay taps (5ms, 10 echoes) create a metallic
          // comb/ring-modulator-style layer instead of audible discrete echoes.
          { type: 'delay', params: { levelDb: -7, timeSec: 0.005, pitchSemitones: 0.4, echoes: 10 } },
          { type: 'bitcrush', params: { drive: 42, crush: 70, downsample: 55, filterOn: true, filterFreq: 3200, filterRes: 6, dryOn: true, dryDb: -60, wetDb: -1 } },
        ],
      },
    ],
  },
  {
    key: 'demon',
    label: 'Demon',
    outputGain: 0.68,
    channels: [
      {
        name: 'Demon - Voice',
        effects: [
          { type: 'pitch', params: { semitones: -6, cents: 0 } },
          // Just a short slap-back, not a wash — keeps the voice up front and
          // intelligible while still hinting at a cavernous echo.
          { type: 'echo', params: { timeSec: 0.08, decay: 0.22 } },
          // Light grit blended with the dry signal (not full-wet) for a
          // "sophisticated" growl texture rather than harsh distortion.
          { type: 'bitcrush', params: { drive: 15, crush: 8, downsample: 10, filterOn: false, dryOn: true, dryDb: -6, wetDb: -6 } },
        ],
      },
      {
        name: 'Demon - Growl',
        volume: 0.32,
        effects: [
          { type: 'pitch', params: { semitones: -12, cents: 0 } },
          { type: 'reverb', params: { roomSize: 60, preDelay: 15, reverberance: 45, damping: 25, toneLow: 140, toneHigh: 55, wetGainDb: -8, dryGainDb: -47.5, stereoWidth: 80, wetOnly: true } },
        ],
      },
    ],
  },
  {
    key: 'large_hall',
    label: 'Large Hall',
    channels: [
      { name: 'Hall - Dry', effects: [] },
      {
        name: 'Hall - Reverb Send',
        volume: 0.55,
        pan: 0.25,
        effects: [
          // Toned down from the original (roomSize 95 / reverberance 80 / -2dB wet)
          // for a more realistic, less washed-out hall.
          { type: 'reverb', params: { roomSize: 82, preDelay: 30, reverberance: 60, damping: 45, toneLow: 100, toneHigh: 85, wetGainDb: -5, dryGainDb: -47.5, stereoWidth: 100, wetOnly: true } },
        ],
      },
    ],
  },
  {
    key: 'walkie_talkie',
    label: 'Walkie Talkie',
    outputGain: 0.9,
    channels: [
      {
        name: 'Walkie Talkie',
        effects: [
          // Voice Isolation first so the heavy crush + static don't grind the mic
          // noise floor into a constant "train-running" rumble while you're silent.
          { type: 'noisegate', params: { threshold: 6, reduction: 90 } },
          // Narrow, peaky band + heavy crush for that cheap-speaker tone, plus a
          // slow LFO wobbling the crush/filter so quality subtly drifts in and out
          // — the "audible but also not" bad-mic/bad-signal feel.
          {
            type: 'bitcrush',
            params: {
              drive: 65, crush: 60, downsample: 40, filterOn: true, filterFreq: 900, filterRes: 14,
              lfoARate: 3.5, lfoAWave: 'sine',
              modDriveDepth: 6, modCrushDepth: 4, modDownsampleDepth: 0, modFilterFreqDepth: 4, modFilterResDepth: 2,
              dryOn: true, dryDb: -60, wetDb: -1,
            },
          },
          { type: 'static', params: { level: 14, mode: 'activated' } },
        ],
      },
    ],
  },
];

export const CHARACTER_VOICE_PRESETS = [
  {
    key: 'adam_smasher',
    label: 'Adam Smasher',
    outputGain: 0.8,
    icon: 'https://base44.app/api/apps/6a6b748d5031dd3cdd003811/files/mp/public/6a6b748d5031dd3cdd003811/43fde1cb2bd31fcbbcbf5f8806be0a93_adam-smasher.png',
    // Adam Smasher (Cyberpunk 2077, voiced by Alec Newman): mostly a cold, low
    // performance supported by a restrained chain — not a robot effect. Formants
    // pushed down for a heavier body, a light pitch-down, a sub-octave layer for
    // weight, band-limited "speaker" coloration + compression, a presence lift so
    // words stay intelligible, and a faint ring-mod metallic edge.
    channels: [
      {
        name: 'Adam Smasher',
        effects: [
          { type: 'noisegate', params: { threshold: 6, reduction: 90 } },
          { type: 'formant', params: { shift: -5, mix: 70, resonance: 2.6 } },
          { type: 'pitch', params: { semitones: -3, cents: -10 } },
          { type: 'eq', params: { lowGainDb: 3, lowFreq: 160, midGainDb: 2, midFreq: 2600, midQ: 1.2, highGainDb: -5, highFreq: 7000 } },
          { type: 'bitcrush', params: { drive: 14, character: 18, crush: 5, downsample: 5, filterOn: true, filterType: 'lowpass', filterFreq: 6000, filterRes: 0.9, filterPos: 'post', compOn: true, compAmount: 40, compPhat: false, dryOn: false, dryDb: -47.5, wetOn: true, wetDb: -3 } },
          { type: 'ringmod', params: { carrierFreq: 58, wave: 'sine', mix: 7 } },
        ],
      },
      {
        name: 'Adam Smasher - Sub',
        volume: 0.22,
        effects: [
          { type: 'noisegate', params: { threshold: 6, reduction: 90 } },
          { type: 'pitch', params: { semitones: -12, cents: 0 } },
          { type: 'eq', params: { lowGainDb: 4, lowFreq: 120, midGainDb: -2, midFreq: 800, midQ: 1, highGainDb: -12, highFreq: 2500 } },
        ],
      },
    ],
  },
  {
    key: 'sonic_exe',
    label: '2011X',
    icon: 'https://media.base44.com/images/public/6a6b748d5031dd3cdd003811/11af31ce5_image.png',
    channels: [
      // Recreates the classic 2011X recipe: two copies of the voice, pitched down
      // by different amounts and layered together (no other processing).
      { name: '2011X - Layer 1', effects: [{ type: 'noisegate', params: { threshold: 6, reduction: 90 } }, { type: 'pitch', params: { semitones: -3, cents: 0 } }] },
      { name: '2011X - Layer 2', effects: [{ type: 'noisegate', params: { threshold: 6, reduction: 90 } }, { type: 'pitch', params: { semitones: -5, cents: 0 } }] },
    ],
  },
  {
    key: 'flowery',
    label: 'Flowery',
    icon: 'https://media.base44.com/images/public/6a6b748d5031dd3cdd003811/6999073a3_image.png',
    channels: [
      {
        name: 'Flowery',
        effects: [
          { type: 'noisegate', params: { threshold: 6, reduction: 90 } },
          // Light grit, not a wall of noise: mild drive, gentle bit/rate reduction, a
          // soft lowpass to tame the harsh top end, and the dry voice blended back in
          // so words stay intelligible. No pitch shift anywhere in this chain.
          {
            type: 'bitcrush',
            params: {
              drive: 12, character: 8, crush: 22, downsample: 18,
              filterOn: true, filterType: 'lowpass', filterFreq: 7000, filterRes: 1, filterPos: 'post',
              compOn: true, compAmount: 15,
              dryOn: true, dryDb: -10, wetOn: true, wetDb: -3,
            },
          },
          // Just 3 fast-decaying echoes for a subtle flutter. Uses a clean feedback
          // delay (not the 'delay' effect) so no granular pitch-shifter runs at 0
          // semitones — that was the source of the fluttery/buggy artifact.
          { type: 'echo', params: { timeSec: 0.09, decay: 0.34 } },
        ],
      },
    ],
  },
  {
    key: 'spamton',
    label: 'Spamton',
    outputGain: 0.9,
    icon: 'https://media.base44.com/images/public/6a6b748d5031dd3cdd003811/741583e5c_image.png',
    // Spamton G. Spamton (Deltarune Ch.2): a manic spam-email salesman puppet.
    // His voice is the "snd_txtspam2.wav" text blip pitched up ~20% (≈ +4 semitones),
    // run through heavy bitcrush/downsample for the lo-fi digital-puppet texture, with
    // random stutter glitches (the [Hyperlink Blocked] garble), a thin small-speaker
    // bandpass tone, a short slap-back for the staccato stammer, and faint static that
    // only surfaces while speaking — all kept intelligible by blending the dry voice
    // back in rather than going full-wet.
    channels: [
      {
        name: 'Spamton',
        // Same BandLab-style lo-fi chain as 2017X (spring reverb -> pre-filter grit ->
        // main bitcrush -> compander/tape tone -> driver tone -> air), but with the
        // bitcrush dialed back a notch and no static so the voice stays clearer.
        effects: [
          { type: 'noisegate', params: { threshold: 6, reduction: 90 } },
          { type: 'eq', params: { lowGainDb: 1, lowFreq: 100, midGainDb: 0, midFreq: 1000, midQ: 1, highGainDb: 1, highFreq: 8000 } },
          { type: 'reverb', params: { roomSize: 22, preDelay: 3, reverberance: 28, damping: 62, toneLow: 105, toneHigh: 95, wetGainDb: -13, dryGainDb: -1, stereoWidth: 60, wetOnly: false } },
          { type: 'bitcrush', params: { drive: 18, character: 26, crush: 10, downsample: 12, filterOn: true, filterType: 'lowpass', filterFreq: 9000, filterRes: 1, filterPos: 'pre', compOn: false, dryOn: true, dryDb: -3, wetOn: true, wetDb: -6 } },
          { type: 'bitcrush', params: { drive: 24, character: 7, crush: 18, downsample: 20, filterOn: true, filterType: 'lowpass', filterFreq: 5500, filterRes: 1.4, filterPos: 'post', compOn: true, compAmount: 24, compPhat: true, dryOn: true, dryDb: -8, wetOn: true, wetDb: -2 } },
          { type: 'eq', params: { lowGainDb: 3, lowFreq: 180, midGainDb: 2, midFreq: 1100, midQ: 1.1, highGainDb: -3, highFreq: 3200 } },
          { type: 'eq', params: { lowGainDb: 1, lowFreq: 220, midGainDb: -2, midFreq: 3000, midQ: 1.5, highGainDb: 3, highFreq: 6000 } },
          { type: 'eq', params: { lowGainDb: 0, lowFreq: 200, midGainDb: 0, midFreq: 2500, midQ: 1.2, highGainDb: 2, highFreq: 10000 } },
        ],
      },
    ],
  },
  {
    key: '2017x',
    label: '2017X',
    outputGain: 0.88,
    icon: 'https://media.base44.com/images/public/6a6b748d5031dd3cdd003811/e2258415b_image.png',
    channels: [
      {
        name: '2017X',
        // BandLab-style chain recreated with distinct stages instead of stacking
        // everything into one node: Spring Reverb -> Bit Bandit (pre-filter grit)
        // -> Bitcrusher (main reduction + comp) -> Compander/Tape tone EQ ->
        // Driver tone + makeup EQ -> (gain is the channel volume). Keeps the
        // voice intelligible by blending dry in at each stage rather than going full wet.
        effects: [
          { type: 'noisegate', params: { threshold: 6, reduction: 90 } },
          // Pre-shape — gentle low + high lift going in, to fatten the source before the lo-fi chain.
          { type: 'eq', params: { lowGainDb: 1, lowFreq: 100, midGainDb: 0, midFreq: 1000, midQ: 1, highGainDb: 1, highFreq: 8000 } },
          // Spring Reverb — a slightly fatter, longer spring bounce than the trimmed version.
          { type: 'reverb', params: { roomSize: 22, preDelay: 3, reverberance: 28, damping: 62, toneLow: 105, toneHigh: 95, wetGainDb: -13, dryGainDb: -1, stereoWidth: 60, wetOnly: false } },
          // Bit Bandit — gentle saturation + character with a pre lowpass, light
          // bit reduction. Adds the "lo-fi box" flavor before the main crush.
          { type: 'bitcrush', params: { drive: 20, character: 28, crush: 10, downsample: 12, filterOn: true, filterType: 'lowpass', filterFreq: 9000, filterRes: 1, filterPos: 'pre', compOn: false, dryOn: true, dryDb: -3, wetOn: true, wetDb: -6 } },
          // Bitcrusher — the main grit (toned back): moderate crush + downsample, a warm post
          // lowpass to tame the harsh top, and a soft "Compander"-style compressor.
          { type: 'bitcrush', params: { drive: 26, character: 8, crush: 20, downsample: 22, filterOn: true, filterType: 'lowpass', filterFreq: 5500, filterRes: 1.4, filterPos: 'post', compOn: true, compAmount: 26, compPhat: true, dryOn: true, dryDb: -8, wetOn: true, wetDb: -2 } },
          // Compander / Tape tone — lift low warmth + body, trim the harsh upper-mid.
          { type: 'eq', params: { lowGainDb: 3, lowFreq: 180, midGainDb: 2, midFreq: 1100, midQ: 1.1, highGainDb: -3, highFreq: 3200 } },
          // Driver tone + makeup gain — presence lift on top and a touch of low fill.
          { type: 'eq', params: { lowGainDb: 1, lowFreq: 220, midGainDb: -2, midFreq: 3000, midQ: 1.5, highGainDb: 3, highFreq: 6000 } },
          // Final air — top-end clarity boost to recover intelligibility after the lo-fi crunch.
          { type: 'eq', params: { lowGainDb: 0, lowFreq: 200, midGainDb: 0, midFreq: 2500, midQ: 1.2, highGainDb: 2, highFreq: 10000 } },
        ],
      },
    ],
  },
];