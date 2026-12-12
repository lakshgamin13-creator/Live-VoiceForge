import { Shuffle } from 'lucide-react';
import { RECOLOR_PRESETS, randomPreset } from '@/lib/theme/themePresets';

export default function RecolorPresets({ onApply }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {RECOLOR_PRESETS.map((preset) => (
        <button
          key={preset.name}
          onClick={() => onApply(preset)}
          className="cutie-ear-bear flex items-center gap-2 px-3 py-2 rounded-md bg-white/5 hover:bg-white/10 text-xs text-slate-200"
        >
          <span className="flex -space-x-1">
            <span className="w-3 h-3 rounded-full border border-white/20" style={{ background: preset.backgroundColor }} />
            <span className="w-3 h-3 rounded-full border border-white/20" style={{ background: preset.panelColor }} />
            <span className="w-3 h-3 rounded-full border border-white/20" style={{ background: preset.sliderColor }} />
            <span className="w-3 h-3 rounded-full border border-white/20" style={{ background: preset.textColor }} />
            <span className="w-3 h-3 rounded-full border border-white/20" style={{ background: preset.statusColor }} />
          </span>
          {preset.name}
        </button>
      ))}
      <button
        onClick={() => onApply(randomPreset())}
        className="cutie-ear-bear flex items-center gap-2 px-3 py-2 rounded-md bg-white/5 hover:bg-white/10 text-xs text-slate-200"
      >
        <Shuffle size={14} /> Random
      </button>
    </div>
  );
}