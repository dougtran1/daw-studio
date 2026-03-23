export type TrackId = string;
export type ClipId = string;
export type EffectId = string;
export type ProjectId = string;

export type EffectType = 'reverb' | 'delay' | 'eq' | 'compressor' | 'distortion';

export interface Project {
  id: ProjectId;
  name: string;
  createdAt: number;
  updatedAt: number;
  tempo: number;
  sampleRate: number;
  tracks: Track[];
  masterVolume: number;
  loopStart: number;
  loopEnd: number;
  loopEnabled: boolean;
}

export interface Track {
  id: TrackId;
  name: string;
  color: string;
  order: number;
  volume: number;
  pan: number;
  muted: boolean;
  soloed: boolean;
  armed: boolean;
  clips: AudioClip[];
  effects: Effect[];
}

export interface AudioClip {
  id: ClipId;
  trackId: TrackId;
  name: string;
  startTime: number;
  duration: number;
  offset: number;
  audioBlobKey: string;
}

export interface Effect {
  id: EffectId;
  type: EffectType;
  bypassed: boolean;
  params: Record<string, number>;
}

export interface EffectParamDef {
  key: string;
  label: string;
  min: number;
  max: number;
  default: number;
  step: number;
  unit: string;
}

export const EFFECT_PARAM_DEFS: Record<EffectType, EffectParamDef[]> = {
  reverb: [
    { key: 'decay', label: 'Decay', min: 0.1, max: 10, default: 2.5, step: 0.1, unit: 's' },
    { key: 'mix', label: 'Dry/Wet', min: 0, max: 1, default: 0.3, step: 0.01, unit: '%' },
  ],
  delay: [
    { key: 'time', label: 'Time', min: 0.01, max: 2, default: 0.3, step: 0.01, unit: 's' },
    { key: 'feedback', label: 'Feedback', min: 0, max: 0.95, default: 0.4, step: 0.01, unit: '%' },
    { key: 'mix', label: 'Dry/Wet', min: 0, max: 1, default: 0.3, step: 0.01, unit: '%' },
  ],
  eq: [
    { key: 'lowGain', label: 'Low', min: -12, max: 12, default: 0, step: 0.5, unit: 'dB' },
    { key: 'midGain', label: 'Mid', min: -12, max: 12, default: 0, step: 0.5, unit: 'dB' },
    { key: 'midFreq', label: 'Mid Freq', min: 200, max: 8000, default: 1000, step: 10, unit: 'Hz' },
    { key: 'highGain', label: 'High', min: -12, max: 12, default: 0, step: 0.5, unit: 'dB' },
  ],
  compressor: [
    { key: 'threshold', label: 'Threshold', min: -60, max: 0, default: -24, step: 1, unit: 'dB' },
    { key: 'ratio', label: 'Ratio', min: 1, max: 20, default: 4, step: 0.5, unit: ':1' },
    { key: 'attack', label: 'Attack', min: 0, max: 1, default: 0.003, step: 0.001, unit: 's' },
    { key: 'release', label: 'Release', min: 0, max: 1, default: 0.25, step: 0.01, unit: 's' },
  ],
  distortion: [
    { key: 'amount', label: 'Drive', min: 0, max: 100, default: 20, step: 1, unit: '%' },
    { key: 'mix', label: 'Dry/Wet', min: 0, max: 1, default: 0.5, step: 0.01, unit: '%' },
  ],
};

export const TRACK_COLORS = [
  '#e94560', '#00b4d8', '#06d6a0', '#ffd166',
  '#ef476f', '#118ab2', '#073b4c', '#8338ec',
  '#ff6b6b', '#48bfe3', '#56cfe1', '#80ffdb',
];
