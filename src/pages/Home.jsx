import { useCallback, useEffect, useRef, useState } from 'react';
import Transport from '@/components/voice/Transport';
import EffectsRack from '@/components/voice/EffectsRack';
import TrackList from '@/components/voice/TrackList';
import RoutingGuideModal from '@/components/voice/RoutingGuideModal';
import EffectsGuideModal from '@/components/voice/EffectsGuideModal';
import AudioToEffectModal from '@/components/voice/AudioToEffectModal';
import AddEffectMenu from '@/components/voice/AddEffectMenu';
import ImportPluginModal from '@/components/voice/ImportPluginModal';
import PresetsMenu from '@/components/voice/PresetsMenu';
import CustomizeModal from '@/components/voice/CustomizeModal';
import AnalogHorrorOverlay from '@/components/voice/AnalogHorrorOverlay';
import AnalogFlashlight from '@/components/voice/AnalogFlashlight';
import CuteAnimalsBackground from '@/components/voice/CuteAnimalsBackground';
import HologramVisualizer from '@/components/voice/HologramVisualizer';
import CozyVideoPlayer from '@/components/voice/CozyVideoPlayer';
import UndertaleBattleBar from '@/components/voice/UndertaleBattleBar';
import { AudioEngine, defaultChannel } from '@/lib/audio/AudioEngine';
import { defaultTheme } from '@/lib/theme/themePresets';
import { SKIN_DEFS } from '@/lib/theme/skinPresets';
import { playSkinSound } from '@/lib/theme/skinSounds';
import { startProjector, stopProjector } from '@/lib/theme/projectorAmbience';
import { createEffect } from '@/lib/audio/effectDefaults';
import { GENERIC_VOICE_PRESETS, CHARACTER_VOICE_PRESETS } from '@/lib/audio/voicePresets';
import KeybindsModal from '@/components/voice/KeybindsModal';
import MobileStudio from '@/components/voice/MobileStudio';
import LibraryModal from '@/components/voice/LibraryModal';
import { useIsMobile } from '@/hooks/use-mobile';
import { defaultKeybinds, normalizeEvent, isTypingTarget, KEYBINDS_STORAGE_KEY } from '@/lib/keyboard/keybinds';

const supportsOutputSelect = typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;

