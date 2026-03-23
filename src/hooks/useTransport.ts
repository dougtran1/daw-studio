import { useCallback } from 'react';
import { transport } from '../audio/transport';
import { useProjectStore } from '../store/project-store';
import { useTransportStore } from '../store/transport-store';

export function useTransport() {
  const transportState = useTransportStore((s) => s.state);
  const position = useTransportStore((s) => s.position);
  const tracks = useProjectStore((s) => s.project.tracks);

  const play = useCallback(() => {
    transport.play(tracks);
  }, [tracks]);

  const pause = useCallback(() => {
    transport.pause();
  }, []);

  const stop = useCallback(() => {
    transport.stop();
  }, []);

  const togglePlayPause = useCallback(() => {
    if (transportState === 'playing') {
      pause();
    } else {
      play();
    }
  }, [transportState, play, pause]);

  const seek = useCallback((pos: number) => {
    transport.seek(pos);
  }, []);

  return {
    state: transportState,
    position,
    play,
    pause,
    stop,
    togglePlayPause,
    seek,
  };
}
