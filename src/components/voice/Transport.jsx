import { useState } from 'react';
import { Mic, MicOff, Plus, Headphones, Volume2, HelpCircle, Palette, BookOpen, Wand2, Sparkles, Trash2, Menu, X, Zap, SlidersHorizontal, Settings } from 'lucide-react';
import Meter from './Meter';
import DeviceMenu from './DeviceMenu';

const Btn = ({ children, className = '', ...props }) => (
  <button
    {...props}
    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${className}`}
  >
    {children}
  </button>
);

const Divider = () => <div className="h-5 w-px bg-white/10 mx-1" />;

export default function Transport({
  live, onToggleMic, onAddChannel, monitoring, onToggleMonitoring,
  masterVolume, onMasterVolume, getMasterAnalyser, micError,
  onOpenGuide, onOpenEffectsGuide, onOpenAudioToEffect, onOpenCustomize,
  onOpenAddEffect, onOpenPresets, onRemoveAllEffects,
  hasSelectedChannel, effectsCount,
  inputDeviceId, outputDeviceId, onSelectInput, onSelectOutput, supportsOutputSelect,
  inputGain, onInputGain, autoLevel, onToggleAutoLevel,
  onOpenKeybinds,
  skin,
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="relative flex flex-wrap items-center gap-y-2 gap-x-2 px-3 sm:px-4 py-2 bg-slate-950 border-b border-fuchsia-500/20">
      <span className="text-xs font-bold text-fuchsia-300 tracking-wide px-1 mr-1">VoiceForge</span>

      <Btn
        onClick={onToggleMic}
        className={live ? 'bg-red-500/90 hover:bg-red-500 text-white' : 'bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950'}
      >
        {live ? <MicOff size={13} /> : <Mic size={13} />}
        {live ? 'Stop' : 'Start'}
      </Btn>
      <DeviceMenu
        selectedInput={inputDeviceId} selectedOutput={outputDeviceId}
        onSelectInput={onSelectInput} onSelectOutput={onSelectOutput}
        supportsOutputSelect={supportsOutputSelect}
      />
      <Btn
        onClick={onToggleMonitoring}
        className={monitoring ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 hover:bg-white/10 text-slate-400'}
        title="Toggle live monitoring"
      >
        <Headphones size={12} /> Monitor
      </Btn>

      {skin !== 'undertale' && (
        <>
          <Divider />
          <Btn onClick={onAddChannel} className="bg-white/5 hover:bg-white/10 text-slate-200" title="Add a voice channel">
            <Plus size={13} /> Voice
          </Btn>
          <Divider />
          <Btn onClick={onOpenPresets} className="bg-fuchsia-500/10 border border-fuchsia-500/30 text-fuchsia-300 hover:bg-fuchsia-500/20" title="Apply a preset (replaces channels)">
            <Sparkles size={12} /> Presets
          </Btn>
          <Btn onClick={onOpenAddEffect} disabled={!hasSelectedChannel} className="bg-fuchsia-500/10 border border-fuchsia-500/30 text-fuchsia-300 hover:bg-fuchsia-500/20" title="Add an effect to the selected channel">
            <Plus size={13} /> Effect
          </Btn>
        </>
      )}
      {effectsCount > 0 && (
        <Btn onClick={onRemoveAllEffects} className="bg-white/5 hover:bg-red-500/10 hover:text-red-300 text-slate-400" title="Remove all effects from this channel">
          <Trash2 size={12} /> Clear
        </Btn>
      )}

      <div className="flex-1" />

      <div className="flex items-center gap-1.5 min-w-[120px]">
        <Volume2 size={13} className="text-slate-400" />
        <input
          type="range" min={0} max={1.2} step={0.01} value={masterVolume}
          onChange={(e) => onMasterVolume(parseFloat(e.target.value))}
          className="w-16 sm:w-20 accent-[var(--accent-slider)]"
        />
        <span className="text-[11px] text-slate-400 tabular-nums w-8">{Math.round(masterVolume * 100)}%</span>
      </div>

      <div className="min-w-[80px] max-w-[140px] flex-1 hidden sm:block">
        <span className="text-[9px] text-slate-500 uppercase tracking-wide">Master</span>
        <Meter getAnalyser={getMasterAnalyser} color="var(--theme-status, #34d399)" />
      </div>

      {skin !== 'undertale' && (
        <Btn
          onClick={() => setMenuOpen((o) => !o)}
          className={menuOpen ? 'bg-fuchsia-500/20 text-fuchsia-300' : 'bg-white/5 hover:bg-white/10 text-slate-300'}
          title="More options"
        >
          {menuOpen ? <X size={13} /> : <Menu size={13} />}
        </Btn>
      )}

      {menuOpen && <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />}
      {menuOpen && (
        <div className="absolute right-2 top-full mt-1 z-30 w-64 rounded-lg border border-white/10 bg-slate-900 shadow-2xl p-2 space-y-1">
          <button onClick={() => { onOpenAudioToEffect(); setMenuOpen(false); }} className="cutie-ear-fox w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-slate-200 hover:bg-fuchsia-500/10">
            <Wand2 size={13} /> Audio → Effect
          </button>
          <button onClick={() => { onOpenEffectsGuide(); setMenuOpen(false); }} className="cutie-ear-fox w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-slate-200 hover:bg-white/10">
            <BookOpen size={13} /> Effects Guide
          </button>
          <button onClick={() => { onOpenCustomize(); setMenuOpen(false); }} className="cutie-ear-fox w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-slate-200 hover:bg-white/10">
            <Palette size={13} /> Customize / Skins
          </button>
          <button onClick={() => { onOpenGuide(); setMenuOpen(false); }} className="cutie-ear-fox w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-slate-200 hover:bg-white/10">
            <HelpCircle size={13} /> Call Setup Guide
          </button>
          <button onClick={() => { onOpenKeybinds(); setMenuOpen(false); }} className="cutie-ear-fox w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-slate-200 hover:bg-white/10">
            <Settings size={13} /> Settings / Shortcuts
          </button>

          <div className="h-px bg-white/10 my-1" />

          <div className="px-3 py-1.5">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] uppercase tracking-wide text-slate-500 flex items-center gap-1"><SlidersHorizontal size={11} /> Input Gain</span>
              <span className="text-[11px] text-slate-400 tabular-nums">{Math.round(inputGain * 100)}%</span>
            </div>
            <input
              type="range" min={0} max={2} step={0.01} value={inputGain}
              onChange={(e) => onInputGain(parseFloat(e.target.value))}
              className="w-full accent-[var(--accent-slider)]"
            />
          </div>

          <button
            onClick={onToggleAutoLevel}
            className={`cutie-ear-fox w-full flex items-center justify-between px-3 py-2 rounded-md text-xs ${autoLevel ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-400'}`}
          >
            <span className="flex items-center gap-2"><Zap size={13} /> Auto-Level (boost quiet)</span>
            <span>{autoLevel ? 'On' : 'Off'}</span>
          </button>
        </div>
      )}

      {micError && <span className="text-xs text-red-400 w-full">{micError}</span>}
    </div>
  );
}