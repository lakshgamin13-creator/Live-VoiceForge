const base = (import.meta.env && import.meta.env.BASE_URL) || '/';

// Built-in beds are short, seamlessly looping WAVs served from the app's public assets.
export const MUSIC_BEDS = [
  { id: 'warm-pad', label: 'Warm Pad', url: `${base}music-beds/warm-pad.wav` },
  { id: 'night-drone', label: 'Night Drone', url: `${base}music-beds/night-drone.wav` },
  { id: 'lofi-pulse', label: 'Lo-Fi Pulse', url: `${base}music-beds/lofi-pulse.wav` },
];

export function resolveMusicBedUrl(params) {
  if (!params) return '';
  if (params.sourceType === 'upload') return params.fileUrl || '';
  const bed = MUSIC_BEDS.find((b) => b.id === params.builtinId) || MUSIC_BEDS[0];
  return bed ? bed.url : '';
}