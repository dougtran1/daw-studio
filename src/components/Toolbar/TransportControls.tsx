import { useTransport } from '../../hooks/useTransport';
import { useTransportStore } from '../../store/transport-store';

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}

interface TransportControlsProps {
  onRecord: () => void;
}

export function TransportControls({ onRecord }: TransportControlsProps) {
  const { state, position, stop, togglePlayPause } = useTransport();
  const isPlaying = state === 'playing';
  const isRecording = useTransportStore((s) => s.state) === 'recording';

  return (
    <div className="flex items-center gap-2">
      {/* Stop */}
      <button
        onClick={stop}
        className="w-9 h-9 flex items-center justify-center rounded bg-[var(--bg-tertiary)] hover:bg-[var(--accent)] transition-colors"
        title="Stop"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
          <rect x="1" y="1" width="12" height="12" rx="1" />
        </svg>
      </button>

      {/* Play/Pause */}
      <button
        onClick={togglePlayPause}
        className="w-11 h-11 flex items-center justify-center rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors"
        title={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <rect x="2" y="1" width="4" height="14" rx="1" />
            <rect x="10" y="1" width="4" height="14" rx="1" />
          </svg>
        ) : (
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <polygon points="3,1 15,8 3,15" />
          </svg>
        )}
      </button>

      {/* Record */}
      <button
        onClick={onRecord}
        className={`w-9 h-9 flex items-center justify-center rounded transition-colors ${
          isRecording
            ? 'bg-red-600 animate-pulse'
            : 'bg-[var(--bg-tertiary)] hover:bg-red-700'
        }`}
        title={isRecording ? 'Stop Recording' : 'Record'}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
          <circle cx="7" cy="7" r="6" />
        </svg>
      </button>

      {/* Time Display */}
      <div className="ml-3 font-mono text-lg tracking-wider bg-[var(--bg-primary)] px-4 py-1.5 rounded border border-[var(--track-border)] min-w-[140px] text-center">
        {formatTime(position)}
      </div>

      {isRecording && (
        <span className="text-red-500 text-xs font-bold animate-pulse">REC</span>
      )}
    </div>
  );
}