function usePersisted(key, initial) {
  const [val, setVal] = useState(() => {
    try { const s = localStorage.getItem(key); return s !== null ? JSON.parse(s) : initial; } catch { return initial; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }, [key, val]);
  return [val, setVal];
}

function usePersistedTheme() {
  const [theme, setTheme] = useState(() => {
    try { return { ...defaultTheme, ...JSON.parse(localStorage.getItem('vf_theme') || '{}') }; } catch { return defaultTheme; }
  });
  useEffect(() => { try { localStorage.setItem('vf_theme', JSON.stringify(theme)); } catch {} }, [theme]);
  return [theme, setTheme];
}

export default function Home() {
  const engineRef = useRef(null);
  const audioRef = useRef(null);
  const [channels, setChannels] = useState(() => [defaultChannel(null, 1)]);
  const [selectedId, setSelectedId] = useState(channels[0]?.id ?? null);
  const [live, setLive] = useState(false);
  const [monitoring, setMonitoring] = usePersisted('vf_monitoring', true);
  const [masterVolume, setMasterVolume] = usePersisted('vf_master_volume', 0.9);
  const [inputGain, setInputGain] = usePersisted('vf_input_gain', 1);
  const [autoLevel, setAutoLevel] = usePersisted('vf_auto_level', true);
  const [error, setError] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [showEffectsGuide, setShowEffectsGuide] = useState(false);
  const [showAudioToEffect, setShowAudioToEffect] = useState(false);
  const [showAddEffect, setShowAddEffect] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [inputDeviceId, setInputDeviceId] = usePersisted('vf_input_device', '');
  const [outputDeviceId, setOutputDeviceId] = usePersisted('vf_output_device', '');
  const [myVoices, setMyVoices] = usePersisted('vf_my_voices', []);
  const [theme, setTheme] = usePersistedTheme();
  const [showCustomize, setShowCustomize] = useState(false);
  const [showImportPlugin, setShowImportPlugin] = useState(false);
  const [keybinds, setKeybinds] = usePersisted(KEYBINDS_STORAGE_KEY, defaultKeybinds());
  const [showKeybinds, setShowKeybinds] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = !monitoring;
  }, [monitoring]);

  useEffect(() => {
    if (theme.skin === 'old' && !theme.skinSoundMuted) startProjector();
    else stopProjector();
    return () => stopProjector();
  }, [theme.skin, theme.skinSoundMuted]);

  const ensureEngine = () => {
    if (!engineRef.current) engineRef.current = new AudioEngine();
    return engineRef.current;
  };

  const getEngine = ensureEngine;

  const toggleMic = async () => {
    setError('');
    if (live) {
      const eng = engineRef.current;
      if (eng) await eng.stop();
      setLive(false);
      return;
    }
    try {
      const eng = ensureEngine();
      await eng.startMic(inputDeviceId || undefined);
      for (const c of channels) {
        for (const fx of c.effects) {
          if (fx.type === 'plugin' && fx.params?.url) {
            try { await eng.ensurePluginModule(fx.params.url); } catch (e) { /* bad plugin URL — will passthrough */ }
          }
        }
      }
      channels.forEach((c) => { if (!eng.getChannel(c.id)) eng.addChannel(c); });
      eng.setMasterVolume(masterVolume);
      eng.setInputGain(inputGain);
      eng.setAutoLevel(autoLevel);
      if (audioRef.current && eng.destinationStream) {
        audioRef.current.srcObject = eng.destinationStream.stream;
        audioRef.current.muted = !monitoring;
        await audioRef.current.play().catch(() => {});
        if (outputDeviceId && audioRef.current.setSinkId) {
          audioRef.current.setSinkId(outputDeviceId).catch(() => {});
        }
      }
      setLive(true);
    } catch (e) {
      setError('Microphone access denied or unavailable.');
    }
  };

  const addChannel = () => {
    setChannels((prev) => {
      const next = defaultChannel(null, prev.length + 1);
      const eng = engineRef.current;
      if (eng && eng.micSource) eng.addChannel(next);
      setSelectedId(next.id);
      return [...prev, next];
    });
  };

  const removeChannel = (id) => {
    setChannels((prev) => {
      const eng = engineRef.current;
      if (eng) eng.removeChannel(id);
      const remaining = prev.filter((c) => c.id !== id);
      if (selectedId === id) setSelectedId(remaining[0]?.id ?? null);
      return remaining;
    });
  };

  const updateChannel = (updated) => {
    setChannels((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    engineRef.current?.applyChannel(updated);
  };

  const withSelectedChannel = (mutate, { rebuild } = {}) => {
    setChannels((prev) => prev.map((c) => {
      if (c.id !== selectedId) return c;
      const updated = mutate(c);
      if (rebuild) engineRef.current?.rebuildChain(updated);
      return updated;
    }));
  };

  const addEffect = (fx) => withSelectedChannel(
    (c) => ({ ...c, effects: fx.type === 'noisegate' ? [fx, ...c.effects] : [...c.effects, fx] }),
    { rebuild: true },
  );

  const importPlugin = async ({ url, processorName, label }) => {
    const eng = ensureEngine();
    await eng.ensurePluginModule(url);
    const descriptors = eng.describePlugin(processorName);
    const values = Object.fromEntries(descriptors.map((d) => [d.name, d.default]));
    addEffect(createEffect('plugin', { url, processorName, label, descriptors, values }));
  };
  const removeEffect = (fxId) => withSelectedChannel((c) => ({ ...c, effects: c.effects.filter((e) => e.id !== fxId) }), { rebuild: true });
  const removeAllEffects = () => withSelectedChannel((c) => ({ ...c, effects: [] }), { rebuild: true });
  const toggleEffect = (fxId) => withSelectedChannel(
    (c) => ({ ...c, effects: c.effects.map((e) => (e.id === fxId ? { ...e, enabled: !e.enabled } : e)) }),
    { rebuild: true },
  );
  const reorderChannels = (next) => setChannels(next);
  const reorderEffects = (from, to) => {
    if (from == null || to == null || from === to) return;
    withSelectedChannel((c) => {
      const effects = [...c.effects];
      const [m] = effects.splice(from, 1);
      effects.splice(to, 0, m);
      return { ...c, effects };
    }, { rebuild: true });
  };
  const updateEffectParams = (fxId, params) => {
    setChannels((prev) => prev.map((c) => {
      if (c.id !== selectedId) return c;
      const fx = c.effects.find((e) => e.id === fxId);
      const updatedFx = { ...fx, params };
      const updatedChannel = { ...c, effects: c.effects.map((e) => (e.id === fxId ? updatedFx : e)) };
      // Delay's tap count depends on "Number of echoes", Static's constant/activated
      // mode changes its node graph, and Bit Crush's filter position / which LFO (A or
      // B) feeds each destination are wired at build time — all need a full rebuild.
      const bitcrushNeedsRebuild = fx.type === 'bitcrush' && (
        fx.params.filterPos !== params.filterPos
        || fx.params.modDriveLFO !== params.modDriveLFO
        || fx.params.modCrushLFO !== params.modCrushLFO
        || fx.params.modDownsampleLFO !== params.modDownsampleLFO
        || fx.params.modFilterFreqLFO !== params.modFilterFreqLFO
        || fx.params.modFilterResLFO !== params.modFilterResLFO
      );
      const musicbedNeedsRebuild = fx.type === 'musicbed' && (
        fx.params.sourceType !== params.sourceType
        || fx.params.builtinId !== params.builtinId
        || fx.params.fileUrl !== params.fileUrl
        || fx.params.mode !== params.mode
        || fx.params.resumeMode !== params.resumeMode
      );
      if (fx.type === 'delay' || (fx.type === 'static' && fx.params.mode !== params.mode) || bitcrushNeedsRebuild || musicbedNeedsRebuild) {
        engineRef.current?.rebuildChain(updatedChannel);
      } else {
        engineRef.current?.applyEffect(c.id, updatedFx);
      }
      return updatedChannel;
    }));
  };

  const onMasterVolume = (v) => {
    setMasterVolume(v);
    engineRef.current?.setMasterVolume(v);
  };

  const onInputGain = (v) => {
    setInputGain(v);
    engineRef.current?.setInputGain(v);
  };

  const onToggleAutoLevel = () => {
    setAutoLevel((prev) => {
      const next = !prev;
      engineRef.current?.setAutoLevel(next);
      return next;
    });
  };

  const onSelectInput = async (deviceId) => {
    setInputDeviceId(deviceId);
    if (live) {
      const eng = engineRef.current;
      await eng.stop();
      await eng.startMic(deviceId || undefined);
    }
  };

  const onSelectOutput = async (deviceId) => {
    setOutputDeviceId(deviceId);
    if (audioRef.current && audioRef.current.setSinkId) {
      try { await audioRef.current.setSinkId(deviceId); } catch (e) { /* unsupported */ }
    }
  };

  // Shared loader for any voice config (built-in preset or user-saved voice).
  // "outputGain" is optional; effect/channel structure mirrors the preset format.
  const applyVoiceConfig = (preset) => {
    if (!preset) return;
    const outVol = preset.outputGain ?? 1;
    setMasterVolume(outVol);
    engineRef.current?.setMasterVolume(outVol);
    const eng = engineRef.current;
    if (eng) channels.forEach((c) => eng.removeChannel(c.id));

    const newChannels = preset.channels.map((tpl, idx) => {
      const base = defaultChannel(tpl.name, idx + 1);
      const effects = tpl.effects.map((e) => {
        const fx = createEffect(e.type);
        return { ...fx, enabled: e.enabled ?? true, params: { ...fx.params, ...e.params } };
      });
      return { ...base, volume: tpl.volume ?? base.volume, pan: tpl.pan ?? base.pan, effects };
    });

    setChannels(newChannels);
    setSelectedId(newChannels[0]?.id ?? null);
    if (eng && eng.micSource) newChannels.forEach((c) => eng.addChannel(c));
  };

  const applyPreset = (presetKey) =>
    applyVoiceConfig([...GENERIC_VOICE_PRESETS, ...CHARACTER_VOICE_PRESETS].find((p) => p.key === presetKey));

  // Snapshots the current channels (with their effects + mix settings) + master volume
  // into the same shape used by saved voices and the shared preset library.
  const currentVoiceConfig = () => ({
    outputGain: masterVolume,
    channels: channels.map((c) => ({
      name: c.name,
      volume: c.volume,
      pan: c.pan,
      effects: c.effects.map(({ type, enabled, params }) => ({ type, enabled, params })),
    })),
  });

  const saveCurrentVoice = (name) => {
    const trimmed = (name || '').trim();
    if (!trimmed) return;
    const config = { key: `my-${Date.now()}`, label: trimmed, ...currentVoiceConfig() };
    setMyVoices((prev) => [...prev, config]);
  };

  const deleteMyVoice = (key) => setMyVoices((prev) => prev.filter((v) => v.key !== key));

  const anyModalOpen = showGuide || showEffectsGuide || showAudioToEffect || showAddEffect || showPresets || showLibrary || showCustomize || showImportPlugin;
  useEffect(() => {
    const onKey = (e) => {
      if (showKeybinds || anyModalOpen) return;
      if (isTypingTarget(e.target)) return;
      const combo = normalizeEvent(e);
      let actionId = null;
      for (const [id, c] of Object.entries(keybinds)) {
        if (c === combo) { actionId = id; break; }
      }
      if (!actionId) return;
      const [type, idxStr] = actionId.split(':');
      const idx = parseInt(idxStr, 10);
      if (type === 'ch') {
        const ch = channels[idx];
        if (ch) { updateChannel({ ...ch, muted: !ch.muted }); e.preventDefault(); }
      } else if (type === 'fx') {
        const ch = channels.find((c) => c.id === selectedId);
        const fx = ch?.effects[idx];
        if (fx) { toggleEffect(fx.id); e.preventDefault(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showKeybinds, anyModalOpen, keybinds, channels, selectedId, updateChannel, toggleEffect]);

  const getChannelAnalyser = useCallback((id) => () => engineRef.current?.getChannel(id)?.analyser ?? null, []);
  const getMasterAnalyser = useCallback(() => engineRef.current?.masterAnalyser ?? null, []);

  const selectedChannel = channels.find((c) => c.id === selectedId) || null;
  const activeSkin = SKIN_DEFS.find((s) => s.key === theme.skin);

  const handleAppClick = (e) => {
    if (theme.skin && !theme.skinSoundMuted && e.target.closest('button, input[type="range"], select')) {
      playSkinSound(theme.skin, 'click');
    }
  };

  const CORRUPT_GLITCH_VARIANTS = ['skin-glitch-1', 'skin-glitch-2', 'skin-glitch-3'];

  const triggerRandomGlitch = (el) => {
    const variant = CORRUPT_GLITCH_VARIANTS[Math.floor(Math.random() * CORRUPT_GLITCH_VARIANTS.length)];
    const duration = (0.12 + Math.random() * 0.08).toFixed(2);
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = `${variant} ${duration}s steps(4,end) 5`;
  };

  // Each interactive element glitches on its own random 5-30s cycle, independently of the others.
  useEffect(() => {
    if (theme.skin !== 'corrupted') return undefined;
    const root = document.querySelector('.skin-corrupted');
    if (!root) return undefined;
    const elements = Array.from(root.querySelectorAll('button, input[type="range"], select'));
    const timeoutIds = [];
    elements.forEach((el) => {
      const loop = () => {
        triggerRandomGlitch(el);
        timeoutIds.push(setTimeout(loop, 5000 + Math.random() * 25000));
      };
      timeoutIds.push(setTimeout(loop, 5000 + Math.random() * 25000));
    });
    return () => timeoutIds.forEach(clearTimeout);
  }, [theme.skin, channels, selectedId]);

  const handleAppHover = (e) => {
    if (!theme.skin || theme.skinSoundMuted) return;
    const btn = e.target.closest('button, input[type="range"], select');
    if (!btn) return;
    const prevBtn = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('button, input[type="range"], select');
    if (btn === prevBtn) return;
    playSkinSound(theme.skin, 'hover');
    if (theme.skin === 'corrupted') {
      triggerRandomGlitch(btn);
    }
  };

  return (
    <div
      className={`min-h-screen text-slate-100 relative ${theme.skin ? `skin-${theme.skin}` : ''}`}
      style={theme.skin === 'analog_horror' ? { filter: 'url(#crt-warp)' } : theme.skin ? {} : {
        '--accent-slider': theme.sliderColor,
        '--theme-panel': theme.panelColor,
        '--theme-border': theme.borderColor,
        '--theme-accent': theme.sliderColor,
        '--theme-status': theme.statusColor,
        '--theme-text': theme.textColor,
        '--theme-text-muted': theme.textMutedColor,
        '--theme-btn-bg': theme.buttonBgColor,
        fontFamily: theme.fontFamily || undefined,
        }}
      onClickCapture={handleAppClick}
      onMouseOverCapture={handleAppHover}
    >
      <div className="fixed inset-0 -z-10" style={{ backgroundColor: activeSkin ? activeSkin.colors.bg : theme.backgroundColor }}>
        {theme.skin === 'undertale' && activeSkin?.assets?.bgImage && (
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `url(${activeSkin.assets.bgImage})`,
              backgroundRepeat: 'no-repeat',
              backgroundSize: '160% 160%',
              animation: 'skin-grid-pan 30s ease-in-out infinite alternate',
            }}
          />
        )}
        {theme.skin === 'cutie' && activeSkin?.assets?.animals && (
          <CuteAnimalsBackground animals={activeSkin.assets.animals} />
        )}
        {theme.skin === 'corrupted' && (
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover opacity-20"
            style={{ animation: 'skin-bg-glitch 12s steps(1,end) infinite', filter: 'brightness(0.6)' }}
            src="https://media.base44.com/videos/public/6a6b748d5031dd3cdd003811/9e53e8d3f_0_Glitch_Glitch_Effect_1280x720.mp4"
          />
        )}
        {!activeSkin && theme.bgImage && (
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `url(${theme.bgImage})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              filter: `brightness(${theme.bgBrightness}%)`,
              opacity: theme.bgOpacity / 100,
            }}
          />
        )}
        {!activeSkin && !theme.bgImage && (
          <div
            className="absolute inset-0"
            style={{ background: 'radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--theme-accent, #e879f9) 14%, transparent), transparent 62%)' }}
          />
        )}
      </div>

      {theme.skin === 'corrupted' && (
        <div
          className="fixed inset-0 pointer-events-none z-40 opacity-10 mix-blend-difference"
          style={{ background: 'repeating-linear-gradient(90deg, rgba(255,43,107,0.4) 0px, rgba(255,43,107,0.4) 2px, transparent 3px, transparent 6px)' }}
        />
      )}
      {theme.skin === 'analog_horror' && (
        <div
          className="fixed inset-0 pointer-events-none z-40 opacity-15"
          style={{ background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, transparent 2px, transparent 4px)' }}
        />
      )}
      {theme.skin === 'hologram' && (
        <div className="fixed inset-0 pointer-events-none z-40 overflow-hidden opacity-25">
          <div
            className="absolute inset-x-0 h-1/4"
            style={{ background: 'linear-gradient(180deg, transparent, rgba(34,211,238,0.5), transparent)', animation: 'skin-scan 4s linear infinite' }}
          />
        </div>
      )}
      {!isMobile && (
        <>
          <AnalogHorrorOverlay active={theme.skin === 'analog_horror'} />
          {theme.skin === 'analog_horror' && <AnalogFlashlight />}
          {theme.skin === 'hologram' && <HologramVisualizer getAnalyser={getMasterAnalyser} />}
        </>
      )}

      <audio ref={audioRef} className="hidden" />

      {isMobile && (
        <MobileStudio
          channels={channels}
          selectedId={selectedId}
          onSelect={setSelectedId}
          selectedChannel={selectedChannel}
          onAddEffectClick={() => setShowAddEffect(true)}
          onRemoveEffect={removeEffect}
          onToggleEffect={toggleEffect}
          onUpdateEffectParams={updateEffectParams}
          onReorderEffects={reorderEffects}
          keybinds={keybinds}
          masterVolume={masterVolume}
          onMasterVolume={onMasterVolume}
          getEngine={getEngine}
          onOpenPresets={() => setShowPresets(true)}
          onOpenCustomize={() => setShowCustomize(true)}
          onOpenEffectsGuide={() => setShowEffectsGuide(true)}
          onOpenGuide={() => setShowGuide(true)}
          onAddChannel={addChannel}
          onRemoveChannel={removeChannel}
          onClearEffects={removeAllEffects}
        />
      )}

      {!isMobile && (
        <>
      <div className="sticky top-0 z-20">
        <Transport
          live={live}
          onToggleMic={toggleMic}
          onAddChannel={addChannel}
          monitoring={monitoring}
          onToggleMonitoring={() => setMonitoring((m) => !m)}
          masterVolume={masterVolume}
          onMasterVolume={onMasterVolume}
          getMasterAnalyser={getMasterAnalyser}
          micError={error}
          onOpenGuide={() => setShowGuide(true)}
          onOpenEffectsGuide={() => setShowEffectsGuide(true)}
          onOpenAudioToEffect={() => setShowAudioToEffect(true)}
          onOpenAddEffect={() => setShowAddEffect(true)}
          onOpenPresets={() => setShowPresets(true)}
          onRemoveAllEffects={removeAllEffects}
          hasSelectedChannel={!!selectedChannel}
          effectsCount={selectedChannel?.effects.length ?? 0}
          inputDeviceId={inputDeviceId}
          outputDeviceId={outputDeviceId}
          onSelectInput={onSelectInput}
          onSelectOutput={onSelectOutput}
          supportsOutputSelect={supportsOutputSelect}
          inputGain={inputGain}
          onInputGain={onInputGain}
          autoLevel={autoLevel}
          onToggleAutoLevel={onToggleAutoLevel}
          onOpenCustomize={() => setShowCustomize(true)}
          onOpenKeybinds={() => setShowKeybinds(true)}
          skin={theme.skin}
        />
      </div>

      <EffectsRack
        channel={selectedChannel}
        onRemoveEffect={removeEffect}
        onToggleEffect={toggleEffect}
        onUpdateEffectParams={updateEffectParams}
        onReorderEffects={reorderEffects}
        keybinds={keybinds}
      />

      <div className={`max-w-6xl mx-auto px-3 sm:px-5 py-4 sm:py-6 space-y-4 ${(theme.skin === 'cozy_lofi' || theme.skin === 'undertale') ? 'pb-24' : ''}`}>
        {!live && (
          <div className="rounded-xl border border-dashed border-fuchsia-500/20 bg-slate-900/40 p-6 text-center">
            <p className="text-slate-300 text-sm">
              Press <span className="text-fuchsia-400 font-semibold">Start Mic</span> to grant access, then select a
              track below to shape it in the Effects Rack above.
            </p>
          </div>
        )}

        <TrackList
          channels={channels}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onChange={updateChannel}
          onRemove={removeChannel}
          getAnalyser={getChannelAnalyser}
          keybinds={keybinds}
          onReorder={reorderChannels}
        />

        <p className="text-[11px] text-slate-600 pt-4 leading-relaxed">
          Effects run live in your browser. This tool monitors your processed voice through your own output device — to
          send it into a Discord/WhatsApp call, use the Call Setup Guide above.
        </p>
      </div>

      {theme.skin === 'cozy_lofi' && <CozyVideoPlayer />}
      {theme.skin === 'undertale' && (
        <UndertaleBattleBar
          onOpenAddEffect={() => setShowAddEffect(true)}
          onAddChannel={addChannel}
          onOpenPresets={() => setShowPresets(true)}
          onOpenAudioToEffect={() => setShowAudioToEffect(true)}
          onOpenEffectsGuide={() => setShowEffectsGuide(true)}
          onOpenCustomize={() => setShowCustomize(true)}
          onOpenGuide={() => setShowGuide(true)}
          onOpenKeybinds={() => setShowKeybinds(true)}
          inputGain={inputGain}
          onInputGain={onInputGain}
          autoLevel={autoLevel}
          onToggleAutoLevel={onToggleAutoLevel}
        />
      )}
        </>
      )}
      {showGuide && <RoutingGuideModal onClose={() => setShowGuide(false)} />}
      {showEffectsGuide && <EffectsGuideModal onClose={() => setShowEffectsGuide(false)} />}
      {showAudioToEffect && <AudioToEffectModal channels={channels} masterVolume={masterVolume} getEngine={getEngine} onClose={() => setShowAudioToEffect(false)} />}
      {showAddEffect && (
        <AddEffectMenu
          onAdd={(type, overrides) => { addEffect(createEffect(type, overrides)); setShowAddEffect(false); }}
          onImportPlugin={() => { setShowAddEffect(false); setShowImportPlugin(true); }}
          onClose={() => setShowAddEffect(false)}
        />
      )}
      {showImportPlugin && (
        <ImportPluginModal
          onImport={importPlugin}
          onClose={() => setShowImportPlugin(false)}
        />
      )}
      {showLibrary && (
        <LibraryModal
          currentConfig={currentVoiceConfig()}
          onUse={(preset) => { applyVoiceConfig(preset); setShowLibrary(false); }}
          onClose={() => { setShowLibrary(false); setShowPresets(true); }}
        />
      )}
      {showPresets && (
        <PresetsMenu
          myVoices={myVoices}
          onSaveVoice={saveCurrentVoice}
          onLoadMyVoice={(config) => { applyVoiceConfig(config); setShowPresets(false); }}
          onDeleteMyVoice={deleteMyVoice}
          onOpenLibrary={() => { setShowPresets(false); setShowLibrary(true); }}
          onSelect={(key) => { applyPreset(key); setShowPresets(false); }}
          onClose={() => setShowPresets(false)}
        />
      )}
      {showCustomize && <CustomizeModal theme={theme} onChange={setTheme} onClose={() => setShowCustomize(false)} />}
      {showKeybinds && (
        <KeybindsModal
          channels={channels}
          selectedChannel={selectedChannel}
          keybinds={keybinds}
          onChange={setKeybinds}
          onClose={() => setShowKeybinds(false)}
        />
      )}
    </div>
  );
}