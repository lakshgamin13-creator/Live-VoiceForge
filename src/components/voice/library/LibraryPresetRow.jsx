import { Download, Heart, Loader2 } from 'lucide-react';

export default function LibraryPresetRow({
  preset,
  favorited,
  favoriteBusy,
  onToggleFavorite,
  onUse,
}) {
  const channelCount = preset.channel_count || 0;
  const effectCount = preset.effect_count || 0;

  return (
    <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 p-3">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-slate-100 truncate">{preset.name}</div>
        <div className="text-[10px] text-slate-500">
          by {preset.author_name || 'Unknown'} · {channelCount} channel{channelCount === 1 ? '' : 's'} · {effectCount} effect{effectCount === 1 ? '' : 's'}
          {preset.created_date ? ` · ${new Date(preset.created_date).toLocaleDateString()}` : ''}
        </div>
      </div>
      <button
        onClick={() => onToggleFavorite(preset)}
        disabled={!!favoriteBusy}
        title={favorited ? 'Remove from favorites' : 'Add to favorites'}
        className={`shrink-0 p-1.5 rounded-md border disabled:opacity-40 ${
          favorited
            ? 'bg-fuchsia-500/20 border-fuchsia-500/30 text-fuchsia-300'
            : 'bg-white/5 border-white/10 text-slate-500 hover:text-fuchsia-300'
        }`}
      >
        {favoriteBusy === preset.id
          ? <Loader2 size={13} className="animate-spin" />
          : <Heart size={13} fill={favorited ? 'currentColor' : 'none'} />}
      </button>
      <button
        onClick={() => onUse(preset)}
        className="shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10"
      >
        <Download size={13} /> Use
      </button>
    </div>
  );
}