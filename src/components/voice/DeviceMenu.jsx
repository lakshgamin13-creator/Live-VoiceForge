import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

// Lets the user pick a microphone (input) and, where supported by the browser, an output device.
export default function DeviceMenu({ selectedInput, selectedOutput, onSelectInput, onSelectOutput, supportsOutputSelect }) {
  const [open, setOpen] = useState(false);
  const [devices, setDevices] = useState({ inputs: [], outputs: [] });

  const loadDevices = async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices({
        inputs: list.filter((d) => d.kind === 'audioinput'),
        outputs: list.filter((d) => d.kind === 'audiooutput'),
      });
    } catch (e) { /* permission denied */ }
  };

  return (
    <div className="relative">
      <button
        onClick={() => { setOpen((o) => !o); if (!open) loadDevices(); }}
        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
      >
        <ChevronDown size={16} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute z-40 top-10 left-0 w-64 rounded-md border border-white/10 bg-slate-900 shadow-xl p-3 space-y-3">
            <div>
              <p className="text-[10px] uppercase text-slate-500 mb-1">Input Device</p>
              <select
                value={selectedInput || ''}
                onChange={(e) => onSelectInput(e.target.value)}
                className="w-full bg-slate-800 text-xs text-slate-200 rounded px-2 py-1.5 outline-none"
              >
                <option value="">Default</option>
                {devices.inputs.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || 'Microphone'}</option>)}
              </select>
            </div>
            <div>
              <p className="text-[10px] uppercase text-slate-500 mb-1">Output Device</p>
              <select
                value={selectedOutput || ''}
                onChange={(e) => onSelectOutput(e.target.value)}
                disabled={!supportsOutputSelect}
                className="w-full bg-slate-800 text-xs text-slate-200 rounded px-2 py-1.5 outline-none disabled:opacity-40"
              >
                <option value="">Default</option>
                {devices.outputs.map((d) => <option key={d.deviceId} value={d.deviceId}>{d.label || 'Speaker'}</option>)}
              </select>
              {!supportsOutputSelect && <p className="text-[10px] text-slate-600 mt-1">Not supported in this browser.</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}