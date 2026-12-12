import { Check } from 'lucide-react';
import { SKIN_DEFS } from '@/lib/theme/skinPresets';

export default function StyleSkins({ activeSkin, onApply, onClear }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <button
        onClick={onClear}
        className={`cutie-ear-cat flex items-center justify-between px-3 py-2 rounded-md text-xs ${!activeSkin ? 'bg-fuchsia-500/20 text-fuchsia-200' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}
      >
        Default UI
        {!activeSkin && <Check size={14} />}
      </button>
      {SKIN_DEFS.map((skin) => (
        <button
          key={skin.key}
          onClick={() => onApply(skin.key)}
          className={`cutie-ear-cat flex items-center justify-between px-3 py-2 rounded-md text-xs ${activeSkin === skin.key ? 'bg-fuchsia-500/20 text-fuchsia-200' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}
        >
          <span className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full border border-white/20" style={{ background: skin.colors.accent }} />
            {skin.name}
          </span>
          {activeSkin === skin.key && <Check size={14} />}
        </button>
      ))}
    </div>
  );
}