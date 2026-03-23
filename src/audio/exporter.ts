import type { Project } from '../types';
import { encodeWav } from './utils/wav-encoder';
import { transport } from './transport';

/**
 * Renders the entire project to an AudioBuffer via OfflineAudioContext,
 * then encodes to WAV and triggers a download.
 */
export async function exportProject(project: Project): Promise<void> {
  // Calculate total duration from clips
  let totalDuration = 0;
  for (const track of project.tracks) {
    for (const clip of track.clips) {
      const end = clip.startTime + clip.duration;
      if (end > totalDuration) totalDuration = end;
    }
  }

  if (totalDuration === 0) {
    throw new Error('No audio to export');
  }

  // Add a small tail for reverb/delay tails
  totalDuration += 2;

  const sampleRate = project.sampleRate || 44100;
  const numChannels = 2;
  const totalSamples = Math.ceil(totalDuration * sampleRate);

  const offlineCtx = new OfflineAudioContext(numChannels, totalSamples, sampleRate);

  // Create master gain
  const masterGain = offlineCtx.createGain();
  masterGain.gain.value = project.masterVolume;
  masterGain.connect(offlineCtx.destination);

  // Render each track
  for (const track of project.tracks) {
    if (track.muted) continue;

    const trackGain = offlineCtx.createGain();
    trackGain.gain.value = track.volume;

    const panner = offlineCtx.createStereoPanner();
    panner.pan.value = track.pan;

    trackGain.connect(panner);
    panner.connect(masterGain);

    for (const clip of track.clips) {
      const buffer = transport.getAudioBuffer(clip.audioBlobKey);
      if (!buffer) continue;

      const source = offlineCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(trackGain);

      const startTime = Math.max(0, clip.startTime);
      const offset = clip.offset;
      const duration = clip.duration;

      source.start(startTime, offset, duration);
    }
  }

  const renderedBuffer = await offlineCtx.startRendering();

  // Encode to WAV
  const wavBlob = encodeWav(renderedBuffer);

  // Trigger download
  const url = URL.createObjectURL(wavBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.name || 'export'}.wav`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
