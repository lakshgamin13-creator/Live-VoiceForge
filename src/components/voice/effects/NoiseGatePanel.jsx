import SliderBox from '../SliderBox';

export default function NoiseGatePanel({ params, onChange }) {
  const set = (patch) => onChange({ ...params, ...patch });
  return (
    <div className="space-y-4">
      <p className="text-[11px] text-slate-500 leading-relaxed">
        Cleans the raw mic signal before anything else runs, so it strips steady background
        noise / speaker-feedback bleed without chopping reverb tails, echoes, or bit crush texture.
        Also ignores short taps like typing, clapping, or snapping.
      </p>
      <div>
        <SliderBox label="Sensitivity (Threshold)" value={params.threshold} min={0} max={100} step={1} unit="%" onChange={(v) => set({ threshold: v })} />
        <p className="text-[10px] text-slate-500 mt-1">How loud you need to be before your voice gets through. If it's cutting out your normal talking, lower this.</p>
      </div>
      <div>
        <SliderBox label="Noise Reduction" value={params.reduction} min={0} max={100} step={1} unit="%" onChange={(v) => set({ reduction: v })} />
        <p className="text-[10px] text-slate-500 mt-1">How much quieter background sound gets while you're not talking. 100% = fully silent between words.</p>
      </div>
      <div>
        <SliderBox label="Attack" value={params.attackMs} min={0.5} max={50} step={0.5} decimals={1} unit="ms" onChange={(v) => set({ attackMs: v })} />
        <p className="text-[10px] text-slate-500 mt-1">How fast it opens once you start talking. Keep this low so the start of words isn't clipped off.</p>
      </div>
      <div>
        <SliderBox label="Release" value={params.releaseMs} min={20} max={500} step={5} unit="ms" onChange={(v) => set({ releaseMs: v })} />
        <p className="text-[10px] text-slate-500 mt-1">How long it stays open after you stop talking, so sentence endings don't cut off choppily.</p>
      </div>
      <div>
        <SliderBox label="Transient Reject" value={params.holdMs} min={0} max={150} step={5} unit="ms" onChange={(v) => set({ holdMs: v })} />
        <p className="text-[10px] text-slate-500 mt-1">Ignores sounds shorter than this, like a keyboard click, clap, or finger snap — only sustained speech opens the gate.</p>
      </div>
    </div>
  );
}