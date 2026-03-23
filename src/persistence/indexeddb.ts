import Dexie, { type Table } from 'dexie';

export interface AudioBlobRecord {
  key: string;
  blob: Blob;
  sampleRate: number;
  channels: number;
  duration: number;
}

export interface ProjectRecord {
  id: string;
  name: string;
  updatedAt: number;
  data: string; // JSON stringified Project (without AudioBuffer data)
}

class DawDatabase extends Dexie {
  projects!: Table<ProjectRecord>;
  audioBlobs!: Table<AudioBlobRecord>;

  constructor() {
    super('daw-db');
    this.version(1).stores({
      projects: 'id, updatedAt',
      audioBlobs: 'key',
    });
  }
}

export const db = new DawDatabase();

// Audio blob helpers
export async function saveAudioBlob(
  key: string,
  blob: Blob,
  sampleRate: number,
  channels: number,
  duration: number
): Promise<void> {
  await db.audioBlobs.put({ key, blob, sampleRate, channels, duration });
}

export async function loadAudioBlob(key: string): Promise<AudioBlobRecord | undefined> {
  return db.audioBlobs.get(key);
}

export async function deleteAudioBlob(key: string): Promise<void> {
  await db.audioBlobs.delete(key);
}

// Project helpers
export async function saveProject(id: string, name: string, data: string): Promise<void> {
  await db.projects.put({ id, name, updatedAt: Date.now(), data });
}

export async function loadProject(id: string): Promise<ProjectRecord | undefined> {
  return db.projects.get(id);
}

export async function listProjects(): Promise<ProjectRecord[]> {
  return db.projects.orderBy('updatedAt').reverse().toArray();
}

export async function deleteProject(id: string): Promise<void> {
  await db.projects.delete(id);
}
