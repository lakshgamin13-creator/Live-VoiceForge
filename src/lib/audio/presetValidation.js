export const EFFECT_TYPES = [
  'pitch', 'formant', 'delay', 'echo', 'reverb', 'bitcrush', 'static', 'musicbed',
  'noisegate', 'rnnoise', 'eq', 'ringmod', 'tremolo', 'plugin',
];

// Checks a library submission before it is sent to the sharePreset function.
// Accepts either a bare channels array or a { outputGain, channels } object.
export function validatePresetConfig(input) {
  if (!input || typeof input !== 'object') {
    return { ok: false, errors: ['The file must contain a preset object.'], config: null };
  }
  const config = Array.isArray(input) ? { channels: input } : input;
  const errors = [];

  if (!Array.isArray(config.channels)) {
    return { ok: false, errors: ['The preset needs a "channels" array.'], config: null };
  }
  if (config.channels.length === 0) errors.push('Add at least one voice channel.');
  if (config.channels.length > 50) errors.push('Presets can have at most 50 voice channels.');

  config.channels.forEach((channel, channelIndex) => {
    const label = `Channel ${channelIndex + 1}`;
    if (!channel || typeof channel !== 'object' || Array.isArray(channel)) {
      errors.push(`${label} is not a valid channel.`);
      return;
    }
    if (!Array.isArray(channel.effects)) {
      errors.push(`${label} needs an "effects" array.`);
      return;
    }
    if (channel.effects.length > 50) errors.push(`${label} has more than 50 effects.`);

    channel.effects.forEach((effect, effectIndex) => {
      const effectLabel = `${label}, effect ${effectIndex + 1}`;
      if (!effect || typeof effect !== 'object' || Array.isArray(effect)) {
        errors.push(`${effectLabel} is not a valid effect.`);
        return;
      }
      if (typeof effect.type !== 'string' || !EFFECT_TYPES.includes(effect.type)) {
        errors.push(`${effectLabel} has an unknown effect type.`);
      }
      if (
        effect.params !== undefined
        && (typeof effect.params !== 'object' || effect.params === null || Array.isArray(effect.params))
      ) {
        errors.push(`${effectLabel} needs a params object.`);
      }
    });
  });

  if (config.outputGain !== undefined && !Number.isFinite(Number(config.outputGain))) {
    errors.push('Output level must be a number.');
  }

  return {
    ok: errors.length === 0,
    errors,
    config: {
      outputGain: Number.isFinite(Number(config.outputGain)) ? Number(config.outputGain) : 1,
      channels: config.channels,
    },
  };
}