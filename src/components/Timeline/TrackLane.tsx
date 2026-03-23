import type { Track } from '../../types';
import { useUIStore } from '../../store/ui-store';
import { ClipView } from './ClipView';

interface TrackLaneProps {
  track: Track;
}

export function TrackLane({ track }: TrackLaneProps) {
  const pixelsPerSecond = useUIStore((s) => s.pixelsPerSecond);

  return (
    <div
      className="relative border-b border-[var(--track-border)] h-[60px]"
      style={{
        backgroundColor: track.muted ? 'var(--bg-primary)' : 'transparent',
        opacity: track.muted ? 0.5 : 1,
      }}
    >
      {track.clips.map((clip) => (
        <ClipView
          key={clip.id}
          clip={clip}
          pixelsPerSecond={pixelsPerSecond}
          trackColor={track.color}
        />
      ))}
    </div>
  );
}
