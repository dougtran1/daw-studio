import { useEffect } from 'react';
import { useProjectStore } from '../store/project-store';
import { audioEngine } from '../audio/engine';
import { transport } from '../audio/transport';

/**
 * Subscribes to project store changes and pushes mixing parameters
 * to the audio engine. This avoids coupling React renders to audio updates.
 */
export function useEngineBridge() {
  useEffect(() => {
    const unsub = useProjectStore.subscribe((state, prevState) => {
      const { project } = state;
      const prevProject = prevState.project;

      // Master volume
      if (project.masterVolume !== prevProject.masterVolume) {
        audioEngine.setMasterVolume(project.masterVolume);
      }

      // Loop settings
      if (
        project.loopEnabled !== prevProject.loopEnabled ||
        project.loopStart !== prevProject.loopStart ||
        project.loopEnd !== prevProject.loopEnd
      ) {
        transport.setLoop(project.loopEnabled, project.loopStart, project.loopEnd);
      }

      // Per-track changes
      const hasSoloedTrack = project.tracks.some((t) => t.soloed);

      for (const track of project.tracks) {
        const prevTrack = prevProject.tracks.find((t) => t.id === track.id);
        const node = audioEngine.getTrack(track.id);
        if (!node) continue;

        // Volume
        if (!prevTrack || track.volume !== prevTrack.volume) {
          node.setVolume(track.volume);
        }

        // Pan
        if (!prevTrack || track.pan !== prevTrack.pan) {
          node.setPan(track.pan);
        }

        // Mute/Solo logic:
        // If any track is soloed, only soloed tracks are audible
        // Otherwise, only non-muted tracks are audible
        const shouldMute = hasSoloedTrack ? !track.soloed : track.muted;
        const prevHadSolo = prevProject.tracks.some((t) => t.soloed);
        const prevShouldMute = prevTrack
          ? (prevHadSolo ? !prevTrack.soloed : prevTrack.muted)
          : false;

        if (!prevTrack || shouldMute !== prevShouldMute) {
          node.setMute(shouldMute);
          // Re-apply volume when unmuting
          if (!shouldMute) {
            node.setVolume(track.volume);
          }
        }

        // Effects sync
        const prevEffects = prevTrack?.effects ?? [];

        // Detect added effects
        for (const fx of track.effects) {
          const prevFx = prevEffects.find((e) => e.id === fx.id);
          if (!prevFx) {
            node.addEffect(fx.id, fx.type);
            // Apply initial params
            for (const [key, value] of Object.entries(fx.params)) {
              node.setEffectParam(fx.id, key, value);
            }
            if (fx.bypassed) {
              node.setEffectBypassed(fx.id, true);
            }
          }
        }

        // Detect removed effects
        for (const prevFx of prevEffects) {
          if (!track.effects.find((e) => e.id === prevFx.id)) {
            node.removeEffect(prevFx.id);
          }
        }

        // Detect bypass changes and param changes
        for (const fx of track.effects) {
          const prevFx = prevEffects.find((e) => e.id === fx.id);
          if (!prevFx) continue;

          if (fx.bypassed !== prevFx.bypassed) {
            node.setEffectBypassed(fx.id, fx.bypassed);
          }

          for (const [key, value] of Object.entries(fx.params)) {
            if (prevFx.params[key] !== value) {
              node.setEffectParam(fx.id, key, value);
            }
          }
        }

        // Detect reorder
        const currentOrder = track.effects.map((e) => e.id).join(',');
        const prevOrder = prevEffects.map((e) => e.id).join(',');
        if (currentOrder !== prevOrder && track.effects.length > 1) {
          node.reorderEffects(track.effects.map((e) => e.id));
        }
      }
    });

    return unsub;
  }, []);
}
