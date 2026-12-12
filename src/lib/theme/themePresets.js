export const defaultTheme = {
  backgroundColor: '#020617',
  sliderColor: '#e879f9',
  panelColor: '#0f172a',
  borderColor: 'rgba(255,255,255,0.1)',
  statusColor: '#22c55e',
  textColor: '#f1f5f9',
  textMutedColor: '#94a3b8',
  buttonBgColor: 'rgba(255,255,255,0.06)',
  fontFamily: null,
  bgImage: null,
  bgBrightness: 100,
  bgOpacity: 100,
  skin: null,
  skinSoundMuted: false,
};

export const RECOLOR_PRESETS = [
  { name: 'Default', backgroundColor: '#020617', sliderColor: '#e879f9', panelColor: '#0f172a', borderColor: 'rgba(255,255,255,0.1)', statusColor: '#22c55e', textColor: '#f1f5f9', textMutedColor: '#94a3b8', buttonBgColor: 'rgba(255,255,255,0.06)' },
  { name: 'Beach', backgroundColor: '#0e3b4d', sliderColor: '#f4d58d', panelColor: '#124a5e', borderColor: 'rgba(244,213,141,0.25)', statusColor: '#22c55e', textColor: '#eaf6f9', textMutedColor: '#9fb9c0', buttonBgColor: 'rgba(244,213,141,0.12)' },
  { name: 'Monochrome', backgroundColor: '#111111', sliderColor: '#e5e5e5', panelColor: '#1c1c1c', borderColor: 'rgba(229,229,229,0.2)', statusColor: '#bdbdbd', textColor: '#e5e5e5', textMutedColor: '#999999', buttonBgColor: 'rgba(229,229,229,0.08)' },
  { name: 'Forest', backgroundColor: '#0f2e1a', sliderColor: '#8fbc6a', panelColor: '#153c22', borderColor: 'rgba(143,188,106,0.25)', statusColor: '#22c55e', textColor: '#eaf3e6', textMutedColor: '#8fae94', buttonBgColor: 'rgba(143,188,106,0.12)' },
  { name: 'Colorful', backgroundColor: '#1a1030', sliderColor: '#22d3ee', panelColor: '#241542', borderColor: 'rgba(34,211,238,0.25)', statusColor: '#22c55e', textColor: '#e8f7ff', textMutedColor: '#7fb0c0', buttonBgColor: 'rgba(34,211,238,0.12)' },
  { name: 'Snowy', backgroundColor: '#0a1622', sliderColor: '#a8d8f0', panelColor: '#13243a', borderColor: 'rgba(168,216,240,0.25)', statusColor: '#7fd8e8', textColor: '#eaf4f9', textMutedColor: '#8fb0c4', buttonBgColor: 'rgba(168,216,240,0.1)' },
  { name: 'Galaxy', backgroundColor: '#0a0612', sliderColor: '#b388ff', panelColor: '#160e2e', borderColor: 'rgba(179,136,255,0.25)', statusColor: '#5ce1e6', textColor: '#ece6ff', textMutedColor: '#9a8fb8', buttonBgColor: 'rgba(179,136,255,0.1)' },
  { name: 'Mint Chip', backgroundColor: '#0d2a26', sliderColor: '#9fe6c2', panelColor: '#103630', borderColor: 'rgba(159,230,194,0.25)', statusColor: '#22c55e', textColor: '#eafff5', textMutedColor: '#8fb8aa', buttonBgColor: 'rgba(159,230,194,0.12)' },
  { name: 'Bubblegum', backgroundColor: '#2a0a2e', sliderColor: '#ff8fd6', panelColor: '#3a1140', borderColor: 'rgba(255,143,214,0.25)', statusColor: '#22c55e', textColor: '#ffeaf6', textMutedColor: '#c08fb8', buttonBgColor: 'rgba(255,143,214,0.12)' },
  { name: 'Midnight Gold', backgroundColor: '#0a0d1a', sliderColor: '#ffcf5c', panelColor: '#111627', borderColor: 'rgba(255,207,92,0.25)', statusColor: '#ffcf5c', textColor: '#f3ecd6', textMutedColor: '#8f8666', buttonBgColor: 'rgba(255,207,92,0.1)' },
  { name: 'Toxic Slime', backgroundColor: '#0c1a0a', sliderColor: '#b6ff3c', panelColor: '#11260f', borderColor: 'rgba(182,255,60,0.25)', statusColor: '#b6ff3c', textColor: '#eaffd6', textMutedColor: '#8fb877', buttonBgColor: 'rgba(182,255,60,0.1)' },
];

export function randomPreset() {
  const rand = () => `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')}`;
  return { name: 'Random', backgroundColor: rand(), sliderColor: rand(), panelColor: rand(), borderColor: 'rgba(255,255,255,0.2)', statusColor: rand(), textColor: rand(), textMutedColor: rand(), buttonBgColor: 'rgba(255,255,255,0.08)' };
}

export const STYLE_SKINS = ['Undertale', 'Corrupted', 'Professional', 'Analog Horror', 'Cutie', 'Hologram'];