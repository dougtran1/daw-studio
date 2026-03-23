import type { EffectNode } from './effects';
import { createEffect } from './effects';
import type { EffectType, EffectId } from '../types';

export class TrackNode {
  private ctx: AudioContext;
  private destination: AudioNode;
  private inputGain: GainNode;
  private panner: StereoPannerNode;
  private gain: GainNode;
  private analyser: AnalyserNode;
  private sources: AudioBufferSourceNode[] = [];
  private _muted = false;

  // Effect chain: effects are inserted between inputGain and panner
  private effectChain: { id: EffectId; node: EffectNode }[] = [];

  constructor(ctx: AudioContext, destination: AudioNode) {
    this.ctx = ctx;
    this.destination = destination;
    this.inputGain = ctx.createGain();
    this.panner = ctx.createStereoPanner();
    this.gain = ctx.createGain();
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;

    // Chain: input → [effects] → panner → gain → analyser → destination
    this.inputGain.connect(this.panner);
    this.panner.connect(this.gain);
    this.gain.connect(this.analyser);
    this.analyser.connect(destination);
  }

  get analyserNode(): AnalyserNode {
    return this.analyser;
  }

  scheduleClip(
    ctx: AudioContext,
    buffer: AudioBuffer,
    when: number,
    offset: number,
    duration: number
  ): AudioBufferSourceNode {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.inputGain);
    source.start(when, offset, duration);

    this.sources.push(source);
    source.onended = () => {
      const idx = this.sources.indexOf(source);
      if (idx !== -1) this.sources.splice(idx, 1);
    };

    return source;
  }

  stopAll(): void {
    for (const source of [...this.sources]) {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // Already stopped
      }
    }
    this.sources = [];
  }

  setVolume(value: number): void {
    this.gain.gain.value = this._muted ? 0 : value;
  }

  setPan(value: number): void {
    this.panner.pan.value = value;
  }

  setMute(muted: boolean): void {
    this._muted = muted;
    if (muted) {
      this.gain.gain.value = 0;
    }
  }

  getAnalyserData(): Float32Array {
    const data = new Float32Array(this.analyser.frequencyBinCount);
    this.analyser.getFloatTimeDomainData(data);
    return data;
  }

  getPeakLevel(): number {
    const data = this.getAnalyserData();
    let peak = 0;
    for (let i = 0; i < data.length; i++) {
      const abs = Math.abs(data[i]);
      if (abs > peak) peak = abs;
    }
    return peak;
  }

  // --- Effect chain management ---

  addEffect(id: EffectId, type: EffectType): void {
    const node = createEffect(this.ctx, type);
    this.effectChain.push({ id, node });
    this.rewireChain();
  }

  removeEffect(effectId: EffectId): void {
    const idx = this.effectChain.findIndex((e) => e.id === effectId);
    if (idx === -1) return;
    this.effectChain[idx].node.dispose();
    this.effectChain.splice(idx, 1);
    this.rewireChain();
  }

  setEffectBypassed(effectId: EffectId, bypassed: boolean): void {
    const entry = this.effectChain.find((e) => e.id === effectId);
    entry?.node.setBypassed(bypassed);
  }

  setEffectParam(effectId: EffectId, key: string, value: number): void {
    const entry = this.effectChain.find((e) => e.id === effectId);
    entry?.node.setParam(key, value);
  }

  reorderEffects(orderedIds: EffectId[]): void {
    const reordered: typeof this.effectChain = [];
    for (const id of orderedIds) {
      const entry = this.effectChain.find((e) => e.id === id);
      if (entry) reordered.push(entry);
    }
    this.effectChain = reordered;
    this.rewireChain();
  }

  private rewireChain(): void {
    // Disconnect everything from inputGain forward to panner
    this.inputGain.disconnect();
    for (const entry of this.effectChain) {
      entry.node.output.disconnect();
    }

    if (this.effectChain.length === 0) {
      // Direct: input → panner
      this.inputGain.connect(this.panner);
    } else {
      // input → first effect
      this.inputGain.connect(this.effectChain[0].node.input);
      // Chain effects together
      for (let i = 0; i < this.effectChain.length - 1; i++) {
        this.effectChain[i].node.output.connect(this.effectChain[i + 1].node.input);
      }
      // Last effect → panner
      this.effectChain[this.effectChain.length - 1].node.output.connect(this.panner);
    }
  }

  dispose(): void {
    this.stopAll();
    for (const entry of this.effectChain) {
      entry.node.dispose();
    }
    this.effectChain = [];
    this.inputGain.disconnect();
    this.panner.disconnect();
    this.gain.disconnect();
    this.analyser.disconnect();
  }
}
