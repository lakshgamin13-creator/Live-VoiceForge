import { useState } from 'react';
import { X, Plug } from 'lucide-react';

export default function ImportPluginModal({ onImport, onClose }) {
  const [url, setUrl] = useState('');
  const [processorName, setProcessorName] = useState('');
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async () => {
    setErr('');
    if (!url.trim() || !processorName.trim()) {
      setErr('Plugin URL and processor name are required.');
      return;
    }
    setBusy(true);
    try {
      await onImport({ url: url.trim(), processorName: processorName.trim(), label: label.trim() || 'Plugin' });
      onClose();
    } catch (e) {
      setErr(e?.message || 'Failed to load plugin. Make sure the URL is CORS-enabled and the processor name matches one the script registers.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-xl border border-white/10 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2"><Plug size={14} /> Import Plugin (WAM)</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={16} /></button>
        </div>
        <div className="p-4 space-y-3">
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Load a WebAudioModule / AudioWorklet plugin into your effect chain. Paste the URL to the plugin's
            AudioWorklet bundle and the processor name it registers. Browse WAMs at webaudiomodules.org.
            Native VST/AU plugins (like Krush) can't run in a browser — only browser-native formats.
          </p>
          <div>
            <label className="text-[10px] uppercase tracking-wide text-slate-500">Plugin URL</label>
            <input
              value={url} onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/plugin.js"
              className="w-full mt-1 text-xs bg-slate-950 border border-white/10 rounded px-2 py-1.5 text-slate-200 outline-none"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wide text-slate-500">Processor Name</label>
            <input
              value={processorName} onChange={(e) => setProcessorName(e.target.value)}
              placeholder="e.g. my-plugin-processor"
              className="w-full mt-1 text-xs bg-slate-950 border border-white/10 rounded px-2 py-1.5 text-slate-200 outline-none"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wide text-slate-500">Label (optional)</label>
            <input
              value={label} onChange={(e) => setLabel(e.target.value)}
              placeholder="My Plugin"
              className="w-full mt-1 text-xs bg-slate-950 border border-white/10 rounded px-2 py-1.5 text-slate-200 outline-none"
            />
          </div>
          {err && <p className="text-xs text-red-400">{err}</p>}
          <button
            onClick={submit} disabled={busy}
            className="cutie-ear-fox w-full px-3 py-2 rounded-md text-xs bg-fuchsia-500/20 text-fuchsia-200 hover:bg-fuchsia-500/30 disabled:opacity-50"
          >
            {busy ? 'Loading…' : 'Import Plugin'}
          </button>
        </div>
      </div>
    </div>
  );
}