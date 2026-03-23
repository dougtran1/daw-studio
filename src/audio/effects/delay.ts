import type { EffectNode } from './index';
import type { EffectType } from '../../types';

export class DelayEffect implements EffectNode {
  readonly type: EffectType = 'delay';
  readonly input: GainNode;
  readonly output: GainNode;

  private dry: GainNode;
  private wet: GainNode;
  private delayNode: DelayNode;
  private feedback: GainNode;
  private bypassed = false;
  private bypassGain: GainNode;
  private mix = 0.3;

  constructor(ctx: AudioContext) {
    this.input = ctx.createGain();
    this.output = ctx.createGain();
    this.dry = ctx.createGain();
    this.wet = ctx.createGain();
    this.delayNode = ctx.createDelay(5);
    this.feedback = ctx.createGain();
    this.bypassGain = ctx.createGain();

    this.delayNode.delayTime.value = 0.3;
    this.feedback.gain.value = 0.4;

    // Dry path
    this.input.connect(this.dry);
    this.dry.connect(this.output);

    // Wet path: input → delay → wet → output
    //                    ↑← feedback ←↓
    this.input.connect(this.delayNode);
    this.delayNode.connect(this.wet);
    this.delayNode.connect(this.feedback);
    this.feedback.connect(this.delayNode);
    this.wet.connect(this.output);

    // Bypass path
    this.bypassGain.connect(this.output);

    this.applyMix();
  }

  private applyMix(): void {
    this.dry.gain.value = 1 - this.mix;
    this.wet.gain.value = this.mix;
  }

  setBypassed(bypassed: boolean): void {
    this.bypassed = bypassed;
    if (bypassed) {
      this.input.disconnect();
      this.input.connect(this.bypassGain);
    } else {
      this.input.disconnect();
      this.input.connect(this.dry);
      this.input.connect(this.delayNode);
    }
  }

  setParam(key: string, value: number): void {
    if (key === 'time') {
      this.delayNode.delayTime.value = value;
    } else if (key === 'feedback') {
      this.feedback.gain.value = value;
    } else if (key === 'mix') {
      this.mix = value;
      this.applyMix();
    }
  }

  dispose(): void {
    this.input.disconnect();
    this.dry.disconnect();
    this.wet.disconnect();
    this.delayNode.disconnect();
    this.feedback.disconnect();
    this.bypassGain.disconnect();
    this.output.disconnect();
  }
}
