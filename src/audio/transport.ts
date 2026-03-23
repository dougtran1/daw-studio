import { audioEngine } from './engine';
import type { Track } from '../types';

export type TransportState = 'stopped' | 'playing' | 'recording';

export class Transport {
  private _state: TransportState = 'stopped';
  private _position = 0; // seconds
  private _startTime = 0; // AudioContext time when playback started
  private _startOffset = 0; // position when playback started
  private animFrameId: number | null = null;
  private onPositionUpdate: ((position: number) => void) | null = null;
  private onStateChange: ((state: TransportState) => void) | null = null;
  private audioBuffers: Map<string, AudioBuffer> = new Map();

  // Loop
  private _loopEnabled = false;
  private _loopStart = 0;
  private _loopEnd = 0;
  private _currentTracks: Track[] = [];

  get state(): TransportState {
    return this._state;
  }

  get position(): number {
    if (this._state === 'playing' || this._state === 'recording') {
      const ctx = audioEngine.context;
      if (ctx) {
        return this._startOffset + (ctx.currentTime - this._startTime);
      }
    }
    return this._position;
  }

  setOnPositionUpdate(cb: (position: number) => void): void {
    this.onPositionUpdate = cb;
  }

  setOnStateChange(cb: (state: TransportState) => void): void {
    this.onStateChange = cb;
  }

  setAudioBuffer(key: string, buffer: AudioBuffer): void {
    this.audioBuffers.set(key, buffer);
  }

  getAudioBuffer(key: string): AudioBuffer | undefined {
    return this.audioBuffers.get(key);
  }

  setLoop(enabled: boolean, start: number, end: number): void {
    this._loopEnabled = enabled;
    this._loopStart = start;
    this._loopEnd = end;
  }

  play(tracks: Track[]): void {
    const ctx = audioEngine.context;
    if (!ctx || this._state === 'playing') return;

    audioEngine.resume();
    this._currentTracks = tracks;

    this._startTime = ctx.currentTime;
    this._startOffset = this._position;
    this._state = 'playing';
    this.onStateChange?.('playing');

    this.scheduleClips(tracks, ctx);
    this.startPositionTracking();
  }

  private scheduleClips(tracks: Track[], ctx: AudioContext): void {
    for (const track of tracks) {
      if (track.muted) continue;
      const trackNode = audioEngine.getTrack(track.id);
      if (!trackNode) continue;

      for (const clip of track.clips) {
        const buffer = this.audioBuffers.get(clip.audioBlobKey);
        if (!buffer) continue;

        const clipEnd = clip.startTime + clip.duration;
        if (clipEnd <= this._position) continue;

        let when = ctx.currentTime;
        let offset = clip.offset;
        let duration = clip.duration;

        if (clip.startTime > this._position) {
          when += clip.startTime - this._position;
        } else {
          const elapsed = this._position - clip.startTime;
          offset += elapsed;
          duration -= elapsed;
        }

        // If loop enabled, clamp duration to loop end
        if (this._loopEnabled && this._loopEnd > this._loopStart) {
          const timeUntilLoopEnd = this._loopEnd - Math.max(clip.startTime, this._position);
          if (timeUntilLoopEnd > 0) {
            duration = Math.min(duration, timeUntilLoopEnd);
          }
        }

        if (duration > 0) {
          trackNode.scheduleClip(ctx, buffer, when, offset, duration);
        }
      }
    }
  }

  pause(): void {
    if (this._state !== 'playing' && this._state !== 'recording') return;
    this._position = this.position;
    this._state = 'stopped';
    this.onStateChange?.('stopped');
    audioEngine.stopAllTracks();
    this.stopPositionTracking();
  }

  stop(): void {
    this._position = 0;
    this._state = 'stopped';
    this.onStateChange?.('stopped');
    audioEngine.stopAllTracks();
    this.stopPositionTracking();
    this.onPositionUpdate?.(0);
  }

  seek(position: number): void {
    const wasPlaying = this._state === 'playing';
    if (wasPlaying) {
      audioEngine.stopAllTracks();
    }
    this._position = Math.max(0, position);
    this.onPositionUpdate?.(this._position);
  }

  private startPositionTracking(): void {
    const tick = () => {
      if (this._state === 'playing' || this._state === 'recording') {
        const pos = this.position;

        // Loop handling
        if (
          this._state === 'playing' &&
          this._loopEnabled &&
          this._loopEnd > this._loopStart &&
          pos >= this._loopEnd
        ) {
          // Jump back to loop start
          audioEngine.stopAllTracks();
          this._position = this._loopStart;
          const ctx = audioEngine.context;
          if (ctx) {
            this._startTime = ctx.currentTime;
            this._startOffset = this._loopStart;
            this.scheduleClips(this._currentTracks, ctx);
          }
          this.onPositionUpdate?.(this._loopStart);
        } else {
          this.onPositionUpdate?.(pos);
        }

        this.animFrameId = requestAnimationFrame(tick);
      }
    };
    this.animFrameId = requestAnimationFrame(tick);
  }

  private stopPositionTracking(): void {
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  dispose(): void {
    this.stop();
    this.audioBuffers.clear();
    this.onPositionUpdate = null;
    this.onStateChange = null;
  }
}

export const transport = new Transport();
