import SliderBox from '../SliderBox';

export default function ReverbPanel({ params, onChange }) {
  const set = (patch) => onChange({ ...params, ...patch });
  return (
    <div className="flex flex-col gap-3 min-w-[340px]">
      <SliderBox label="Room Size (%)" value={params.roomSize} min={0} max={100} step={1} onChange={(v) => set({ roomSize: v })} />
      <SliderBox label="Pre-delay (ms)" value={params.preDelay} min={0} max={200} step={1} onChange={(v) => set({ preDelay: v })} />
      <SliderBox label="Reverberance (%)" value={params.reverberance} min={0} max={100} step={1} onChange={(v) => set({ reverberance: v })} />
      <SliderBox label="Damping (%)" value={params.damping} min={0} max={100} step={1} onChange={(v) => set({ damping: v })} />
      <SliderBox label="Tone Low (%)" value={params.toneLow} min={0} max={100} step={1} onChange={(v) => set({ toneLow: v })} />
      <SliderBox label="Tone High (%)" value={params.toneHigh} min={0} max={100} step={1} onChange={(v) => set({ toneHigh: v })} />
      <SliderBox label="Wet Gain (dB)" value={params.wetGainDb} min={-20} max={10} step={0.1} decimals={1} onChange={(v) => set({ wetGainDb: v })} />
      <SliderBox label="Dry Gain (dB)" value={params.dryGainDb} min={-20} max={10} step={0.1} decimals={1} onChange={(v) => set({ dryGainDb: v })} />
      <SliderBox label="Stereo Width (%)" value={params.stereoWidth} min={0} max={100} step={1} onChange={(v) => set({ stereoWidth: v })} />
      <label className="flex items-center gap-2 text-xs text-slate-400">
        <input type="checkbox" checked={params.wetOnly} onChange={(e) => set({ wetOnly: e.target.checked })} />
        Wet Only
      </label>
    </div>
  );
}