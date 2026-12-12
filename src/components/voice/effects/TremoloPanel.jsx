const WAVES = ['sine', 'square', 'triangle'];

export default function TremoloPanel({ params, onChange }) {
  const set = (patch) => onChange({ ...params, ...patch });
  return (
    <div className="flex flex-wrap gap-6">
      <label className="flex flex-col gap-1 text-xs text-slate-400">
        Rate (Hz)
        <input
          type="number" step={0.1} value={params.rate}
          onChange={(e) => set({ rate: parseFloat(e.target.value || '0') })}
          className="w-28 bg-slate-900 border border-white/10 rounded px-2 py-1 text-white outline-none"
        />
      </label>
      <label className="flex flex-col gap-1 text-xs text-slate-400">
        Depth (%)
        <input
          type="number" step={1} min={0} max={100} value={params.depth}
          onChange={(e) => set({ depth: parseFloat(e.target.value || '0') })}
          className="w-28 bg-slate-900 border border-white/10 rounded px-2 py-1 text-white outline-none"
        />
      </label>
      <label className="flex flex-col gap-1 text-xs text-slate-400">
        Wave
        <select
          value={params.wave}
          onChange={(e) => set({ wave: e.target.value })}
          className="w-28 bg-slate-900 border border-white/10 rounded px-2 py-1 text-white outline-none"
        >
          {WAVES.map((w) => <option key={w} value={w}>{w}</option>)}
        </select>
      </label>
    </div>
  );
}