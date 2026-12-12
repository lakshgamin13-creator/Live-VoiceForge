export default function ToggleTag({ enabled, onToggle, label, color }) {
  return (
    <button onClick={onToggle} className="flex flex-col items-center gap-1 w-14">
      <span className="text-[10px] uppercase text-slate-400">{label}</span>
      <span className="w-8 h-4 rounded-full relative" style={{ background: enabled ? color : '#475569' }}>
        <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${enabled ? 'left-4' : 'left-0.5'}`} />
      </span>
    </button>
  );
}