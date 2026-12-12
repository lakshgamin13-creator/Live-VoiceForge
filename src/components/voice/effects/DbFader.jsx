import { useState } from 'react';

// Vertical dB fader with an editable value box (used for Krush Dry/Wet). Below -47.5dB shows "-inf".
export default function DbFader({ label, value, onChange }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const display = value <= -47.5 ? '-inf' : value.toFixed(1);

  const commit = () => {
    const raw = draft.trim().toLowerCase();
    if (raw === '-inf') { onChange(-60); setEditing(false); return; }
    const v = parseFloat(raw);
    if (!Number.isNaN(v)) onChange(Math.min(18, Math.max(-60, v)));
    setEditing(false);
  };

  return (
    <div className="flex flex-col items-center gap-1">
      {editing ? (
        <input
          autoFocus type="text" value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
          className="w-14 text-center text-[11px] bg-slate-800 border border-fuchsia-400/40 rounded px-1 py-0.5 text-white outline-none"
        />
      ) : (
        <button
          onClick={() => { setDraft(display); setEditing(true); }}
          className="w-14 text-center text-[11px] bg-slate-900 border border-white/10 rounded px-1 py-0.5 text-slate-200"
        >
          {display}
        </button>
      )}
      <input
        type="range" min={-60} max={18} step={0.1} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-20 accent-[var(--accent-slider)]" style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
      />
      <span className="text-[10px] text-slate-400">{label}</span>
    </div>
  );
}