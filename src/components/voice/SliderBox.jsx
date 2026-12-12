import { useState } from 'react';

// Reusable slider + editable value box, with optional dB "-inf" display below a floor value.
export default function SliderBox({ label, value, min, max, step = 1, decimals = 0, unit = '', onChange, dbInf = false, disabled = false }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const display = () => {
    if (dbInf && value <= -47.5) return '-inf';
    return value.toFixed(decimals);
  };

  const commit = () => {
    let v = parseFloat(draft);
    if (Number.isNaN(v)) { setEditing(false); return; }
    v = Math.min(max, Math.max(min, v));
    onChange(v);
    setEditing(false);
  };

  return (
    <div className={`flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 ${disabled ? 'opacity-40' : ''}`}>
      <span className="text-xs text-slate-400 sm:w-48 shrink-0">{label}</span>
      <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
        <input
          type="range" min={min} max={max} step={step} value={value} disabled={disabled}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="flex-1 min-w-0 accent-[var(--accent-slider)]"
        />
        {editing ? (
          <input
            autoFocus type="text" value={draft} disabled={disabled}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => e.key === 'Enter' && commit()}
            className="w-20 shrink-0 text-center text-xs bg-slate-900 border border-fuchsia-400/40 rounded px-1 py-1 outline-none text-white"
          />
        ) : (
          <button
            disabled={disabled}
            onClick={() => { setDraft(display()); setEditing(true); }}
            className="w-20 shrink-0 text-center text-xs bg-slate-900/70 border border-white/10 rounded px-1 py-1 text-slate-200 tabular-nums"
          >
            {display()}{unit}
          </button>
        )}
      </div>
    </div>
  );
}