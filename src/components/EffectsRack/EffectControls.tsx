import { useCallback } from 'react';
import type { Effect } from '../../types';
import { EFFECT_PARAM_DEFS } from '../../types';
import { useProjectStore } from '../../store/project-store';
import { Knob } from '../common/Knob';

interface EffectControlsProps {
  trackId: string;
  effect: Effect;
}

export function EffectControls({ trackId, effect }: EffectControlsProps) {
  const setEffectParam = useProjectStore((s) => s.setEffectParam);
  const paramDefs = EFFECT_PARAM_DEFS[effect.type];

  return (
    <div className="flex flex-wrap gap-3 px-2 pb-2">
      {paramDefs.map((def) => (
        <ParamKnob
          key={def.key}
          trackId={trackId}
          effectId={effect.id}
          paramKey={def.key}
          label={def.label}
          value={effect.params[def.key] ?? def.default}
          min={def.min}
          max={def.max}
          unit={def.unit}
          setEffectParam={setEffectParam}
        />
      ))}
    </div>
  );
}

function ParamKnob({
  trackId,
  effectId,
  paramKey,
  label,
  value,
  min,
  max,
  unit,
  setEffectParam,
}: {
  trackId: string;
  effectId: string;
  paramKey: string;
  label: string;
  value: number;
  min: number;
  max: number;
  unit: string;
  setEffectParam: (trackId: string, effectId: string, key: string, value: number) => void;
}) {
  const onChange = useCallback(
    (v: number) => setEffectParam(trackId, effectId, paramKey, v),
    [trackId, effectId, paramKey, setEffectParam]
  );

  const formatValue = (v: number): string => {
    if (unit === '%') return `${Math.round(v * 100)}%`;
    if (unit === 'Hz' && v >= 1000) return `${(v / 1000).toFixed(1)}k`;
    if (unit === 's' && v < 0.1) return `${(v * 1000).toFixed(0)}ms`;
    if (unit === 's') return `${v.toFixed(2)}s`;
    if (unit === 'dB') return `${v > 0 ? '+' : ''}${v.toFixed(1)}`;
    if (unit === ':1') return `${v.toFixed(1)}:1`;
    return v.toFixed(1);
  };

  return (
    <div className="flex flex-col items-center gap-0.5">
      <Knob value={value} onChange={onChange} min={min} max={max} size={32} />
      <span className="text-[8px] text-[var(--text-secondary)] leading-tight">
        {formatValue(value)}
      </span>
      <span className="text-[8px] text-[var(--text-secondary)] opacity-60 leading-tight">
        {label}
      </span>
    </div>
  );
}
