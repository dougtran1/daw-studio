import type { Project } from '../types';
import { encodeWav } from '../audio/utils/wav-encoder';
import { saveAudioBlob, loadAudioBlob, saveProject, loadProject, listProjects } from './indexeddb';
import { transport } from '../audio/transport';
import { audioEngine } from '../audio/engine';

export async function persistProject(project: Project): Promise<void> {
  // Save all audio buffers that aren't already saved
  for (const track of project.tracks) {
    for (const clip of track.clips) {
      const buffer = transport.getAudioBuffer(clip.audioBlobKey);
      if (buffer) {
        const existing = await loadAudioBlob(clip.audioBlobKey);
        if (!existing) {
          const wav = encodeWav(buffer);
          await saveAudioBlob(
            clip.audioBlobKey,
            wav,
            buffer.sampleRate,
            buffer.numberOfChannels,
            buffer.duration
          );
        }
      }
    }
  }

  // Save project metadata
  const data = JSON.stringify(project);
  await saveProject(project.id, project.name, data);
}

export async function restoreProject(projectId: string): Promise<Project | null> {
  const record = await loadProject(projectId);
  if (!record) return null;

  const project: Project = JSON.parse(record.data);

  // Restore audio buffers
  const ctx = audioEngine.context;
  if (!ctx) return project;

  for (const track of project.tracks) {
    for (const clip of track.clips) {
      const blobRecord = await loadAudioBlob(clip.audioBlobKey);
      if (blobRecord) {
        const arrayBuffer = await blobRecord.blob.arrayBuffer();
        const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
        transport.setAudioBuffer(clip.audioBlobKey, audioBuffer);
      }
    }

    // Ensure track node exists in engine
    if (!audioEngine.getTrack(track.id)) {
      audioEngine.createTrack(track.id);
    }
  }

  return project;
}

export async function getSavedProjects() {
  return listProjects();
}
