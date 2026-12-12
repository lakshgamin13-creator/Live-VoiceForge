import { ChevronUp, ChevronDown } from 'lucide-react';

// Editable value box with up/down step arrows, used for Pitch semitones/cents.
export default function ArrowStepper({ label, value, min, max, step = 1, onChange }) {
  const clamp = (v) => Math.min(max, Math.max(min, v));
  return (
    <div className="flex flex-col gap-1 items-center">
      <span className="text-[10px] uppercase tracking-wide text-slate-400">{label}</span>
      <div className="flex items-center gap-1">
        <input
          type="number" value={value}
          onChange={(e) => onChange(clamp(parseFloat(e.target.value || '0')))}
          className="w-16 text-center text-sm bg-slate-900 border border-white/10 rounded px-1 py-1 outline-none text-white"
        />
        <div className="flex flex-col">
          <button onClick={() => onChange(clamp(value + step))} className="text-slate-400 hover:text-white"><ChevronUp size={14} /></button>
          <button onClick={() => onChange(clamp(value - step))} className="text-slate-400 hover:text-white"><ChevronDown size={14} /></button>
        </div>
      </div>
    </div>
  );
}