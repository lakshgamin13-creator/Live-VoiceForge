import { X } from 'lucide-react';

const TYPES = [
  { type: 'noisegate', label: 'Voice Isolation' },
  { type: 'rnnoise', label: 'RNNoise Denoiser', subtitle: 'AI neural-network noise removal that cleans your voice even while you speak (~10 ms delay).' },
  { type: 'bitcrush', label: 'Bit Crush' },
  { type: 'delay', label: 'Delay' },
  { type: 'pitch', label: 'Pitch' },
  { type: 'formant', label: 'Formant Shift', subtitle: 'Moves the voice\'s formants up or down to make the body sound bigger or smaller — the key to a "big cyborg" voice. Pair with Pitch.' },
  { type: 'echo', label: 'Echo' },
  { type: 'reverb', label: 'Reverb' },
  { type: 'eq', label: 'EQ' },
  {
    type: 'eq',
    label: 'Mic Warmth Fix (De-thin)',
    subtitle: 'Cheap/small mic capsules often make a voice sound thin, nasal, or higher-pitched than it really is — this adds bass back and tames the harsh mids/highs.',
    overrides: { lowGainDb: 7, lowFreq: 180, midGainDb: -3, midFreq: 3200, midQ: 1.3, highGainDb: -3, highFreq: 8000 },
  },
  { type: 'static', label: 'Static' },
  { type: 'musicbed', label: 'Music Bed', subtitle: 'Play a background track under your voice — constant, or only while you speak.' },
  { type: 'ringmod', label: 'Ring Modulator' },
  { type: 'tremolo', label: 'Tremolo' },
];

export default function AddEffectMenu({ onAdd, onImportPlugin, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-xl border border-white/10 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <h3 className="text-sm font-semibold text-white">Add Effect</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={16} /></button>
        </div>
        <div className="p-2 max-h-[70vh] overflow-y-auto">
          {TYPES.map((t, i) => (
            <button
              key={`${t.type}-${i}`}
              onClick={() => onAdd(t.type, t.overrides)}
              className="cutie-ear-fox w-full text-left px-3 py-2.5 rounded-md text-sm text-slate-200 hover:bg-fuchsia-500/10"
            >
              <span className="block">{t.label}</span>
              {t.subtitle && <span className="block text-[10px] text-slate-500 mt-0.5 font-normal">{t.subtitle}</span>}
            </button>
          ))}
          <div className="h-px bg-white/10 my-1" />
          <button
            onClick={onImportPlugin}
            className="cutie-ear-fox w-full text-left px-3 py-2.5 rounded-md text-sm text-fuchsia-300 hover:bg-fuchsia-500/10"
          >
            <span className="block">Import Plugin (WAM)…</span>
            <span className="block text-[10px] text-slate-500 mt-0.5 font-normal">Load a WebAudioModule / AudioWorklet plugin from a URL.</span>
          </button>
        </div>
      </div>
    </div>
  );
}