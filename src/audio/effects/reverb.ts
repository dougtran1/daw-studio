import type { EffectNode } from './index';
import type { EffectType } from '../../types';

export class ReverbEffect implements EffectNode {
  readonly type: EffectType = 'reverb';
  readonly input: GainNode;
  readonly output: GainNode;

  private ctx: AudioContext;
  private dry: GainNode;
  private wet: GainNode;
  private convolver: ConvolverNode;
  private bypassed = false;
  private bypassGain: GainNode;
  private decay = 2.5;
  private mix = 0.3;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.input = ctx.createGain();
    this.output = ctx.createGain();
    this.dry = ctx.createGain();
    this.wet = ctx.createGain();
    this.convolver = ctx.createConvolver();
    this.bypassGain = ctx.createGain();

    // Dry path
    this.input.connect(this.dry);
    this.dry.connect(this.output);

    // Wet path
    this.input.connect(this.convolver);
    this.convolver.connect(this.wet);
    this.wet.connect(this.output);

    // Bypass path (disconnected by default)
    this.bypassGain.connect(this.output);

    this.applyMix();
    this.generateIR();
  }

  private generateIR(): void {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * this.decay);
    const ir = this.ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
      }
    }

    this.convolver.buffer = ir;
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
      this.input.connect(this.convolver);
    }
  }

  setParam(key: string, value: number): void {
    if (key === 'decay') {
      this.decay = value;
      this.generateIR();
    } else if (key === 'mix') {
      this.mix = value;
      this.applyMix();
    }
  }

  dispose(): void {
    this.input.disconnect();
    this.dry.disconnect();
    this.wet.disconnect();
    this.convolver.disconnect();
    this.bypassGain.disconnect();
    this.output.disconnect();
  }
}
