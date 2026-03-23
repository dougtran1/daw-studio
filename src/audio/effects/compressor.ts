import type { EffectNode } from './index';
import type { EffectType } from '../../types';

export class CompressorEffect implements EffectNode {
  readonly type: EffectType = 'compressor';
  readonly input: GainNode;
  readonly output: GainNode;

  private comp: DynamicsCompressorNode;
  private bypassed = false;
  private bypassGain: GainNode;

  constructor(ctx: AudioContext) {
    this.input = ctx.createGain();
    this.output = ctx.createGain();
    this.bypassGain = ctx.createGain();

    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -24;
    this.comp.ratio.value = 4;
    this.comp.attack.value = 0.003;
    this.comp.release.value = 0.25;

    // Chain: input → compressor → output
    this.input.connect(this.comp);
    this.comp.connect(this.output);

    // Bypass path
    this.bypassGain.connect(this.output);
  }

  setBypassed(bypassed: boolean): void {
    this.bypassed = bypassed;
    if (bypassed) {
      this.input.disconnect();
      this.input.connect(this.bypassGain);
    } else {
      this.input.disconnect();
      this.input.connect(this.comp);
    }
  }

  setParam(key: string, value: number): void {
    if (key === 'threshold') {
      this.comp.threshold.value = value;
    } else if (key === 'ratio') {
      this.comp.ratio.value = value;
    } else if (key === 'attack') {
      this.comp.attack.value = value;
    } else if (key === 'release') {
      this.comp.release.value = value;
    }
  }

  dispose(): void {
    this.input.disconnect();
    this.comp.disconnect();
    this.bypassGain.disconnect();
    this.output.disconnect();
  }
}
