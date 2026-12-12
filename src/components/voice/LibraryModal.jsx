import { useEffect, useRef, useState } from 'react';
import { X, Library, Loader2, Search, Heart } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import SubmitPresetPanel from '@/components/voice/library/SubmitPresetPanel';
import LibraryPresetRow from '@/components/voice/library/LibraryPresetRow';

export default function LibraryModal({ currentConfig, onUse, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [presetError, setPresetError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [favorites, setFavorites] = useState({});
  const [favoriteBusy, setFavoriteBusy] = useState(null);
  const requestIdRef = useRef(0);

  const term = searchTerm.trim().toLowerCase();
  const favoriteItems = showFavoritesOnly ? items.filter((preset) => favorites[preset.id]) : items;
  const visibleItems = term
    ? favoriteItems.filter(
        (preset) => (preset.name || '').toLowerCase().includes(term)
          || (preset.author_name || '').toLowerCase().includes(term),
      )
    : favoriteItems;
  const emptyText = term
    ? (showFavoritesOnly ? 'No favorites match your search.' : 'No presets match your search.')
    : (showFavoritesOnly ? 'No favorites yet — tap the heart on a preset.' : 'No presets yet — be the first to share one.');

  const load = async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setLoadError('');
    try {
      let cursor = null;
      const all = [];
      do {
        const page = await base44.entities.LibraryPreset.filter({}, {
          sort: '-created_date',
          limit: 50,
          ...(cursor ? { cursor } : {}),
        });
        all.push(...page.items);
        cursor = page.has_more ? page.next_cursor : null;
      } while (cursor && all.length < 500);
      if (requestId === requestIdRef.current) setItems(all);
    } catch (e) {
      if (requestId === requestIdRef.current) setLoadError('Could not load the library.');
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  };

  const loadFavorites = async () => {
    try {
      const user = await base44.auth.me();
      const records = await base44.entities.LibraryFavorite.filter({});
      const mine = records.filter((record) => record.created_by_id === user.id);
      setFavorites(Object.fromEntries(mine.map((record) => [record.preset_id, record.id])));
    } catch (e) {
      // favorites are optional; the library still works without them
    }
  };

  useEffect(() => {
    load();
    loadFavorites();
  }, []);

  const toggleFavorite = async (preset) => {
    if (favoriteBusy) return;
    setFavoriteBusy(preset.id);
    try {
      const existing = favorites[preset.id];
      if (existing) {
        await base44.entities.LibraryFavorite.delete(existing);
        setFavorites((prev) => {
          const next = { ...prev };
          delete next[preset.id];
          return next;
        });
      } else {
        const record = await base44.entities.LibraryFavorite.create({ preset_id: preset.id });
        setFavorites((prev) => ({ ...prev, [preset.id]: record.id }));
      }
    } catch (e) {
      // leave the heart unchanged so the user can retry
    } finally {
      setFavoriteBusy(null);
    }
  };

  const applyLibraryPreset = (preset) => {
    setPresetError('');
    try {
      const parsed = JSON.parse(preset.preset_json);
      onUse(parsed);
    } catch (e) {
      setPresetError('This preset could not be loaded.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-white/10 bg-slate-950 shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 sticky top-0 bg-slate-950 z-10">
          <div className="flex items-center gap-2">
            <Library size={16} className="text-fuchsia-300" />
            <h2 className="text-sm font-semibold text-slate-100">Preset Library</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={18} /></button>
        </div>

        <div className="p-4 space-y-4">
          <SubmitPresetPanel currentConfig={currentConfig} onSubmitted={load} />

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name or author"
                className="w-full text-xs bg-slate-900 border border-white/10 rounded pl-8 pr-8 py-2 text-slate-200 outline-none placeholder:text-slate-600"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <button
              onClick={() => setShowFavoritesOnly((v) => !v)}
              className={`shrink-0 flex items-center gap-1.5 px-2.5 py-2 rounded-md text-xs border ${
                showFavoritesOnly
                  ? 'bg-fuchsia-500/20 border-fuchsia-500/30 text-fuchsia-300'
                  : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
              }`}
            >
              <Heart size={13} fill={showFavoritesOnly ? 'currentColor' : 'none'} /> Favorites
              <span className="text-[10px] text-slate-500">{Object.keys(favorites).length}</span>
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[11px] uppercase tracking-wide text-fuchsia-300 font-semibold">
                {showFavoritesOnly ? 'Your favorites' : 'Community presets'}
              </h3>
              <span className="text-[10px] text-slate-500">
                {term || showFavoritesOnly ? `${visibleItems.length} of ${items.length}` : `${items.length} loaded`}
              </span>
            </div>
            {presetError && <p className="text-[11px] text-red-400 mb-2">{presetError}</p>}
            {loading ? (
              <div className="py-8 flex justify-center"><Loader2 size={18} className="animate-spin text-fuchsia-300" /></div>
            ) : loadError ? (
              <p className="text-[11px] text-red-400 py-4">{loadError}</p>
            ) : visibleItems.length === 0 ? (
              <p className="text-[11px] text-slate-500 py-4">{emptyText}</p>
            ) : (
              <div className="space-y-2">
                {visibleItems.map((preset) => (
                  <LibraryPresetRow
                    key={preset.id}
                    preset={preset}
                    favorited={!!favorites[preset.id]}
                    favoriteBusy={favoriteBusy}
                    onToggleFavorite={toggleFavorite}
                    onUse={applyLibraryPreset}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}