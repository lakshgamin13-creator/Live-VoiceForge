import { GripVertical } from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import EffectCard from './EffectCard';
import { bindingLabel } from '@/lib/keyboard/keybinds';

export default function EffectsRack({ channel, onRemoveEffect, onToggleEffect, onUpdateEffectParams, onReorderEffects, keybinds }) {
  if (!channel) {
    return (
      <div className="px-5 py-10 text-center text-slate-500 text-sm border-b border-white/10">
        Select a voice channel below to edit its effects.
      </div>
    );
  }

  return (
    <div className="border-b border-white/10 bg-slate-950/60 px-5 py-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="w-2 h-2 rounded-full" style={{ background: channel.color }} />
        <h2 className="text-sm font-semibold text-white">{channel.name} — Effects</h2>
        <span className="text-[11px] text-slate-500 ml-1">({channel.effects.length} effect{channel.effects.length !== 1 ? 's' : ''})</span>
      </div>

      {channel.effects.length === 0 ? (
        <p className="text-xs text-slate-500 py-6 text-center">No effects on this channel — use the Presets / Effect buttons above to add one.</p>
      ) : (
        <DragDropContext onDragEnd={(r) => onReorderEffects && onReorderEffects(r.source.index, r.destination?.index)}>
          <Droppable droppableId="effects">
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps} className="flex flex-col gap-3">
                {channel.effects.map((fx, index) => (
                  <Draggable key={fx.id} draggableId={fx.id} index={index}>
                    {(prov) => (
                      <div ref={prov.innerRef} {...prov.draggableProps} className="flex gap-2 items-stretch">
                        <span
                          {...prov.dragHandleProps}
                          className="cursor-grab active:cursor-grabbing text-slate-600 hover:text-slate-400 flex items-center pt-3"
                          title="Drag to reorder"
                        >
                          <GripVertical size={16} />
                        </span>
                        <div className="flex-1">
                          <EffectCard
                            effect={fx}
                            kbdLabel={bindingLabel(keybinds, 'fx', index)}
                            onToggle={() => onToggleEffect(fx.id)}
                            onRemove={() => onRemoveEffect(fx.id)}
                            onParamsChange={(params) => onUpdateEffectParams(fx.id, params)}
                          />
                        </div>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      )}
    </div>
  );
}