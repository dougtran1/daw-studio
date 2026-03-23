import { TrackNode } from './track-node';
import type { TrackId } from '../types';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain!: GainNode;
  private masterAnalyser!: AnalyserNode;
  private tracks: Map<TrackId, TrackNode> = new Map();

  get context(): AudioContext | null {
    return this.ctx;
  }

  get currentTime(): number {
    return this.ctx?.currentTime ?? 0;
  }

  get sampleRate(): number {
    return this.ctx?.sampleRate ?? 44100;
  }

  get masterAnalyserNode(): AnalyserNode | null {
    return this.masterAnalyser ?? null;
  }

  async init(): Promise<AudioContext> {
    if (this.ctx) return this.ctx;

    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterAnalyser = this.ctx.createAnalyser();
    this.masterAnalyser.fftSize = 256;

    this.masterGain.connect(this.masterAnalyser);
    this.masterAnalyser.connect(this.ctx.destination);

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    return this.ctx;
  }

  async resume(): Promise<void> {
    if (this.ctx?.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  async suspend(): Promise<void> {
    if (this.ctx?.state === 'running') {
      await this.ctx.suspend();
    }
  }

  setMasterVolume(value: number): void {
    if (this.masterGain) {
      this.masterGain.gain.value = value;
    }
  }

  createTrack(id: TrackId): TrackNode {
    if (!this.ctx) throw new Error('AudioEngine not initialized');
    const trackNode = new TrackNode(this.ctx, this.masterGain);
    this.tracks.set(id, trackNode);
    return trackNode;
  }

  getTrack(id: TrackId): TrackNode | undefined {
    return this.tracks.get(id);
  }

  removeTrack(id: TrackId): void {
    const track = this.tracks.get(id);
    if (track) {
      track.dispose();
      this.tracks.delete(id);
    }
  }

  stopAllTracks(): void {
    for (const track of this.tracks.values()) {
      track.stopAll();
    }
  }

  async decodeAudioFile(file: File): Promise<AudioBuffer> {
    if (!this.ctx) throw new Error('AudioEngine not initialized');
    const arrayBuffer = await file.arrayBuffer();
    return this.ctx.decodeAudioData(arrayBuffer);
  }

  async decodeArrayBuffer(buffer: ArrayBuffer): Promise<AudioBuffer> {
    if (!this.ctx) throw new Error('AudioEngine not initialized');
    return this.ctx.decodeAudioData(buffer);
  }

  dispose(): void {
    this.stopAllTracks();
    for (const track of this.tracks.values()) {
      track.dispose();
    }
    this.tracks.clear();
    this.ctx?.close();
    this.ctx = null;
  }
}

export const audioEngine = new AudioEngine();
