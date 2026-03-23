import { useCallback, useState } from 'react';
import type { Effect } from '../../types';
import { useProjectStore } from '../../store/project-store';
import { EffectControls } from './EffectControls';

interface EffectSlotProps {
  trackId: string;
  effect: Effect;
  index: number;
  onDragStart: (index: number) => void;
  onDragOver: (index: number) => void;
  onDragEnd: () => void;
}

const EFFECT_LABELS: Record<string, string> = {
  reverb: 'Reverb',
  delay: 'Delay',
  eq: '3-Band EQ',
  compressor: 'Compressor',
  distortion: 'Distortion',
};

export function EffectSlot({
  trackId,
  effect,
  index,
  onDragStart,
  onDragOver,
  onDragEnd,
}: EffectSlotProps) {
  const toggleBypass = useProjectStore((s) => s.toggleEffectBypass);
  const removeEffect = useProjectStore((s) => s.removeEffect);
  const [expanded, setExpanded] = useState(true);

  const handleToggleBypass = useCallback(
    () => toggleBypass(trackId, effect.id),
    [trackId, effect.id, toggleBypass]
  );

  const handleRemove = useCallback(
    () => removeEffect(trackId, effect.id),
    [trackId, effect.id, removeEffect]
  );

  return (
    <div
      className="rounded border"
      style={{
        backgroundColor: 'var(--bg-primary)',
        borderColor: effect.bypassed ? 'var(--track-border)' : 'var(--accent)',
        opacity: effect.bypassed ? 0.6 : 1,
      }}
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver(index);
      }}
      onDragEnd={onDragEnd}
    >
      {/* Header */}
      <div className="flex items-center gap-1 px-2 py-1">
        {/* Drag handle */}
        <span className="text-[10px] text-[var(--text-secondary)] cursor-grab mr-1">⠿</span>

        {/* Name */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex-1 text-left text-[10px] font-bold uppercase tracking-wider"
          style={{ color: effect.bypassed ? 'var(--text-secondary)' : 'var(--accent)' }}
        >
          {EFFECT_LABELS[effect.type] ?? effect.type}
        </button>

        {/* Bypass */}
        <button
          onClick={handleToggleBypass}
          className={`w-5 h-4 text-[8px] font-bold rounded ${
            effect.bypassed
              ? 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
              : 'bg-[var(--accent)] text-white'
          }`}
          title={effect.bypassed ? 'Enable' : 'Bypass'}
        >
          ON
        </button>

        {/* Remove */}
        <button
          onClick={handleRemove}
          className="w-4 h-4 text-[9px] text-[var(--text-secondary)] hover:text-red-400"
          title="Remove effect"
        >
          ×
        </button>
      </div>

      {/* Controls */}
      {expanded && <EffectControls trackId={trackId} effect={effect} />}
    </div>
  );
}
