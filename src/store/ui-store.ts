import { create } from 'zustand';

interface UIState {
  pixelsPerSecond: number;
  showMixer: boolean;
  showEffectsRack: boolean;
  setPixelsPerSecond: (pps: number) => void;
  toggleMixer: () => void;
  toggleEffectsRack: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  pixelsPerSecond: 50,
  showMixer: false,
  showEffectsRack: false,

  setPixelsPerSecond: (pps) => set({ pixelsPerSecond: Math.max(10, Math.min(500, pps)) }),
  toggleMixer: () => set((s) => ({ showMixer: !s.showMixer })),
  toggleEffectsRack: () => set((s) => ({ showEffectsRack: !s.showEffectsRack })),
  zoomIn: () => set((s) => ({ pixelsPerSecond: Math.min(500, s.pixelsPerSecond * 1.3) })),
  zoomOut: () => set((s) => ({ pixelsPerSecond: Math.max(10, s.pixelsPerSecond / 1.3) })),
}));
