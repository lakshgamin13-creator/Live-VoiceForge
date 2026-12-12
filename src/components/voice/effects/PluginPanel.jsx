// Generic panel for imported WAM / AudioWorklet plugins. Parameters are auto-
// discovered from the plugin's AudioParam descriptors at import time and stored
// on the effect; this panel just renders a slider per descriptor and writes the
// value back into params.values, which the engine applies to the live AudioParam.
export default function PluginPanel({ params, onChange }) {
  const { url, descriptors = [], values = {} } = params;
  const setVal = (name, v) => onChange({ ...params, values: { ...values, [name]: v } });

  if (!descriptors || descriptors.length === 0) {
    return (
      <p className="text-xs text-slate-500">
        No exposed AudioParams — this plugin still processes audio when the mic is on.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-[10px] text-slate-500 truncate" title={url}>{url}</p>
      <div className="space-y-2">
        {descriptors.map((d) => {
          const val = values[d.name] ?? d.default;
          const span = (d.max - d.min) || 1;
          const step = span / 1000;
          return (
            <div key={d.name} className="flex items-center gap-3">
              <span className="text-xs text-slate-400 w-32 shrink-0 truncate" title={d.name}>{d.name}</span>
              <input
                type="range" min={d.min} max={d.max} step={step} value={val}
                onChange={(e) => setVal(d.name, parseFloat(e.target.value))}
                className="flex-1 accent-[var(--accent-slider)]"
              />
              <span className="w-16 text-right text-[11px] text-slate-300 tabular-nums">{val.toFixed(2)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}