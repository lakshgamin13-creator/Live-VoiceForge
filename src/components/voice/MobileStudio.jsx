import { useEffect, useState } from 'react';
import { Plus, Smartphone, Sparkles, Palette, BookOpen, Settings, X, Trash2, Volume2, HelpCircle } from 'lucide-react';
import EffectsRack from './EffectsRack';
import AudioToEffectPanel from './AudioToEffectPanel';

function ActionButton({ icon: Icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 text-xs font-medium"
    >
      <Icon size={15} className="text-fuchsia-400 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );
}

// Mobile/tablet-only layout: the live mic chain isn't usable on phones or tablets,
// so users build channels + effects and apply them to recorded or uploaded audio.
export default function MobileStudio({
  channels, selectedId, onSelect, selectedChannel,
  onAddEffectClick, onRemoveEffect, onToggleEffect, onUpdateEffectParams, onReorderEffects,
  keybinds, masterVolume, onMasterVolume, getEngine,
  onOpenPresets, onOpenCustomize, onOpenEffectsGuide, onOpenGuide,
  onAddChannel, onRemoveChannel, onClearEffects,
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [uiScale, setUiScale] = useState(() => {
    try { return parseFloat(localStorage.getItem('vf_mobile_ui_scale')) || 1; } catch { return 1; }
  });
  const channel = selectedChannel || channels[0] || null;

  useEffect(() => {
    try { localStorage.setItem('vf_mobile_ui_scale', String(uiScale)); } catch {}
  }, [uiScale]);

  return (
    <div className="max-w-3xl mx-auto px-4 pt-5 pb-16">
      <div className="space-y-5" style={{ zoom: String(uiScale), width: `${100 / uiScale}%` }}>
      <header className="space-y-1.5">
        <h1 className="text-xl font-semibold text-white flex items-center gap-2">
          <Smartphone size={18} className="text-fuchsia-400" /> VocalMorph
        </h1>
        <p className="text-xs text-slate-400 leading-relaxed">
          Live mic monitoring needs a desktop browser. On mobile and tablet, build your effects, then record or upload audio and apply them to the clip.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2">
        <ActionButton icon={Sparkles} label="Presets" onClick={onOpenPresets} />
        <ActionButton icon={Palette} label="Customize" onClick={onOpenCustomize} />
        <ActionButton icon={BookOpen} label="Effects Guide" onClick={onOpenEffectsGuide} />
        <ActionButton icon={Settings} label="Settings" onClick={() => setSettingsOpen(true)} />
      </div>

      <section className="rounded-xl border border-white/10 bg-slate-900/60 overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10">
          <h2 className="text-sm font-semibold text-white">1. Build your sound</h2>
          <p className="text-[11px] text-slate-500">Add channels and effects, then tweak them.</p>
        </div>

        <div className="flex gap-2 px-4 py-2 border-b border-white/10">
          <button onClick={onAddChannel} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10">
            <Plus size={14} /> Add Channel
          </button>
          <button onClick={onAddEffectClick} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs bg-fuchsia-500/10 border border-fuchsia-500/30 text-fuchsia-300 hover:bg-fuchsia-500/20">
            <Plus size={14} /> Add Effect
          </button>
        </div>

        {channels.length > 1 && (
          <div className="flex gap-1.5 px-4 py-2 overflow-x-auto border-b border-white/10">
            {channels.map((c) => (
              <div
                key={c.id}
                className={`shrink-0 flex items-center rounded-full border ${
                  selectedId === c.id
                    ? 'bg-fuchsia-500/20 border-fuchsia-500/30 text-fuchsia-200'
                    : 'bg-white/5 border-white/10 text-slate-400'
                }`}
              >
                <button onClick={() => onSelect(c.id)} className="text-[11px] pl-2.5 pr-1 py-1 max-w-[140px] truncate">{c.name}</button>
                <button onClick={() => onRemoveChannel(c.id)} className="pr-2 pl-1 py-1 text-slate-500 hover:text-red-400" title="Remove channel"><X size={11} /></button>
              </div>
            ))}
          </div>
        )}

        <EffectsRack
          channel={channel}
          onRemoveEffect={onRemoveEffect}
          onToggleEffect={onToggleEffect}
          onUpdateEffectParams={onUpdateEffectParams}
          onReorderEffects={onReorderEffects}
          keybinds={keybinds}
        />
      </section>

      <section className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
        <div className="mb-3">
          <h2 className="text-sm font-semibold text-white">2. Add your audio</h2>
          <p className="text-[11px] text-slate-500">Record a clip or upload a file, then apply your effects.</p>
        </div>
        <AudioToEffectPanel channels={channels} masterVolume={masterVolume} getEngine={getEngine} />
        </section>
      </div>

      {settingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setSettingsOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-xl border border-white/10 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <h3 className="text-sm font-semibold text-white">Settings</h3>
              <button onClick={() => setSettingsOpen(false)} className="text-slate-400 hover:text-white"><X size={16} /></button>
            </div>
            <div className="p-4 space-y-4">
              <div>
                <span className="text-[10px] uppercase tracking-wide text-slate-500">UI Size</span>
                <div className="grid grid-cols-3 gap-1.5 mt-1.5">
                  {[
                    { label: 'Small', value: 0.9 },
                    { label: 'Default', value: 1 },
                    { label: 'Large', value: 1.15 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setUiScale(opt.value)}
                      className={`px-2 py-2 rounded-md text-xs border ${uiScale === opt.value ? 'bg-fuchsia-500/20 border-fuchsia-500/30 text-fuchsia-200' : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500 mt-1">Scales the mobile and tablet interface.</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] uppercase tracking-wide text-slate-500 flex items-center gap-1"><Volume2 size={11} /> Output Level</span>
                  <span className="text-[11px] text-slate-400 tabular-nums">{Math.round(masterVolume * 100)}%</span>
                </div>
                <input
                  type="range" min={0} max={1.2} step={0.01} value={masterVolume}
                  onChange={(e) => onMasterVolume(parseFloat(e.target.value))}
                  className="w-full accent-[var(--accent-slider)]"
                />
                <p className="text-[10px] text-slate-500 mt-1">Sets the level of the processed audio you save.</p>
              </div>

              <button
                onClick={() => { onClearEffects(); setSettingsOpen(false); }}
                disabled={!channel || channel.effects.length === 0}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs bg-white/5 border border-white/10 text-slate-200 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 size={13} /> Clear all effects on this channel
              </button>

              <button
                onClick={() => { onOpenGuide(); setSettingsOpen(false); }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10"
              >
                <HelpCircle size={13} /> Call Setup Guide
              </button>

              <p className="text-[10px] text-slate-500 leading-relaxed">Keyboard shortcuts are desktop-only, so they aren't shown here.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}