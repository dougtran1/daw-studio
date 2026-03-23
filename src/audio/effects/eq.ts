import type { EffectNode } from './index';
import type { EffectType } from '../../types';

export class EqEffect implements EffectNode {
  readonly type: EffectType = 'eq';
  readonly input: GainNode;
  readonly output: GainNode;

  private low: BiquadFilterNode;
  private mid: BiquadFilterNode;
  private high: BiquadFilterNode;
  private bypassed = false;
  private bypassGain: GainNode;

  constructor(ctx: AudioContext) {
    this.input = ctx.createGain();
    this.output = ctx.createGain();
    this.bypassGain = ctx.createGain();

    // Low shelf at 320 Hz
    this.low = ctx.createBiquadFilter();
    this.low.type = 'lowshelf';
    this.low.frequency.value = 320;
    this.low.gain.value = 0;

    // Mid peaking at 1 kHz
    this.mid = ctx.createBiquadFilter();
    this.mid.type = 'peaking';
    this.mid.frequency.value = 1000;
    this.mid.Q.value = 1;
    this.mid.gain.value = 0;

    // High shelf at 3.2 kHz
    this.high = ctx.createBiquadFilter();
    this.high.type = 'highshelf';
    this.high.frequency.value = 3200;
    this.high.gain.value = 0;

    // Chain: input → low → mid → high → output
    this.input.connect(this.low);
    this.low.connect(this.mid);
    this.mid.connect(this.high);
    this.high.connect(this.output);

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
      this.input.connect(this.low);
    }
  }

  setParam(key: string, value: number): void {
    if (key === 'lowGain') {
      this.low.gain.value = value;
    } else if (key === 'midGain') {
      this.mid.gain.value = value;
    } else if (key === 'midFreq') {
      this.mid.frequency.value = value;
    } else if (key === 'highGain') {
      this.high.gain.value = value;
    }
  }

  dispose(): void {
    this.input.disconnect();
    this.low.disconnect();
    this.mid.disconnect();
    this.high.disconnect();
    this.bypassGain.disconnect();
    this.output.disconnect();
  }
}
