import { Trash2, GripVertical } from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import Meter from './Meter';
import VadLight from './VadLight';
import KbdBadge from './KbdBadge';
import { bindingLabel } from '@/lib/keyboard/keybinds';

const reorder = (list, from, to) => {
  if (from == null || to == null || from === to) return list;
  const r = [...list];
  const [m] = r.splice(from, 1);
  r.splice(to, 0, m);
  return r;
};

// Audacity-style track list: one row per voice channel, click to select and edit
// in the Effects Rack above. Rows are drag-reorderable via the grip handle, each
// row shows a voice-activity light and its toggle-mute shortcut badge.
export default function TrackList({ channels, selectedId, onSelect, onChange, onRemove, getAnalyser, keybinds, onReorder }) {
  return (
    <DragDropContext onDragEnd={(r) => onReorder && onReorder(reorder(channels, r.source.index, r.destination?.index))}>
      <Droppable droppableId="channels">
        {(provided) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className="divide-y divide-white/5 border border-white/5 rounded-lg bg-slate-950/40"
          >
            {channels.map((ch, index) => (
              <Draggable key={ch.id} draggableId={ch.id} index={index}>
                {(prov) => (
                  <div
                    ref={prov.innerRef}
                    {...prov.draggableProps}
                    onClick={() => onSelect(ch.id)}
                    className={`flex items-center gap-2 px-3 py-3 cursor-pointer transition-colors ${
                      selectedId === ch.id ? 'bg-fuchsia-500/10' : 'hover:bg-white/5'
                    }`}
                    style={{ ...prov.draggableProps.style, borderLeft: `3px solid ${selectedId === ch.id ? ch.color : 'transparent'}` }}
                  >
                    <span
                      {...prov.dragHandleProps}
                      className="cursor-grab active:cursor-grabbing text-slate-600 hover:text-slate-400 shrink-0"
                      title="Drag to reorder"
                    >
                      <GripVertical size={14} />
                    </span>
                    <VadLight getAnalyser={getAnalyser(ch.id)} color={ch.color} />
                    <KbdBadge label={bindingLabel(keybinds, 'ch', index)} title="Toggle mute shortcut" />
                    <input
                      value={ch.name}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => onChange({ ...ch, name: e.target.value })}
                      className="bg-transparent text-sm font-medium text-white outline-none w-28 focus:bg-white/5 rounded px-1"
                    />
                    <button
                      onClick={(e) => { e.stopPropagation(); onChange({ ...ch, enabled: !ch.enabled }); }}
                      className={`text-[10px] px-2 py-1 rounded ${ch.enabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700/50 text-slate-400'}`}
                    >
                      {ch.enabled ? 'ON' : 'MUTE'}
                    </button>

                    <div className="flex-1 max-w-xs">
                      <Meter getAnalyser={getAnalyser(ch.id)} color={ch.color} />
                    </div>

                    <label className="flex items-center gap-1 text-[10px] text-slate-500">
                      Pan
                      <input
                        type="range" min={-1} max={1} step={0.05} value={ch.pan}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => onChange({ ...ch, pan: parseFloat(e.target.value) })}
                        className="w-14 accent-[var(--accent-slider)]"
                      />
                    </label>
                    <label className="flex items-center gap-1 text-[10px] text-slate-500">
                      Vol
                      <input
                        type="range" min={0} max={1.5} step={0.01} value={ch.volume}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => onChange({ ...ch, volume: parseFloat(e.target.value) })}
                        className="w-14 accent-[var(--accent-slider)]"
                      />
                    </label>

                    <button onClick={(e) => { e.stopPropagation(); onRemove(ch.id); }} className="text-slate-500 hover:text-red-400 p-1">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
}