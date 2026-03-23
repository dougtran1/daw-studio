import type { EffectNode } from './index';
import type { EffectType } from '../../types';

export class DistortionEffect implements EffectNode {
  readonly type: EffectType = 'distortion';
  readonly input: GainNode;
  readonly output: GainNode;

  private dry: GainNode;
  private wet: GainNode;
  private shaper: WaveShaperNode;
  private bypassed = false;
  private bypassGain: GainNode;
  private amount = 20;
  private mix = 0.5;

  constructor(ctx: AudioContext) {
    this.input = ctx.createGain();
    this.output = ctx.createGain();
    this.dry = ctx.createGain();
    this.wet = ctx.createGain();
    this.shaper = ctx.createWaveShaper();
    this.bypassGain = ctx.createGain();

    this.shaper.oversample = '4x';
    this.updateCurve();

    // Dry path
    this.input.connect(this.dry);
    this.dry.connect(this.output);

    // Wet path
    this.input.connect(this.shaper);
    this.shaper.connect(this.wet);
    this.wet.connect(this.output);

    // Bypass path
    this.bypassGain.connect(this.output);

    this.applyMix();
  }

  private updateCurve(): void {
    const k = this.amount;
    const samples = 256;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((Math.PI + k) * x) / (Math.PI + k * Math.abs(x));
    }
    this.shaper.curve = curve;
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
      this.input.connect(this.shaper);
    }
  }

  setParam(key: string, value: number): void {
    if (key === 'amount') {
      this.amount = value;
      this.updateCurve();
    } else if (key === 'mix') {
      this.mix = value;
      this.applyMix();
    }
  }

  dispose(): void {
    this.input.disconnect();
    this.dry.disconnect();
    this.wet.disconnect();
    this.shaper.disconnect();
    this.bypassGain.disconnect();
    this.output.disconnect();
  }
}
