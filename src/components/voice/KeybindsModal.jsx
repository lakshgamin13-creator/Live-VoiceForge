import { useEffect, useState } from 'react';
import { X, RotateCcw, Keyboard } from 'lucide-react';
import { normalizeEvent, prettyLabel, defaultKeybinds } from '@/lib/keyboard/keybinds';

const EFFECT_LABELS = {
  pitch: 'Pitch', delay: 'Delay', echo: 'Echo', reverb: 'Reverb',
  bitcrush: 'Bit Crush', static: 'Static', musicbed: 'Music Bed', eq: 'EQ', noisegate: 'Voice Isolation',
  plugin: 'Plugin', ringmod: 'Ring Modulator', tremolo: 'Tremolo', rnnoise: 'RNNoise',
};

export default function KeybindsModal({ channels, selectedChannel, keybinds, onChange, onClose }) {
  const [recording, setRecording] = useState(null); // action id currently awaiting a key

  // While recording, capture the next real keypress globally.
  useEffect(() => {
    if (!recording) return undefined;
    const onKey = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') { setRecording(null); return; }
      if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) return; // wait for an actual key
      const combo = normalizeEvent(e);
      const next = { ...keybinds };
      // Clear any other action that already used this combo to avoid duplicates.
      for (const [id, c] of Object.entries(next)) {
        if (c === combo) delete next[id];
      }
      next[recording] = combo;
      onChange(next);
      setRecording(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [recording, keybinds, onChange]);

  const clear = (id) => {
    const next = { ...keybinds };
    delete next[id];
    onChange(next);
  };

  const resetAll = () => onChange(defaultKeybinds());

  const channelRows = channels.map((c, i) => ({
    id: `ch:${i}`, name: c.name || `Channel ${i + 1}`, action: 'Toggle mute',
  }));
  const effectRows = (selectedChannel?.effects || []).map((fx, i) => ({
    id: `fx:${i}`,
    name: fx.params?.label || EFFECT_LABELS[fx.type] || fx.type,
    action: 'Toggle on/off',
  }));

  const Row = ({ row }) => (
    <div className="flex items-center justify-between gap-3 py-2 px-1">
      <div className="min-w-0 flex-1">
        <div className="text-xs text-slate-200 truncate">{row.name}</div>
        <div className="text-[10px] text-slate-500">{row.action}</div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-[11px] font-mono px-2 py-1 rounded bg-white/5 border border-white/10 min-w-[72px] text-center">
          {recording === row.id
            ? <span className="text-fuchsia-400 animate-pulse">Press…</span>
            : prettyLabel(keybinds[row.id] || '')}
        </span>
        <button
          onClick={() => setRecording(row.id)}
          className="text-[10px] px-2 py-1 rounded bg-fuchsia-500/10 border border-fuchsia-500/30 text-fuchsia-300 hover:bg-fuchsia-500/20"
        >
          Set
        </button>
        <button
          onClick={() => clear(row.id)}
          className="text-[10px] px-2 py-1 rounded bg-white/5 text-slate-400 hover:text-red-300"
        >
          Clear
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" onClick={onClose}>
      <div
        className="w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-xl border border-white/10 bg-slate-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 sticky top-0 bg-slate-950 z-10">
          <div className="flex items-center gap-2">
            <Keyboard size={16} className="text-fuchsia-300" />
            <h2 className="text-sm font-semibold text-slate-100">Settings — Keyboard Shortcuts</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={18} /></button>
        </div>

        <div className="p-4 space-y-5">
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Press a key (optionally with Ctrl/Alt/Shift) to toggle a channel's mute or an effect's
            on/off state on the selected channel — handy mid-call. Click <span className="text-fuchsia-300">Set</span> to
            rebind, <span className="text-slate-300">Clear</span> to remove. Shortcuts are ignored while typing.
          </p>

          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] uppercase tracking-wide text-fuchsia-300 font-semibold">Voice Channels</span>
              <div className="h-px bg-white/10 flex-1" />
            </div>
            {channelRows.length === 0 && <p className="text-[11px] text-slate-500 px-1 py-2">No channels yet.</p>}
            {channelRows.map((r) => <Row key={r.id} row={r} />)}
          </div>

          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] uppercase tracking-wide text-fuchsia-300 font-semibold">
                Effects {selectedChannel ? `· ${selectedChannel.name}` : ''}
              </span>
              <div className="h-px bg-white/10 flex-1" />
            </div>
            {!selectedChannel && <p className="text-[11px] text-slate-500 px-1 py-2">Select a channel first.</p>}
            {selectedChannel && effectRows.length === 0 && (
              <p className="text-[11px] text-slate-500 px-1 py-2">No effects on this channel.</p>
            )}
            {effectRows.map((r) => <Row key={r.id} row={r} />)}
          </div>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-white/10 sticky bottom-0 bg-slate-950">
          <span className="text-[10px] text-slate-500">Defaults: 1–9 channels, Alt+1–9 effects</span>
          <button
            onClick={resetAll}
            className="flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 text-slate-300"
          >
            <RotateCcw size={12} /> Reset
          </button>
        </div>
      </div>
    </div>
  );
}