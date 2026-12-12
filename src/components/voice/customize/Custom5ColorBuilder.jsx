import { useState } from 'react';
import ColorPickerRow from './ColorPickerRow';

// Pick the 5 core colours; the rest (border, muted text, button bg) are derived
// from the accent so the result is cohesive with one click.
const FIELDS = [
  { key: 'backgroundColor', label: 'Background' },
  { key: 'sliderColor', label: 'Accent / Slider' },
  { key: 'panelColor', label: 'Panel' },
  { key: 'textColor', label: 'Text' },
  { key: 'statusColor', label: 'Status' },
];

// Append a 2-digit hex alpha to a #rrggbb colour.
function withAlpha(hex, alpha) {
  if (!hex || hex.length !== 7) return hex;
  return hex + alpha;
}

export default function Custom5ColorBuilder({ theme, onApply }) {
  const [colors, setColors] = useState(() => ({
    backgroundColor: theme.backgroundColor,
    sliderColor: theme.sliderColor,
    panelColor: theme.panelColor,
    textColor: theme.textColor,
    statusColor: theme.statusColor,
  }));

  const set = (k, v) => setColors((c) => ({ ...c, [k]: v }));

  const apply = () => {
    const accent = colors.sliderColor;
    onApply({
      backgroundColor: colors.backgroundColor,
      sliderColor: accent,
      panelColor: colors.panelColor,
      textColor: colors.textColor,
      statusColor: colors.statusColor,
      borderColor: withAlpha(accent, '40'),       // ~25% accent
      textMutedColor: colors.textColor,
      buttonBgColor: withAlpha(accent, '1a'),      // ~10% accent
    });
  };

  return (
    <div className="rounded-md border border-white/10 bg-white/5 p-3 space-y-2">
      {FIELDS.map((f) => (
        <ColorPickerRow key={f.key} label={f.label} value={colors[f.key]} onChange={(v) => set(f.key, v)} />
      ))}
      <button
        onClick={apply}
        className="cutie-ear-fox w-full px-3 py-2 rounded-md text-xs bg-fuchsia-500/10 border border-fuchsia-500/30 text-fuchsia-300 hover:bg-fuchsia-500/20"
      >
        Apply Custom Colours
      </button>
    </div>
  );
}