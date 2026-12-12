export default function EchoPanel({ params, onChange }) {
  const set = (patch) => onChange({ ...params, ...patch });
  return (
    <div className="flex gap-6">
      <label className="flex flex-col gap-1 text-xs text-slate-400">
        Delay time (seconds)
        <input
          type="number" step={0.01} value={params.timeSec}
          onChange={(e) => set({ timeSec: parseFloat(e.target.value || '0') })}
          className="w-28 bg-slate-900 border border-white/10 rounded px-2 py-1 text-white outline-none"
        />
      </label>
      <label className="flex flex-col gap-1 text-xs text-slate-400">
        Decay factor
        <input
          type="number" step={0.01} value={params.decay}
          onChange={(e) => set({ decay: parseFloat(e.target.value || '0') })}
          className="w-28 bg-slate-900 border border-white/10 rounded px-2 py-1 text-white outline-none"
        />
      </label>
    </div>
  );
}