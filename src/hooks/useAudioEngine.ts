import { useEffect, useRef, useCallback } from 'react';
import { audioEngine } from '../audio/engine';
import { transport } from '../audio/transport';
import { useTransportStore } from '../store/transport-store';
import { useProjectStore } from '../store/project-store';

export function useAudioEngine() {
  const initialized = useRef(false);

  const initEngine = useCallback(async () => {
    if (initialized.current) return;
    await audioEngine.init();
    initialized.current = true;

    // Wire transport callbacks to stores
    transport.setOnPositionUpdate((pos) => {
      useTransportStore.getState().setPosition(pos);
    });
    transport.setOnStateChange((state) => {
      useTransportStore.getState().setState(state);
    });
  }, []);

  useEffect(() => {
    return () => {
      transport.dispose();
      audioEngine.dispose();
      initialized.current = false;
    };
  }, []);

  // Sync track nodes with project tracks
  useEffect(() => {
    const unsub = useProjectStore.subscribe((state) => {
      if (!initialized.current) return;

      for (const track of state.project.tracks) {
        let trackNode = audioEngine.getTrack(track.id);
        if (!trackNode) {
          trackNode = audioEngine.createTrack(track.id);
        }
        trackNode.setVolume(track.volume);
        trackNode.setPan(track.pan);

        // Handle solo logic: if any track is soloed, mute non-soloed tracks
        const anySoloed = state.project.tracks.some((t) => t.soloed);
        if (anySoloed) {
          trackNode.setMute(!track.soloed);
        } else {
          trackNode.setMute(track.muted);
        }
      }

      audioEngine.setMasterVolume(state.project.masterVolume);
    });
    return unsub;
  }, []);

  return { initEngine, audioEngine, transport };
}
