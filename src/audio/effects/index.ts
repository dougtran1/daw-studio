import type { EffectType } from '../../types';
import { ReverbEffect } from './reverb';
import { DelayEffect } from './delay';
import { EqEffect } from './eq';
import { CompressorEffect } from './compressor';
import { DistortionEffect } from './distortion';

export interface EffectNode {
  readonly type: EffectType;
  readonly input: AudioNode;
  readonly output: AudioNode;
  setBypassed(bypassed: boolean): void;
  setParam(key: string, value: number): void;
  dispose(): void;
}

export function createEffect(ctx: AudioContext, type: EffectType): EffectNode {
  switch (type) {
    case 'reverb':
      return new ReverbEffect(ctx);
    case 'delay':
      return new DelayEffect(ctx);
    case 'eq':
      return new EqEffect(ctx);
    case 'compressor':
      return new CompressorEffect(ctx);
    case 'distortion':
      return new DistortionEffect(ctx);
  }
}
