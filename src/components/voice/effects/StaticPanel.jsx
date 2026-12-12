import SliderBox from '../SliderBox';

export default function StaticPanel({ params, onChange }) {
  const set = (patch) => onChange({ ...params, ...patch });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <span className="text-[10px] uppercase tracking-wide text-slate-500">Mode</span>
        <button
          onClick={() => set({ mode: 'constant' })}
          className={`text-[10px] px-2 py-1 rounded ${params.mode === 'constant' ? 'bg-fuchsia-500/30 text-fuchsia-200' : 'bg-white/5 text-slate-500'}`}
        >
          Constant
        </button>
        <button
          onClick={() => set({ mode: 'activated' })}
          className={`text-[10px] px-2 py-1 rounded ${params.mode === 'activated' ? 'bg-fuchsia-500/30 text-fuchsia-200' : 'bg-white/5 text-slate-500'}`}
        >
          Noise Activated
        </button>
      </div>
      <SliderBox label="Level (%)" value={params.level} min={0} max={100} step={1} onChange={(v) => set({ level: v })} />
      {params.mode === 'activated' && (
        <p className="text-[10px] text-slate-500">Static only plays while your voice is active.</p>
      )}
    </div>
  );
}