import { useProjectStore } from '../../store/project-store';
import { TrackHeader } from './TrackHeader';

export function TrackList() {
  const tracks = useProjectStore((s) => s.project.tracks);

  return (
    <div className="w-[200px] shrink-0 bg-[var(--bg-secondary)] border-r border-[var(--track-border)] overflow-y-auto">
      {/* Header */}
      <div className="h-[30px] px-3 flex items-center border-b border-[var(--track-border)] bg-[var(--bg-primary)]">
        <span className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
          Tracks
        </span>
      </div>

      {/* Track headers */}
      {tracks.map((track) => (
        <TrackHeader key={track.id} track={track} />
      ))}

      {tracks.length === 0 && (
        <div className="px-3 py-8 text-center text-xs text-[var(--text-secondary)]">
          No tracks yet.<br />Click "+ Track" or import audio.
        </div>
      )}
    </div>
  );
}
