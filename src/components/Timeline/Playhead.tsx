import { useTransportStore } from '../../store/transport-store';
import { useUIStore } from '../../store/ui-store';

interface PlayheadProps {
  scrollLeft: number;
}

export function Playhead({ scrollLeft }: PlayheadProps) {
  const position = useTransportStore((s) => s.position);
  const pixelsPerSecond = useUIStore((s) => s.pixelsPerSecond);

  const x = position * pixelsPerSecond - scrollLeft;

  if (x < -1 || x > 5000) return null;

  return (
    <div
      className="absolute top-0 bottom-0 w-[2px] bg-[var(--accent)] z-20 pointer-events-none"
      style={{ left: x }}
    >
      {/* Playhead triangle */}
      <div
        className="absolute -top-0 -left-[5px] w-0 h-0"
        style={{
          borderLeft: '6px solid transparent',
          borderRight: '6px solid transparent',
          borderTop: '8px solid var(--accent)',
        }}
      />
    </div>
  );
}
