import { X } from 'lucide-react';
import ToggleTag from './ToggleTag';
import KbdBadge from './KbdBadge';
import PitchPanel from './effects/PitchPanel';
import DelayPanel from './effects/DelayPanel';
import EchoPanel from './effects/EchoPanel';
import ReverbPanel from './effects/ReverbPanel';
import BitCrushPanel from './effects/BitCrushPanel';
import StaticPanel from './effects/StaticPanel';
import EQPanel from './effects/EQPanel';
import NoiseGatePanel from './effects/NoiseGatePanel';
import PluginPanel from './effects/PluginPanel';
import RingModPanel from './effects/RingModPanel';
import TremoloPanel from './effects/TremoloPanel';
import RnnoisePanel from './effects/RnnoisePanel';
import FormantPanel from './effects/FormantPanel';
import MusicBedPanel from './effects/MusicBedPanel';

const LABELS = { pitch: 'Pitch', formant: 'Formant Shift', delay: 'Delay', echo: 'Echo', reverb: 'Reverb', bitcrush: 'Bit Crush', static: 'Static', musicbed: 'Music Bed', eq: 'EQ', noisegate: 'Voice Isolation', plugin: 'Plugin', ringmod: 'Ring Modulator', tremolo: 'Tremolo', rnnoise: 'RNNoise' };
const PANELS = { pitch: PitchPanel, formant: FormantPanel, delay: DelayPanel, echo: EchoPanel, reverb: ReverbPanel, bitcrush: BitCrushPanel, static: StaticPanel, musicbed: MusicBedPanel, eq: EQPanel, noisegate: NoiseGatePanel, plugin: PluginPanel, ringmod: RingModPanel, tremolo: TremoloPanel, rnnoise: RnnoisePanel };

export default function EffectCard({ effect, onToggle, onRemove, onParamsChange, kbdLabel }) {
  const Panel = PANELS[effect.type];
  return (
    <div className="rounded-lg border border-white/10 bg-white/5 p-4">
      <div className="flex items-center gap-2 mb-3">
        <ToggleTag enabled={effect.enabled} onToggle={onToggle} label={effect.params.label || LABELS[effect.type]} color="var(--theme-accent, #e879f9)" />
        <KbdBadge label={kbdLabel} title="Toggle shortcut" />
        <div className="flex-1" />
        <button onClick={onRemove} className="text-slate-500 hover:text-red-400"><X size={16} /></button>
      </div>
      <div className={effect.enabled ? '' : 'opacity-40 pointer-events-none'}>
        <Panel params={effect.params} onChange={onParamsChange} />
      </div>
    </div>
  );
}