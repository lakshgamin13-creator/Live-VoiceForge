import { Upload, X } from 'lucide-react';

export default function CustomBackgroundControls({ theme, onChange }) {
  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onChange({ bgImage: URL.createObjectURL(file) });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-xs px-3 py-2 rounded-md bg-white/5 hover:bg-white/10 text-slate-200 cursor-pointer">
          <Upload size={14} /> Import Image
          <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
        </label>
        {theme.bgImage && (
          <button onClick={() => onChange({ bgImage: null })} className="flex items-center gap-1 text-xs text-slate-500 hover:text-red-400">
            <X size={14} /> Remove
          </button>
        )}
      </div>
      <label className="flex items-center gap-3 text-xs text-slate-400">
        Brightness
        <input
          type="range" min={20} max={200} value={theme.bgBrightness}
          onChange={(e) => onChange({ bgBrightness: parseInt(e.target.value, 10) })}
          className="flex-1 accent-[var(--accent-slider)]"
        />
        <span className="w-10 text-right tabular-nums">{theme.bgBrightness}%</span>
      </label>
      <label className="flex items-center gap-3 text-xs text-slate-400">
        Transparency
        <input
          type="range" min={0} max={100} value={theme.bgOpacity}
          onChange={(e) => onChange({ bgOpacity: parseInt(e.target.value, 10) })}
          className="flex-1 accent-[var(--accent-slider)]"
        />
        <span className="w-10 text-right tabular-nums">{theme.bgOpacity}%</span>
      </label>
    </div>
  );
}