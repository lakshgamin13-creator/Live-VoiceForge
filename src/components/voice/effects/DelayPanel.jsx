import SliderBox from '../SliderBox';

export default function DelayPanel({ params, onChange }) {
  const set = (patch) => onChange({ ...params, ...patch });
  return (
    <div className="flex flex-col gap-3 min-w-[340px]">
      <SliderBox label="Delay level per echo (dB)" value={params.levelDb} min={-30} max={1} step={0.1} decimals={2} onChange={(v) => set({ levelDb: v })} />
      <SliderBox label="Delay time (seconds)" value={params.timeSec} min={0} max={5} step={0.001} decimals={3} onChange={(v) => set({ timeSec: v })} />
      <SliderBox label="Pitch change per echo (semitones)" value={params.pitchSemitones} min={-2} max={2} step={0.001} decimals={3} onChange={(v) => set({ pitchSemitones: v })} />
      <SliderBox label="Number of echoes" value={params.echoes} min={1} max={30} step={1} decimals={0} onChange={(v) => set({ echoes: Math.round(v) })} />
    </div>
  );
}