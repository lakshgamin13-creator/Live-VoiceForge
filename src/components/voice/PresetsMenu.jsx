import { useEffect, useState } from 'react';
import { X, Save, Trash2, Upload, Library, Heart, Loader2 } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { base44 } from '@/api/base44Client';
import { GENERIC_VOICE_PRESETS, CHARACTER_VOICE_PRESETS } from '@/lib/audio/voicePresets';

export default function PresetsMenu({ onSelect, onClose, myVoices = [], onSaveVoice, onLoadMyVoice, onDeleteMyVoice, onOpenLibrary }) {
  const [name, setName] = useState('');
  const [tab, setTab] = useState('presets');
  const [favoritePresets, setFavoritePresets] = useState([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [favoritesError, setFavoritesError] = useState('');
  const [favoriteIds, setFavoriteIds] = useState({});
  const [removingId, setRemovingId] = useState(null);

  useEffect(() => {
    if (tab !== 'favorites') return undefined;
    let cancelled = false;
    (async () => {
      setFavoritesLoading(true);
      setFavoritesError('');
      try {
        const user = await base44.auth.me();
        const records = await base44.entities.LibraryFavorite.filter({});
        const mine = records.filter((record) => record.created_by_id === user.id);
        const ids = [...new Set(mine.map((record) => record.preset_id))];
        if (!cancelled) setFavoriteIds(Object.fromEntries(mine.map((record) => [record.preset_id, record.id])));
        if (ids.length === 0) {
          if (!cancelled) setFavoritePresets([]);
          return;
        }
        const presets = await base44.entities.LibraryPreset.filter({ id: { $in: ids } });
        if (!cancelled) setFavoritePresets(presets);
      } catch (e) {
        if (!cancelled) setFavoritesError('Could not load your favorites.');
      } finally {
        if (!cancelled) setFavoritesLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [tab]);

  const handleSave = () => {
    if (!name.trim()) return;
    onSaveVoice?.(name.trim());
    setName('');
  };

  const loadFavorite = (preset) => {
    try {
      const parsed = JSON.parse(preset.preset_json);
      onLoadMyVoice?.(parsed);
    } catch (e) {
      setFavoritesError('This preset could not be loaded.');
    }
  };

  const removeFavorite = async (preset) => {
    const favoriteId = favoriteIds[preset.id];
    if (!favoriteId || removingId) return;
    setRemovingId(preset.id);
    setFavoritesError('');
    try {
      await base44.entities.LibraryFavorite.delete(favoriteId);
      setFavoritePresets((prev) => prev.filter((p) => p.id !== preset.id));
      setFavoriteIds((prev) => {
        const next = { ...prev };
        delete next[preset.id];
        return next;
      });
    } catch (e) {
      setFavoritesError('Could not remove this favorite.');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-xl border border-white/10 bg-slate-900 shadow-2xl max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10 sticky top-0 bg-slate-900 z-10">
          <h3 className="text-sm font-semibold text-white">Voice Presets</h3>
          <div className="flex items-center gap-1">
            <button
              onClick={onOpenLibrary}
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs text-fuchsia-300 hover:bg-fuchsia-500/10"
            >
              <Library size={13} /> Library
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={16} /></button>
          </div>
        </div>

        <div className="flex gap-1 px-2 pt-2">
          {[
            { id: 'presets', label: 'Presets' },
            { id: 'favorites', label: 'Favorites' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 px-2 py-1.5 rounded-md text-xs border ${
                tab === t.id
                  ? 'bg-fuchsia-500/20 border-fuchsia-500/30 text-fuchsia-300'
                  : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-2">
          {tab === 'presets' ? (
            <>
              {/* Save current setup as a custom voice */}
              <p className="px-2 pt-1 pb-2 text-[11px] uppercase tracking-wide text-fuchsia-400">My Voices</p>
              <div className="flex gap-2 px-2 pb-2">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                  placeholder="Name this voice…"
                  className="flex-1 bg-slate-800 text-xs text-slate-200 rounded px-2 py-1.5 outline-none placeholder:text-slate-600"
                />
                <button
                  onClick={handleSave}
                  disabled={!name.trim()}
                  className="cutie-ear-bear shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs text-fuchsia-300 hover:bg-fuchsia-500/10 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Save size={13} /> Save
                </button>
              </div>
              {myVoices.length === 0 ? (
                <p className="px-3 pb-2 text-[11px] text-slate-600">Build a voice above, then name & save it here.</p>
              ) : (
                myVoices.map((v) => (
                  <div key={v.key} className="cutie-ear-dog flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-fuchsia-500/10">
                    <button
                      onClick={() => onLoadMyVoice?.(v)}
                      className="cutie-ear-dog flex-1 text-left flex items-center gap-2 text-sm text-slate-200"
                    >
                      <Upload size={13} className="text-fuchsia-400 shrink-0" />
                      <span className="truncate">{v.label}</span>
                    </button>
                    <button
                      onClick={() => onDeleteMyVoice?.(v.key)}
                      className="text-slate-500 hover:text-red-400 shrink-0 px-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}

              <p className="px-2 pt-3 pb-2 text-[11px] uppercase tracking-wide text-slate-500">Generic</p>
              {GENERIC_VOICE_PRESETS.map((p) => (
                <button
                  key={p.key}
                  onClick={() => onSelect(p.key)}
                  className="cutie-ear-bear w-full text-left px-3 py-2.5 rounded-md text-sm text-slate-200 hover:bg-fuchsia-500/10"
                >
                  {p.label}
                </button>
              ))}
              <p className="px-2 pt-3 pb-2 text-[11px] uppercase tracking-wide text-slate-500">Character Based</p>
              {CHARACTER_VOICE_PRESETS.map((p) => (
                <button
                  key={p.key}
                  disabled={!p.channels}
                  onClick={p.channels ? () => onSelect(p.key) : undefined}
                  className={`cutie-ear-cat w-full text-left px-3 py-2.5 rounded-md text-sm flex items-center gap-2.5 ${
                    p.channels ? 'text-slate-200 hover:bg-fuchsia-500/10' : 'text-slate-500 cursor-not-allowed opacity-60'
                  }`}
                >
                  {p.icon && <Image src={p.icon} className="w-7 h-7 rounded" fittingType="fit" />}
                  {p.label}
                </button>
              ))}
            </>
          ) : (
            <div className="pt-1">
              <p className="px-2 pt-1 pb-2 text-[11px] uppercase tracking-wide text-fuchsia-400">Favorites</p>
              {favoritesLoading ? (
                <div className="py-6 flex justify-center"><Loader2 size={16} className="animate-spin text-fuchsia-300" /></div>
              ) : favoritesError ? (
                <p className="px-3 pb-2 text-[11px] text-red-400">{favoritesError}</p>
              ) : favoritePresets.length === 0 ? (
                <p className="px-3 pb-2 text-[11px] text-slate-600">
                  No favorites yet — tap the heart on a library preset.
                </p>
              ) : (
                favoritePresets.map((preset) => (
                  <div key={preset.id} className="cutie-ear-dog flex items-center gap-2 px-2 py-2 rounded-md hover:bg-fuchsia-500/10">
                    <button
                      onClick={() => loadFavorite(preset)}
                      className="cutie-ear-dog flex-1 min-w-0 text-left flex items-center gap-2"
                    >
                      <Heart size={13} className="text-fuchsia-400 shrink-0" fill="currentColor" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm text-slate-200 truncate">{preset.name}</span>
                        <span className="block text-[10px] text-slate-500 truncate">
                          by {preset.author_name || 'Unknown'} · {preset.channel_count || 0} channels · {preset.effect_count || 0} effects
                        </span>
                      </span>
                      <Upload size={13} className="text-fuchsia-400 shrink-0" />
                    </button>
                    <button
                      onClick={() => removeFavorite(preset)}
                      disabled={removingId === preset.id}
                      title="Remove from favorites"
                      className="text-slate-500 hover:text-red-400 shrink-0 px-1 disabled:opacity-40"
                    >
                      {removingId === preset.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={14} />}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}