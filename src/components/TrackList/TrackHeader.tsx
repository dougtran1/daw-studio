import type { Track } from '../../types';
import { useProjectStore } from '../../store/project-store';

interface TrackHeaderProps {
  track: Track;
}

export function TrackHeader({ track }: TrackHeaderProps) {
  const toggleMute = useProjectStore((s) => s.toggleMute);
  const toggleSolo = useProjectStore((s) => s.toggleSolo);
  const selectTrack = useProjectStore((s) => s.selectTrack);
  const selectedTrackId = useProjectStore((s) => s.selectedTrackId);
  const removeTrack = useProjectStore((s) => s.removeTrack);
  const toggleArm = useProjectStore((s) => s.toggleArm);

  const isSelected = selectedTrackId === track.id;

  return (
    <div
      className="flex items-center gap-2 px-3 py-2 border-b border-[var(--track-border)] cursor-pointer h-[60px]"
      style={{
        backgroundColor: isSelected ? 'var(--bg-tertiary)' : 'var(--bg-secondary)',
        borderLeft: `3px solid ${track.color}`,
      }}
      onClick={() => selectTrack(track.id)}
    >
      {/* Track name */}
      <span className="text-xs font-medium truncate flex-1">{track.name}</span>

      {/* Controls */}
      <div className="flex items-center gap-1">
        <button
          onClick={(e) => { e.stopPropagation(); toggleArm(track.id); }}
          className={`w-6 h-5 text-[10px] font-bold rounded ${
            track.armed
              ? 'bg-red-600 text-white animate-pulse'
              : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-white'
          }`}
          title="Record Arm"
        >
          R
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); toggleMute(track.id); }}
          className={`w-6 h-5 text-[10px] font-bold rounded ${
            track.muted
              ? 'bg-[var(--accent)] text-white'
              : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-white'
          }`}
          title="Mute"
        >
          M
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); toggleSolo(track.id); }}
          className={`w-6 h-5 text-[10px] font-bold rounded ${
            track.soloed
              ? 'bg-yellow-500 text-black'
              : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-white'
          }`}
          title="Solo"
        >
          S
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); removeTrack(track.id); }}
          className="w-6 h-5 text-[10px] font-bold rounded bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-red-900/30"
          title="Remove Track"
        >
          X
        </button>
      </div>
    </div>
  );
}
