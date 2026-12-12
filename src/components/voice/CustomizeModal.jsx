import { X } from 'lucide-react';
import ColorPickerRow from './customize/ColorPickerRow';

const FONT_OPTIONS = [
  { label: 'Default', value: null },
  { label: 'Sans', value: 'Inter, system-ui, sans-serif' },
  { label: 'Orbitron', value: "'Orbitron', sans-serif" },
  { label: 'Oswald', value: "'Oswald', sans-serif" },
  { label: 'Quicksand', value: "'Quicksand', sans-serif" },
  { label: 'Tech Mono', value: "'Share Tech Mono', monospace" },
  { label: 'VT323', value: "'VT323', monospace" },
  { label: 'Silkscreen', value: "'Silkscreen', monospace" },
  { label: 'Press Start', value: "'Press Start 2P', monospace" },
];
import CustomBackgroundControls from './customize/CustomBackgroundControls';
import RecolorPresets from './customize/RecolorPresets';
import Custom5ColorBuilder from './customize/Custom5ColorBuilder';
import StyleSkins from './customize/StyleSkins';

export default function CustomizeModal({ theme, onChange, onClose }) {
  const set = (patch) => onChange({ ...theme, ...patch });

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-xl border border-white/10 bg-slate-900 shadow-2xl max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 sticky top-0 bg-slate-900">
          <h3 className="text-sm font-semibold text-white">Customize</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={16} /></button>
        </div>

        <div className="p-4 space-y-5">
          <section className="space-y-2">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">Colors</p>
            <ColorPickerRow label="Background" value={theme.backgroundColor} onChange={(v) => set({ backgroundColor: v })} />
            <ColorPickerRow label="Slider / Accent" value={theme.sliderColor} onChange={(v) => set({ sliderColor: v })} />
            <ColorPickerRow label="Text" value={theme.textColor} onChange={(v) => set({ textColor: v })} />
            <ColorPickerRow label="Button Background" value={theme.buttonBgColor} onChange={(v) => set({ buttonBgColor: v })} />
            <ColorPickerRow label="Button Outline" value={theme.borderColor} onChange={(v) => set({ borderColor: v })} />
          </section>

          <section className="space-y-2">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">Font</p>
            <div className="grid grid-cols-3 gap-2">
              {FONT_OPTIONS.map((f) => (
                <button
                  key={f.label}
                  onClick={() => set({ fontFamily: f.value })}
                  style={{ fontFamily: f.value || undefined }}
                  className={`px-2 py-2 rounded-md text-[11px] border ${theme.fontFamily === f.value ? 'bg-fuchsia-500/20 border-fuchsia-500/40 text-fuchsia-200' : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-2">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">Skin Sounds</p>
            <button
              onClick={() => set({ skinSoundMuted: !theme.skinSoundMuted })}
              className={`cutie-ear-fox w-full flex items-center justify-between px-3 py-2 rounded-md text-xs ${theme.skinSoundMuted ? 'bg-white/5 text-slate-400' : 'bg-emerald-500/20 text-emerald-300'}`}
            >
              <span>Interaction Sounds</span>
              <span>{theme.skinSoundMuted ? 'Off' : 'On'}</span>
            </button>
          </section>

          <section className="space-y-2">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">Custom Background</p>
            <CustomBackgroundControls theme={theme} onChange={set} />
          </section>

          <section className="space-y-2">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">Recolor Presets</p>
            <RecolorPresets onApply={(p) => { const { name, ...rest } = p; set({ ...rest, bgImage: null, skin: null }); }} />
          </section>

          <section className="space-y-2">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">Custom 5-Colour Builder</p>
            <Custom5ColorBuilder theme={theme} onApply={(p) => set({ ...p, bgImage: null, skin: null })} />
          </section>

          <section className="space-y-2">
            <p className="text-[10px] uppercase tracking-wide text-slate-500">Style Change</p>
            <StyleSkins activeSkin={theme.skin} onApply={(key) => set({ skin: key })} onClear={() => set({ skin: null })} />
          </section>
        </div>
      </div>
    </div>
  );
}