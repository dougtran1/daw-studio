import { TransportControls } from './TransportControls';
import { useProjectStore } from '../../store/project-store';
import { useUIStore } from '../../store/ui-store';

interface ToolbarProps {
  onImportFile: () => void;
  onRecord: () => void;
  onSave: () => void;
  onLoad: () => void;
  onExport: () => void;
}

export function Toolbar({ onImportFile, onRecord, onSave, onLoad, onExport }: ToolbarProps) {
  const projectName = useProjectStore((s) => s.project.name);
  const addTrack = useProjectStore((s) => s.addTrack);
  const loopEnabled = useProjectStore((s) => s.project.loopEnabled);
  const loopEnd = useProjectStore((s) => s.project.loopEnd);
  const setLoopRegion = useProjectStore((s) => s.setLoopRegion);
  const toggleLoop = useProjectStore((s) => s.toggleLoop);
  const toggleMixer = useUIStore((s) => s.toggleMixer);
  const toggleEffectsRack = useUIStore((s) => s.toggleEffectsRack);
  const zoomIn = useUIStore((s) => s.zoomIn);
  const zoomOut = useUIStore((s) => s.zoomOut);

  const handleLoopToggle = () => {
    if (!loopEnabled && loopEnd === 0) {
      // Set a default 4-bar loop region (8 seconds at 120bpm)
      setLoopRegion(0, 8);
    }
    toggleLoop();
  };

  return (
    <div className="flex items-center justify-between px-4 py-2 bg-[var(--bg-secondary)] border-b border-[var(--track-border)] shrink-0">
      {/* Left: Project name */}
      <div className="flex items-center gap-3">
        <h1 className="text-sm font-bold text-[var(--accent)] tracking-wide uppercase">
          DAW
        </h1>
        <span className="text-sm text-[var(--text-secondary)]">{projectName}</span>
      </div>

      {/* Center: Transport */}
      <TransportControls onRecord={onRecord} />

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={zoomOut}
          className="px-2 py-1 text-xs rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] transition-colors"
          title="Zoom Out"
        >
          -
        </button>
        <button
          onClick={zoomIn}
          className="px-2 py-1 text-xs rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] transition-colors"
          title="Zoom In"
        >
          +
        </button>
        <button
          onClick={onImportFile}
          className="px-3 py-1.5 text-xs rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] transition-colors"
        >
          Import Audio
        </button>
        <button
          onClick={() => addTrack()}
          className="px-3 py-1.5 text-xs rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] transition-colors"
        >
          + Track
        </button>
        <button
          onClick={handleLoopToggle}
          className={`px-3 py-1.5 text-xs rounded transition-colors ${
            loopEnabled
              ? 'bg-[var(--accent)] text-white'
              : 'bg-[var(--bg-tertiary)] hover:bg-[var(--accent)]'
          }`}
          title="Toggle Loop"
        >
          Loop
        </button>
        <button
          onClick={onSave}
          className="px-3 py-1.5 text-xs rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] transition-colors"
        >
          Save
        </button>
        <button
          onClick={onLoad}
          className="px-3 py-1.5 text-xs rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] transition-colors"
        >
          Load
        </button>
        <button
          onClick={onExport}
          className="px-3 py-1.5 text-xs rounded bg-green-700 hover:bg-green-600 text-white transition-colors"
          title="Export WAV"
        >
          Export
        </button>
        <button
          onClick={toggleEffectsRack}
          className="px-3 py-1.5 text-xs rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] transition-colors"
        >
          FX
        </button>
        <button
          onClick={toggleMixer}
          className="px-3 py-1.5 text-xs rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] transition-colors"
        >
          Mixer
        </button>
      </div>
    </div>
  );
}
