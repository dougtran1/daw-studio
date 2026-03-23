import { create } from 'zustand';
import { nanoid } from 'nanoid';
import type { Project, Track, AudioClip, Effect, TrackId, ClipId, EffectId, EffectType } from '../types';
import { TRACK_COLORS, EFFECT_PARAM_DEFS } from '../types';

interface ProjectState {
  project: Project;
  selectedTrackId: TrackId | null;

  // Project actions
  setProjectName: (name: string) => void;
  setTempo: (tempo: number) => void;
  setMasterVolume: (volume: number) => void;

  // Track actions
  addTrack: (name?: string) => Track;
  removeTrack: (id: TrackId) => void;
  updateTrack: (id: TrackId, updates: Partial<Track>) => void;
  selectTrack: (id: TrackId | null) => void;

  // Clip actions
  addClip: (trackId: TrackId, clip: Omit<AudioClip, 'id' | 'trackId'>) => AudioClip;
  removeClip: (trackId: TrackId, clipId: ClipId) => void;
  updateClip: (trackId: TrackId, clipId: ClipId, updates: Partial<AudioClip>) => void;

  // Mixing actions
  setTrackVolume: (id: TrackId, volume: number) => void;
  setTrackPan: (id: TrackId, pan: number) => void;
  toggleMute: (id: TrackId) => void;
  toggleSolo: (id: TrackId) => void;
  toggleArm: (id: TrackId) => void;

  // Loop actions
  setLoopRegion: (start: number, end: number) => void;
  toggleLoop: () => void;

  // Effect actions
  addEffect: (trackId: TrackId, type: EffectType) => Effect;
  removeEffect: (trackId: TrackId, effectId: EffectId) => void;
  toggleEffectBypass: (trackId: TrackId, effectId: EffectId) => void;
  setEffectParam: (trackId: TrackId, effectId: EffectId, key: string, value: number) => void;
  reorderEffects: (trackId: TrackId, orderedIds: EffectId[]) => void;
}

function createDefaultProject(): Project {
  return {
    id: nanoid(),
    name: 'Untitled Project',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    tempo: 120,
    sampleRate: 44100,
    tracks: [],
    masterVolume: 1,
    loopStart: 0,
    loopEnd: 0,
    loopEnabled: false,
  };
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  project: createDefaultProject(),
  selectedTrackId: null,

  setProjectName: (name) =>
    set((s) => ({ project: { ...s.project, name, updatedAt: Date.now() } })),

  setTempo: (tempo) =>
    set((s) => ({ project: { ...s.project, tempo, updatedAt: Date.now() } })),

  setMasterVolume: (volume) =>
    set((s) => ({ project: { ...s.project, masterVolume: volume, updatedAt: Date.now() } })),

  addTrack: (name) => {
    const { project } = get();
    const trackNum = project.tracks.length + 1;
    const track: Track = {
      id: nanoid(),
      name: name ?? `Track ${trackNum}`,
      color: TRACK_COLORS[(trackNum - 1) % TRACK_COLORS.length],
      order: trackNum - 1,
      volume: 0.8,
      pan: 0,
      muted: false,
      soloed: false,
      armed: false,
      clips: [],
      effects: [],
    };
    set((s) => ({
      project: {
        ...s.project,
        tracks: [...s.project.tracks, track],
        updatedAt: Date.now(),
      },
    }));
    return track;
  },

  removeTrack: (id) =>
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.filter((t) => t.id !== id),
        updatedAt: Date.now(),
      },
      selectedTrackId: s.selectedTrackId === id ? null : s.selectedTrackId,
    })),

  updateTrack: (id, updates) =>
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
        updatedAt: Date.now(),
      },
    })),

  selectTrack: (id) => set({ selectedTrackId: id }),

  addClip: (trackId, clipData) => {
    const clip: AudioClip = {
      ...clipData,
      id: nanoid(),
      trackId,
    };
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) =>
          t.id === trackId ? { ...t, clips: [...t.clips, clip] } : t
        ),
        updatedAt: Date.now(),
      },
    }));
    return clip;
  },

  removeClip: (trackId, clipId) =>
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) =>
          t.id === trackId
            ? { ...t, clips: t.clips.filter((c) => c.id !== clipId) }
            : t
        ),
        updatedAt: Date.now(),
      },
    })),

  updateClip: (trackId, clipId, updates) =>
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) =>
          t.id === trackId
            ? {
                ...t,
                clips: t.clips.map((c) => (c.id === clipId ? { ...c, ...updates } : c)),
              }
            : t
        ),
        updatedAt: Date.now(),
      },
    })),

  setTrackVolume: (id, volume) =>
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) => (t.id === id ? { ...t, volume } : t)),
      },
    })),

  setTrackPan: (id, pan) =>
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) => (t.id === id ? { ...t, pan } : t)),
      },
    })),

  toggleMute: (id) =>
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) =>
          t.id === id ? { ...t, muted: !t.muted } : t
        ),
      },
    })),

  toggleSolo: (id) =>
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) =>
          t.id === id ? { ...t, soloed: !t.soloed } : t
        ),
      },
    })),

  toggleArm: (id) =>
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) =>
          t.id === id ? { ...t, armed: !t.armed } : t
        ),
      },
    })),

  setLoopRegion: (start, end) =>
    set((s) => ({
      project: { ...s.project, loopStart: start, loopEnd: end, updatedAt: Date.now() },
    })),

  toggleLoop: () =>
    set((s) => ({
      project: { ...s.project, loopEnabled: !s.project.loopEnabled, updatedAt: Date.now() },
    })),

  addEffect: (trackId, type) => {
    const defaults: Record<string, number> = {};
    for (const def of EFFECT_PARAM_DEFS[type]) {
      defaults[def.key] = def.default;
    }
    const effect: Effect = {
      id: nanoid(),
      type,
      bypassed: false,
      params: defaults,
    };
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) =>
          t.id === trackId ? { ...t, effects: [...t.effects, effect] } : t
        ),
        updatedAt: Date.now(),
      },
    }));
    return effect;
  },

  removeEffect: (trackId, effectId) =>
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) =>
          t.id === trackId
            ? { ...t, effects: t.effects.filter((e) => e.id !== effectId) }
            : t
        ),
        updatedAt: Date.now(),
      },
    })),

  toggleEffectBypass: (trackId, effectId) =>
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) =>
          t.id === trackId
            ? {
                ...t,
                effects: t.effects.map((e) =>
                  e.id === effectId ? { ...e, bypassed: !e.bypassed } : e
                ),
              }
            : t
        ),
        updatedAt: Date.now(),
      },
    })),

  setEffectParam: (trackId, effectId, key, value) =>
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) =>
          t.id === trackId
            ? {
                ...t,
                effects: t.effects.map((e) =>
                  e.id === effectId
                    ? { ...e, params: { ...e.params, [key]: value } }
                    : e
                ),
              }
            : t
        ),
        updatedAt: Date.now(),
      },
    })),

  reorderEffects: (trackId, orderedIds) =>
    set((s) => ({
      project: {
        ...s.project,
        tracks: s.project.tracks.map((t) => {
          if (t.id !== trackId) return t;
          const reordered: Effect[] = [];
          for (const id of orderedIds) {
            const fx = t.effects.find((e) => e.id === id);
            if (fx) reordered.push(fx);
          }
          return { ...t, effects: reordered };
        }),
        updatedAt: Date.now(),
      },
    })),
}));
