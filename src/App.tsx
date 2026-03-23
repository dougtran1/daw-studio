import { useRef, useCallback, useState, useEffect } from 'react';
import { Toolbar } from './components/Toolbar/Toolbar';
import { TrackList } from './components/TrackList/TrackList';
import { Timeline } from './components/Timeline/Timeline';
import { MixerPanel } from './components/Mixer/MixerPanel';
import { EffectsRack } from './components/EffectsRack/EffectsRack';
import { useAudioEngine } from './hooks/useAudioEngine';
import { useProjectStore } from './store/project-store';
import { useTransportStore } from './store/transport-store';
import { useUIStore } from './store/ui-store';
import { transport } from './audio/transport';
import { recorder } from './audio/recorder';
import { persistProject, restoreProject, getSavedProjects } from './persistence/serializer';
import { exportProject } from './audio/exporter';
import { useEngineBridge } from './hooks/useEngineBridge';

function App() {
  const { initEngine, audioEngine } = useAudioEngine();
  useEngineBridge();
  const addTrack = useProjectStore((s) => s.addTrack);
  const addClip = useProjectStore((s) => s.addClip);
  const showMixer = useUIStore((s) => s.showMixer);
  const showEffectsRack = useUIStore((s) => s.showEffectsRack);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [engineReady, setEngineReady] = useState(false);
  const recordStartPosition = useRef(0);

  const handleInit = useCallback(async () => {
    await initEngine();
    setEngineReady(true);
  }, [initEngine]);

  const handleImportFile = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      if (!engineReady) await handleInit();

      for (const file of Array.from(files)) {
        try {
          const buffer = await audioEngine.decodeAudioFile(file);
          const track = addTrack(file.name.replace(/\.[^.]+$/, ''));

          const blobKey = `imported-${track.id}-${Date.now()}`;
          transport.setAudioBuffer(blobKey, buffer);
          audioEngine.createTrack(track.id);

          addClip(track.id, {
            name: file.name,
            startTime: 0,
            duration: buffer.duration,
            offset: 0,
            audioBlobKey: blobKey,
          });
        } catch (err) {
          console.error('Failed to decode audio file:', err);
          alert(`Failed to import "${file.name}". Make sure it's a valid audio file.`);
        }
      }

      e.target.value = '';
    },
    [engineReady, handleInit, audioEngine, addTrack, addClip]
  );

  // Recording
  const handleRecord = useCallback(async () => {
    if (!engineReady) await handleInit();

    const ctx = audioEngine.context;
    if (!ctx) return;

    if (recorder.isRecording) {
      // Stop recording
      const buffer = recorder.stop(ctx);
      if (buffer) {
        // Find the first armed track, or create one
        const tracks = useProjectStore.getState().project.tracks;
        let armedTrack = tracks.find((t) => t.armed);
        if (!armedTrack) {
          armedTrack = addTrack('Recording');
          audioEngine.createTrack(armedTrack.id);
        }

        const blobKey = `recorded-${armedTrack.id}-${Date.now()}`;
        transport.setAudioBuffer(blobKey, buffer);

        addClip(armedTrack.id, {
          name: `Recording ${new Date().toLocaleTimeString()}`,
          startTime: recordStartPosition.current,
          duration: buffer.duration,
          offset: 0,
          audioBlobKey: blobKey,
        });
      }

      useTransportStore.getState().setState('stopped');
    } else {
      // Start recording
      try {
        recordStartPosition.current = transport.position;
        await recorder.start(ctx);
        useTransportStore.getState().setState('recording');
        // Also start position tracking
        transport.play(useProjectStore.getState().project.tracks);
      } catch (err) {
        console.error('Failed to start recording:', err);
        alert('Failed to access microphone. Please check permissions.');
      }
    }
  }, [engineReady, handleInit, audioEngine, addTrack, addClip]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        const tracks = useProjectStore.getState().project.tracks;
        const state = transport.state;
        if (state === 'playing') {
          transport.pause();
        } else {
          transport.play(tracks);
        }
      } else if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleRecord();
      } else if (e.code === 'KeyL' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        useProjectStore.getState().toggleLoop();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleRecord]);

  // Save project
  const handleSave = useCallback(async () => {
    try {
      const currentProject = useProjectStore.getState().project;
      await persistProject(currentProject);
      alert('Project saved!');
    } catch (err) {
      console.error('Failed to save project:', err);
      alert('Failed to save project.');
    }
  }, []);

  // Load project
  const handleLoad = useCallback(async () => {
    if (!engineReady) await handleInit();

    try {
      const projects = await getSavedProjects();
      if (projects.length === 0) {
        alert('No saved projects found.');
        return;
      }

      // Load the most recent project
      const latest = projects[0];
      const restored = await restoreProject(latest.id);
      if (restored) {
        useProjectStore.setState({ project: restored });
        alert(`Loaded project: "${restored.name}"`);
      }
    } catch (err) {
      console.error('Failed to load project:', err);
      alert('Failed to load project.');
    }
  }, [engineReady, handleInit]);

  // Export project as WAV
  const handleExport = useCallback(async () => {
    try {
      const currentProject = useProjectStore.getState().project;
      await exportProject(currentProject);
    } catch (err) {
      console.error('Failed to export:', err);
      alert(err instanceof Error ? err.message : 'Failed to export project.');
    }
  }, []);

  // Handle drag and drop
  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      if (!engineReady) await handleInit();

      const files = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith('audio/')
      );

      for (const file of files) {
        try {
          const buffer = await audioEngine.decodeAudioFile(file);
          const track = addTrack(file.name.replace(/\.[^.]+$/, ''));
          const blobKey = `imported-${track.id}-${Date.now()}`;
          transport.setAudioBuffer(blobKey, buffer);
          audioEngine.createTrack(track.id);

          addClip(track.id, {
            name: file.name,
            startTime: 0,
            duration: buffer.duration,
            offset: 0,
            audioBlobKey: blobKey,
          });
        } catch (err) {
          console.error('Failed to decode dropped file:', err);
        }
      }
    },
    [engineReady, handleInit, audioEngine, addTrack, addClip]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  if (!engineReady) {
    return (
      <div
        className="h-screen flex flex-col items-center justify-center bg-[var(--bg-primary)] cursor-pointer"
        onClick={handleInit}
      >
        <h1 className="text-4xl font-bold text-[var(--accent)] mb-4">DAW Studio</h1>
        <p className="text-[var(--text-secondary)] text-lg mb-8">
          Browser-based Digital Audio Workstation
        </p>
        <button className="px-8 py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] rounded-lg text-white font-medium text-lg transition-colors">
          Click to Start
        </button>
        <p className="text-[var(--text-secondary)] text-xs mt-4">
          Audio requires a user gesture to initialize
        </p>
      </div>
    );
  }

  return (
    <div
      className="h-screen flex flex-col"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      <Toolbar
        onImportFile={handleImportFile}
        onRecord={handleRecord}
        onSave={handleSave}
        onLoad={handleLoad}
        onExport={handleExport}
      />

      <div className="flex flex-1 overflow-hidden">
        <TrackList />
        <Timeline />
        {showEffectsRack && <EffectsRack />}
      </div>

      {showMixer && <MixerPanel />}

      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        multiple
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
}

export default App;
