import { useCallback, useState } from 'react';
import { useProjectStore } from '../../store/project-store';
import { useUIStore } from '../../store/ui-store';
import type { EffectType } from '../../types';
import { EffectSlot } from './EffectSlot';

const EFFECT_TYPES: { type: EffectType; label: string }[] = [
  { type: 'eq', label: 'EQ' },
  { type: 'compressor', label: 'Comp' },
  { type: 'reverb', label: 'Reverb' },
  { type: 'delay', label: 'Delay' },
  { type: 'distortion', label: 'Dist' },
];

export function EffectsRack() {
  const selectedTrackId = useProjectStore((s) => s.selectedTrackId);
  const tracks = useProjectStore((s) => s.project.tracks);
  const addEffect = useProjectStore((s) => s.addEffect);
  const reorderEffects = useProjectStore((s) => s.reorderEffects);
  const toggleEffectsRack = useUIStore((s) => s.toggleEffectsRack);

  const track = tracks.find((t) => t.id === selectedTrackId);

  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragTo, setDragTo] = useState<number | null>(null);

  const handleDragStart = useCallback((index: number) => {
    setDragFrom(index);
  }, []);

  const handleDragOver = useCallback((index: number) => {
    setDragTo(index);
  }, []);

  const handleDragEnd = useCallback(() => {
    if (track && dragFrom !== null && dragTo !== null && dragFrom !== dragTo) {
      const ids = track.effects.map((e) => e.id);
      const [moved] = ids.splice(dragFrom, 1);
      ids.splice(dragTo, 0, moved);
      reorderEffects(track.id, ids);
    }
    setDragFrom(null);
    setDragTo(null);
  }, [track, dragFrom, dragTo, reorderEffects]);

  const handleAddEffect = useCallback(
    (type: EffectType) => {
      if (!track) return;
      addEffect(track.id, type);
    },
    [track, addEffect]
  );

  return (
    <div
      className="flex flex-col shrink-0 border-l border-[var(--track-border)]"
      style={{ width: 220, backgroundColor: 'var(--bg-secondary)' }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[var(--track-border)]">
        <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
          Effects
        </span>
        <button
          onClick={toggleEffectsRack}
          className="text-[var(--text-secondary)] hover:text-white text-sm leading-none"
          title="Close"
        >
          ×
        </button>
      </div>

      {!track ? (
        <div className="flex-1 flex items-center justify-center px-4">
          <p className="text-[11px] text-[var(--text-secondary)] text-center">
            Select a track to view its effects
          </p>
        </div>
      ) : (
        <>
          {/* Track name */}
          <div
            className="px-3 py-1.5 border-b border-[var(--track-border)]"
            style={{ borderLeft: `3px solid ${track.color}` }}
          >
            <span className="text-[11px] font-medium">{track.name}</span>
            <span className="text-[9px] text-[var(--text-secondary)] ml-2">
              {track.effects.length} effect{track.effects.length !== 1 ? 's' : ''}
            </span>
          </div>

          {/* Add effect buttons */}
          <div className="flex flex-wrap gap-1 px-2 py-2 border-b border-[var(--track-border)]">
            {EFFECT_TYPES.map(({ type, label }) => (
              <button
                key={type}
                onClick={() => handleAddEffect(type)}
                className="px-2 py-0.5 text-[9px] font-medium rounded bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-white hover:bg-[var(--accent)] transition-colors"
              >
                + {label}
              </button>
            ))}
          </div>

          {/* Effect slots */}
          <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1.5">
            {track.effects.length === 0 ? (
              <p className="text-[10px] text-[var(--text-secondary)] text-center py-4 opacity-60">
                No effects — click a button above to add one
              </p>
            ) : (
              track.effects.map((fx, i) => (
                <EffectSlot
                  key={fx.id}
                  trackId={track.id}
                  effect={fx}
                  index={i}
                  onDragStart={handleDragStart}
                  onDragOver={handleDragOver}
                  onDragEnd={handleDragEnd}
                />
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
