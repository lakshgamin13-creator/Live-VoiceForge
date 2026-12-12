import Knob from '../Knob';

export default function EQPanel({ params, onChange }) {
  const set = (patch) => onChange({ ...params, ...patch });

  return (
    <div className="flex items-center gap-6 flex-wrap">
      <div className="flex flex-col items-center gap-1">
        <span className="text-[10px] uppercase tracking-wide text-slate-500">Low</span>
        <Knob label="Gain" value={params.lowGainDb} min={-15} max={15} step={0.5} unit="dB" color="#f472b6" onChange={(v) => set({ lowGainDb: v })} />
        <Knob label="Freq" value={params.lowFreq} min={40} max={500} step={5} unit="Hz" size={40} color="#f472b6" onChange={(v) => set({ lowFreq: v })} />
      </div>
      <div className="flex flex-col items-center gap-1">
        <span className="text-[10px] uppercase tracking-wide text-slate-500">Mid</span>
        <Knob label="Gain" value={params.midGainDb} min={-15} max={15} step={0.5} unit="dB" color="#e879f9" onChange={(v) => set({ midGainDb: v })} />
        <Knob label="Freq" value={params.midFreq} min={200} max={6000} step={10} unit="Hz" size={40} color="#e879f9" onChange={(v) => set({ midFreq: v })} />
        <Knob label="Q" value={params.midQ} min={0.3} max={10} step={0.1} size={36} color="#e879f9" onChange={(v) => set({ midQ: v })} />
      </div>
      <div className="flex flex-col items-center gap-1">
        <span className="text-[10px] uppercase tracking-wide text-slate-500">High</span>
        <Knob label="Gain" value={params.highGainDb} min={-15} max={15} step={0.5} unit="dB" color="#60a5fa" onChange={(v) => set({ highGainDb: v })} />
        <Knob label="Freq" value={params.highFreq} min={1500} max={16000} step={50} unit="Hz" size={40} color="#60a5fa" onChange={(v) => set({ highFreq: v })} />
      </div>
    </div>
  );
}