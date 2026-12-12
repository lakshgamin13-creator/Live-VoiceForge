import { useState } from 'react';
import { Wand2, Plus, Sparkles, Menu, X, BookOpen, Palette, HelpCircle, SlidersHorizontal, Zap, Settings } from 'lucide-react';

// Undertale battle-style action bar shown at the bottom for the Undertale skin.
// The four battle buttons relocate controls that normally live in the top
// transport bar — EFFECT (add effect), VOICE (add channel), PRESETS, EXTRAS
// (audio→effect, guides, customize, input gain, auto-level). They keep their
// original behaviour; only their location changes. The Undertale skin CSS
// styles every button as an orange-outlined battle box.
export default function UndertaleBattleBar({
  onOpenAddEffect, onAddChannel, onOpenPresets,
  onOpenAudioToEffect, onOpenEffectsGuide, onOpenCustomize, onOpenGuide, onOpenKeybinds,
  inputGain, onInputGain, autoLevel, onToggleAutoLevel,
}) {
  const [extrasOpen, setExtrasOpen] = useState(false);
  const actionBtn = 'flex-1 flex items-center justify-center gap-2 py-3 text-xs sm:text-sm tracking-wider min-h-[46px]';

  return (
    <div className="fixed bottom-0 inset-x-0 z-30 bg-black border-t-2 border-[#ff8c00]">
      <div className="relative max-w-2xl mx-auto flex gap-3 sm:gap-5 px-4 py-3">
        <button onClick={onOpenAddEffect} className={actionBtn}><Wand2 size={14} /> EFFECT</button>
        <button onClick={onAddChannel} className={actionBtn}><Plus size={14} /> VOICE</button>
        <button onClick={onOpenPresets} className={actionBtn}><Sparkles size={14} /> PRESETS</button>
        <button onClick={() => setExtrasOpen((o) => !o)} className={actionBtn}>
          {extrasOpen ? <X size={14} /> : <Menu size={14} />} EXTRAS
        </button>

        {extrasOpen && <div className="fixed inset-0 z-20" onClick={() => setExtrasOpen(false)} />}
        {extrasOpen && (
          <div className="absolute bottom-full right-0 mb-2 z-40 w-64 bg-black border-2 border-[#ff8c00] p-2 space-y-1">
            <button onClick={() => { onOpenAudioToEffect(); setExtrasOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-xs">
              <Wand2 size={13} /> Audio → Effect
            </button>
            <button onClick={() => { onOpenEffectsGuide(); setExtrasOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-xs">
              <BookOpen size={13} /> Effects Guide
            </button>
            <button onClick={() => { onOpenCustomize(); setExtrasOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-xs">
              <Palette size={13} /> Customize / Skins
            </button>
            <button onClick={() => { onOpenGuide(); setExtrasOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-xs">
              <HelpCircle size={13} /> Call Setup Guide
            </button>
            <button onClick={() => { onOpenKeybinds(); setExtrasOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-xs">
              <Settings size={13} /> Settings / Shortcuts
            </button>
            <div className="h-px bg-[#ff8c00]/40 my-1" />
            <div className="px-3 py-1.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] uppercase tracking-wide flex items-center gap-1"><SlidersHorizontal size={11} /> Input Gain</span>
                <span className="text-[11px] tabular-nums">{Math.round(inputGain * 100)}%</span>
              </div>
              <input
                type="range" min={0} max={2} step={0.01} value={inputGain}
                onChange={(e) => onInputGain(parseFloat(e.target.value))}
                className="w-full accent-[var(--accent-slider)]"
              />
            </div>
            <button onClick={onToggleAutoLevel} className="w-full flex items-center justify-between px-3 py-2 text-xs">
              <span className="flex items-center gap-2"><Zap size={13} /> Auto-Level (boost quiet)</span>
              <span>{autoLevel ? 'On' : 'Off'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}