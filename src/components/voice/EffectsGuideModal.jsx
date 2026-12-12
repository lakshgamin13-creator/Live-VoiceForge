import { useState } from 'react';
import { X, ChevronLeft } from 'lucide-react';
import { EFFECTS_GUIDE } from '@/lib/audio/effectsGuide';

export default function EffectsGuideModal({ onClose }) {
  const [selected, setSelected] = useState(null);
  const effect = EFFECTS_GUIDE.find((e) => e.type === selected);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-xl border border-white/10 bg-slate-900 shadow-2xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            {effect && (
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-white">
                <ChevronLeft size={16} />
              </button>
            )}
            <h3 className="text-sm font-semibold text-white">{effect ? effect.label : 'Effects Guide'}</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={16} /></button>
        </div>

        <div className="p-4 overflow-y-auto">
          {!effect ? (
            <div className="space-y-1">
              <p className="text-xs text-slate-500 mb-3">Pick an effect to see what each of its settings actually does, in plain language.</p>
              {EFFECTS_GUIDE.map((e) => (
                <button
                  key={e.type}
                  onClick={() => setSelected(e.type)}
                  className="cutie-ear-fox w-full text-left px-3 py-2.5 rounded-md text-sm text-slate-200 hover:bg-fuchsia-500/10"
                >
                  <span className="block font-medium">{e.label}</span>
                  <span className="block text-[11px] text-slate-500 mt-0.5">{e.summary}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">{effect.summary}</p>
              {effect.steps ? (
                <ol className="space-y-3 list-decimal list-inside marker:text-fuchsia-400">
                  {effect.steps.map((s, i) => (
                    <li key={i} className="pl-1">
                      <p className="text-sm text-fuchsia-300 font-medium">{s.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{s.desc}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                effect.params.map((p) => (
                  <div key={p.name}>
                    <p className="text-sm text-fuchsia-300 font-medium">{p.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{p.desc}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}