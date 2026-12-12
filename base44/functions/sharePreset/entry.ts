import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const EFFECT_TYPES = new Set([
  'pitch', 'formant', 'delay', 'echo', 'reverb', 'bitcrush', 'static', 'musicbed',
  'noisegate', 'rnnoise', 'eq', 'ringmod', 'tremolo', 'plugin',
]);

function stableStringify(value) {
  if (value === undefined) return 'null';
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

async function fingerprintOf(value) {
  const bytes = new TextEncoder().encode(stableStringify(value));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { name, preset } = await req.json().catch(() => ({}));
    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (!cleanName || cleanName.length > 60) {
      return Response.json({ error: 'Give your preset a name of 60 characters or fewer.' }, { status: 400 });
    }
    if (!preset || typeof preset !== 'object' || !Array.isArray(preset.channels)) {
      return Response.json({ error: 'Invalid preset.' }, { status: 400 });
    }
    if (preset.channels.length === 0 || preset.channels.length > 50) {
      return Response.json({ error: 'Presets must have between 1 and 50 voice channels.' }, { status: 400 });
    }
    for (const channel of preset.channels) {
      if (!channel || typeof channel !== 'object' || !Array.isArray(channel.effects) || channel.effects.length > 50) {
        return Response.json({ error: 'Invalid preset.' }, { status: 400 });
      }
      for (const effect of channel.effects) {
        if (!effect || typeof effect !== 'object' || !EFFECT_TYPES.has(effect.type)) {
          return Response.json({ error: 'This preset contains an unknown effect.' }, { status: 400 });
        }
      }
    }

    const content = {
      outputGain: Number.isFinite(Number(preset.outputGain)) ? Number(preset.outputGain) : 1,
      channels: preset.channels,
    };
    const presetJson = JSON.stringify(content);
    if (presetJson.length > 200000) {
      return Response.json({ error: 'This preset is too large to share.' }, { status: 400 });
    }

    const fingerprint = await fingerprintOf(content);
    const existing = await base44.asServiceRole.entities.LibraryPreset.filter({ fingerprint });
    if (existing.length > 0) {
      return Response.json({ error: 'This preset is already in the library.' }, { status: 409 });
    }

    const effectCount = content.channels.reduce((total, channel) => total + channel.effects.length, 0);
    const record = await base44.asServiceRole.entities.LibraryPreset.create({
      name: cleanName,
      author_name: user.full_name || (user.email ? user.email.split('@')[0] : 'Anonymous'),
      owner_id: user.id,
      fingerprint,
      channel_count: content.channels.length,
      effect_count: effectCount,
      preset_json: presetJson,
    });

    return Response.json({ ok: true, id: record.id });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}