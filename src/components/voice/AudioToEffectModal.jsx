import { X, Wand2 } from 'lucide-react';
import AudioToEffectPanel from './AudioToEffectPanel';

export default function AudioToEffectModal({ channels, masterVolume, getEngine, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-xl border border-white/10 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2"><Wand2 size={15} /> Audio-To-Effect</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={16} /></button>
        </div>
        <div className="p-4">
          <AudioToEffectPanel channels={channels} masterVolume={masterVolume} getEngine={getEngine} />
        </div>
      </div>
    </div>
  );
}