import Knob from '../Knob';
import DbFader from './DbFader';

const WAVES = [
  { v: 'sine', l: 'Sine' }, { v: 'square', l: 'Sqr' }, { v: 'triangle', l: 'Tri' },
  { v: 'ramp_up', l: 'Rmp+' }, { v: 'ramp_down', l: 'Rmp-' }, { v: 'random', l: 'Rnd' },
];
const FILTER_TYPES = [
  { v: 'lowpass', l: 'LP' }, { v: 'highpass', l: 'HP' }, { v: 'bandpass', l: 'BP' }, { v: 'comb', l: 'Comb' },
];

function Toggle({ value, onClick, activeLabel, inactiveLabel }) {
  return (
    <button
      onClick={onClick}
      className={`text-[10px] px-2 py-1 rounded ${value ? 'bg-fuchsia-500/30 text-fuchsia-200' : 'bg-white/5 text-slate-500'}`}
    >
      {value ? activeLabel : inactiveLabel}
    </button>
  );
}

function SegButtons({ options, value, onChange }) {
  return (
    <div className="flex gap-1">
      {options.map((o) => (
        <button
          key={o.v} onClick={() => onChange(o.v)}
          className={`text-[10px] px-2 py-1 rounded ${value === o.v ? 'bg-amber-500/30 text-amber-200' : 'bg-white/5 text-slate-500'}`}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}

function ModRow({ label, depth, lfo, onDepth, onLfo }) {
  return (
    <div className="flex items-center gap-2">
      <Knob label={label} value={depth} min={0} max={100} unit="%" size={40} color="#fbbf24" onChange={onDepth} />
      <div className="flex flex-col gap-1">
        {['A', 'B'].map((l) => (
          <button
            key={l} onClick={() => onLfo(l)}
            className={`text-[9px] w-5 h-5 rounded ${lfo === l ? 'bg-amber-500/40 text-amber-100' : 'bg-white/5 text-slate-500'}`}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function BitCrushPanel({ params, onChange }) {
  const set = (patch) => onChange({ ...params, ...patch });

  return (
    <div className="flex flex-col gap-4">
      {/* Drive */}
      <div>
        <span className="text-[10px] uppercase tracking-wide text-slate-500">Drive</span>
        <div className="flex items-center gap-5 flex-wrap mt-1.5">
          <Knob label="Drive" value={params.drive} min={0} max={100} unit="%" color="#e879f9" onChange={(v) => set({ drive: v })} />
          <Knob label="Character" value={params.character} min={0} max={100} unit="%" color="#e879f9" onChange={(v) => set({ character: v })} />
        </div>
      </div>

      {/* Crush */}
      <div className="pt-3 border-t border-white/10">
        <span className="text-[10px] uppercase tracking-wide text-slate-500">Crush</span>
        <div className="flex items-center gap-5 flex-wrap mt-1.5">
          <Knob label="Crush" value={params.crush} min={0} max={100} unit="%" color="#e879f9" onChange={(v) => set({ crush: v })} />
          <Knob label="Dither" value={params.dither} min={0} max={100} unit="%" color="#e879f9" onChange={(v) => set({ dither: v })} />
        </div>
      </div>

      {/* Downsampling */}
      <div className="pt-3 border-t border-white/10">
        <span className="text-[10px] uppercase tracking-wide text-slate-500">Downsampling</span>
        <div className="flex items-center gap-5 flex-wrap mt-1.5">
          <Knob label="Downsample" value={params.downsample} min={0} max={100} unit="%" color="#e879f9" onChange={(v) => set({ downsample: v })} />
          <Knob label="Jitter" value={params.jitter} min={0} max={100} unit="%" color="#e879f9" onChange={(v) => set({ jitter: v })} />
        </div>
      </div>

      {/* Filter */}
      <div className="pt-3 border-t border-white/10">
        <span className="text-[10px] uppercase tracking-wide text-slate-500">Filter</span>
        <div className="flex items-center gap-4 flex-wrap mt-1.5">
          <Toggle value={params.filterOn} onClick={() => set({ filterOn: !params.filterOn })} activeLabel="On" inactiveLabel="Off" />
          <SegButtons options={FILTER_TYPES} value={params.filterType} onChange={(v) => set({ filterType: v })} />
          <Knob label="Freq" value={params.filterFreq} min={20} max={20000} step={10} unit="Hz" color="#f472b6" onChange={(v) => set({ filterFreq: v })} />
          <Knob label="Res" value={params.filterRes} min={0.5} max={20} step={0.1} color="#f472b6" onChange={(v) => set({ filterRes: v })} />
          <div className="flex flex-col gap-1">
            <span className="text-[9px] text-slate-500">Position</span>
            <div className="flex gap-1">
              <button onClick={() => set({ filterPos: 'pre' })} className={`text-[10px] px-2 py-1 rounded ${params.filterPos === 'pre' ? 'bg-fuchsia-500/30 text-fuchsia-200' : 'bg-white/5 text-slate-500'}`}>Pre</button>
              <button onClick={() => set({ filterPos: 'post' })} className={`text-[10px] px-2 py-1 rounded ${params.filterPos === 'post' ? 'bg-fuchsia-500/30 text-fuchsia-200' : 'bg-white/5 text-slate-500'}`}>Post</button>
            </div>
          </div>
        </div>
      </div>

      {/* Modulation */}
      <div className="pt-3 border-t border-white/10">
        <span className="text-[10px] uppercase tracking-wide text-amber-400">Modulation</span>
        <div className="flex items-center gap-6 flex-wrap mt-2">
          {['A', 'B'].map((l) => (
            <div key={l} className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400">LFO {l}</span>
              <Knob
                label="Rate" value={params[`lfo${l}Rate`]} min={0.01} max={20} step={0.1} unit="Hz" size={40} color="#fbbf24"
                onChange={(v) => set({ [`lfo${l}Rate`]: v })}
              />
              <SegButtons options={WAVES} value={params[`lfo${l}Wave`]} onChange={(v) => set({ [`lfo${l}Wave`]: v })} />
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4 flex-wrap mt-3">
          <ModRow label="Drive" depth={params.modDriveDepth} lfo={params.modDriveLFO} onDepth={(v) => set({ modDriveDepth: v })} onLfo={(v) => set({ modDriveLFO: v })} />
          <ModRow label="Crush" depth={params.modCrushDepth} lfo={params.modCrushLFO} onDepth={(v) => set({ modCrushDepth: v })} onLfo={(v) => set({ modCrushLFO: v })} />
          <ModRow label="Downsmp" depth={params.modDownsampleDepth} lfo={params.modDownsampleLFO} onDepth={(v) => set({ modDownsampleDepth: v })} onLfo={(v) => set({ modDownsampleLFO: v })} />
          <ModRow label="Filt Freq" depth={params.modFilterFreqDepth} lfo={params.modFilterFreqLFO} onDepth={(v) => set({ modFilterFreqDepth: v })} onLfo={(v) => set({ modFilterFreqLFO: v })} />
          <ModRow label="Filt Res" depth={params.modFilterResDepth} lfo={params.modFilterResLFO} onDepth={(v) => set({ modFilterResDepth: v })} onLfo={(v) => set({ modFilterResLFO: v })} />
        </div>
      </div>

      {/* Compressor */}
      <div className="pt-3 border-t border-white/10">
        <span className="text-[10px] uppercase tracking-wide text-slate-500">Compressor</span>
        <div className="flex items-center gap-4 flex-wrap mt-1.5">
          <Toggle value={params.compOn} onClick={() => set({ compOn: !params.compOn })} activeLabel="On" inactiveLabel="Off" />
          <Knob label="Amount" value={params.compAmount} min={0} max={100} unit="%" color="#f472b6" onChange={(v) => set({ compAmount: v })} />
          <Toggle value={params.compPhat} onClick={() => set({ compPhat: !params.compPhat })} activeLabel="Phat" inactiveLabel="Normal" />
        </div>
      </div>

      {/* Mix & Output */}
      <div className="pt-3 border-t border-white/10">
        <span className="text-[10px] uppercase tracking-wide text-slate-500">Mix & Output</span>
        <div className="flex items-end gap-5 mt-1.5">
          <div className="flex flex-col items-center gap-1">
            <Toggle value={params.dryOn} onClick={() => set({ dryOn: !params.dryOn })} activeLabel="On" inactiveLabel="Off" />
            <DbFader label="Dry" value={params.dryDb} onChange={(v) => set({ dryDb: v })} />
          </div>
          <div className="flex flex-col items-center gap-1">
            <Toggle value={params.wetOn} onClick={() => set({ wetOn: !params.wetOn })} activeLabel="On" inactiveLabel="Off" />
            <DbFader label="Wet" value={params.wetDb} onChange={(v) => set({ wetDb: v })} />
          </div>
        </div>
      </div>
    </div>
  );
}