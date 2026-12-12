import { X } from 'lucide-react';

const STEPS = [
  { title: 'Install a virtual audio cable', body: 'Download a free virtual audio device: VB-Audio Virtual Cable (Windows) or BlackHole (Mac).' },
  { title: "Set this app's output", body: 'In your system sound settings, set output to the virtual cable while using this app, and turn on Monitor to hear yourself too.' },
  { title: "Set Discord/WhatsApp's mic input", body: 'In the call app\'s settings, choose the virtual cable as your microphone input instead of your real mic.' },
  { title: 'Talk normally', body: 'Speak into your real mic — this app processes it live and sends the result through the virtual cable, which the call app hears as your mic.' },
];

export default function RoutingGuideModal({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-xl border border-white/10 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <h3 className="text-sm font-semibold text-white">Use this voice in Discord / WhatsApp calls</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={16} /></button>
        </div>
        <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
          {STEPS.map((s, i) => (
            <div key={s.title} className="flex gap-3">
              <div className="w-6 h-6 rounded-full bg-fuchsia-500/20 text-fuchsia-300 text-xs flex items-center justify-center shrink-0 font-semibold">{i + 1}</div>
              <div>
                <p className="text-sm text-slate-200 font-medium">{s.title}</p>
                <p className="text-xs text-slate-500">{s.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}