import SliderBox from '../SliderBox';

export default function FormantPanel({ params, onChange }) {
  const set = (patch) => onChange({ ...params, ...patch });
  return (
    <div className="space-y-4">
      <p className="text-[11px] text-slate-500 leading-relaxed">
        Shifts the vocal formants — the resonances that give a voice its body — without
        changing pitch. Lower makes the body sound bigger and heavier; higher makes it
        smaller and thinner. Pair it with Pitch for a full voice change.
      </p>
      <div>
        <SliderBox label="Shift" value={params.shift} min={-12} max={12} step={0.5} decimals={1} unit=" st" onChange={(v) => set({ shift: v })} />
        <p className="text-[10px] text-slate-500 mt-1">Negative = bigger body, positive = smaller. −5 to −7 is a good "heavy cyborg" range.</p>
      </div>
      <div>
        <SliderBox label="Mix" value={params.mix} min={0} max={100} step={1} unit="%" onChange={(v) => set({ mix: v })} />
        <p className="text-[10px] text-slate-500 mt-1">Blends the shifted formants with your dry voice. 100% = fully reshaped.</p>
      </div>
      <div>
        <SliderBox label="Resonance (Q)" value={params.resonance} min={0.5} max={8} step={0.1} decimals={1} onChange={(v) => set({ resonance: v })} />
        <p className="text-[10px] text-slate-500 mt-1">How sharp the formant peaks are. Low = smooth and natural; high = more nasal/robotic.</p>
      </div>
    </div>
  );
}