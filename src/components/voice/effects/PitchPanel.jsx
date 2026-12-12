import ArrowStepper from '../ArrowStepper';

export default function PitchPanel({ params, onChange }) {
  return (
    <div className="flex gap-6">
      <ArrowStepper label="Semitones" value={params.semitones} min={-12} max={12} step={1} onChange={(v) => onChange({ ...params, semitones: v })} />
      <ArrowStepper label="Cents" value={params.cents} min={-100} max={100} step={1} onChange={(v) => onChange({ ...params, cents: v })} />
    </div>
  );
}