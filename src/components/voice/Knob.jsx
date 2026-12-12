import { useCallback, useState } from 'react';

// Draggable circular knob with click-to-type value, styled after plugin-style rotary controls.
export default function Knob({ label, value, min, max, step = 1, onChange, unit = '', color = '#e879f9', size = 52 }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const handlePointerDown = useCallback((e) => {
    e.preventDefault();
    const startY = e.clientY;
    const startVal = value;
    const range = max - min;
    const onMove = (ev) => {
      const delta = startY - ev.clientY;
      let next = startVal + (delta / 150) * range;
      next = Math.round(next / step) * step;
      next = Math.min(max, Math.max(min, next));
      onChange(next);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }, [value, min, max, step, onChange]);

  const commit = () => {
    const v = parseFloat(draft);
    if (!Number.isNaN(v)) onChange(Math.min(max, Math.max(min, v)));
    setEditing(false);
  };

  const pct = (value - min) / (max - min);
  const angle = -135 + pct * 270;

  return (
    <div className="flex flex-col items-center gap-1 select-none w-16">
      <div
        onPointerDown={handlePointerDown}
        className="knob-dial rounded-full bg-slate-900 border-2 cursor-ns-resize relative flex items-center justify-center"
        style={{ width: size, height: size, borderColor: color, boxShadow: `0 0 10px ${color}55` }}
      >
        <div
          className="absolute w-0.5 h-1/2 top-1 rounded-full"
          style={{ background: color, transform: `rotate(${angle}deg)`, transformOrigin: '50% 100%' }}
        />
      </div>
      <span className="text-[10px] uppercase tracking-wide text-slate-400">{label}</span>
      {editing ? (
        <input
          autoFocus type="text" value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
          className="w-12 text-center text-[11px] bg-slate-800 border border-white/20 rounded outline-none text-white"
        />
      ) : (
        <span
          onClick={() => { setDraft(String(Math.round(value * 10) / 10)); setEditing(true); }}
          className="text-[11px] text-slate-200 tabular-nums cursor-text hover:text-white"
        >
          {Math.round(value * 10) / 10}{unit}
        </span>
      )}
    </div>
  );
}