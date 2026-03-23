import { create } from 'zustand';
import type { TransportState } from '../audio/transport';

interface TransportStoreState {
  state: TransportState;
  position: number;
  setState: (state: TransportState) => void;
  setPosition: (position: number) => void;
}

export const useTransportStore = create<TransportStoreState>((set) => ({
  state: 'stopped',
  position: 0,
  setState: (state) => set({ state }),
  setPosition: (position) => set({ position }),
}));
