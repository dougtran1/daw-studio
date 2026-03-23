import { useRef, useCallback, useState } from 'react';

interface FaderProps {
  value: number; // 0–1
  onChange: (value: number) => void;
  height?: number;
  width?: number;
  color?: string;
  label?: string;
}

export function Fader({
  value,
  onChange,
  height = 120,
  width = 32,
  color = 'var(--accent)',
}: FaderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFromY = useCallback(
    (clientY: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const y = clientY - rect.top;
      const ratio = 1 - Math.max(0, Math.min(1, y / rect.height));
      onChange(ratio);
    },
    [onChange]
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      setDragging(true);
      handleFromY(e.clientY);
    },
    [handleFromY]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging) return;
      handleFromY(e.clientY);
    },
    [dragging, handleFromY]
  );

  const onPointerUp = useCallback(() => {
    setDragging(false);
  }, []);

  // Double-click to reset to 80%
  const onDoubleClick = useCallback(() => {
    onChange(0.8);
  }, [onChange]);

  const fillHeight = value * height;
  const thumbY = height - fillHeight;

  return (
    <div
      className="relative flex flex-col items-center select-none"
      style={{ width, height }}
    >
      {/* Track */}
      <div
        ref={trackRef}
        className="relative rounded-sm cursor-pointer"
        style={{
          width: 6,
          height,
          backgroundColor: 'var(--bg-primary)',
          border: '1px solid var(--track-border)',
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onDoubleClick={onDoubleClick}
      >
        {/* Fill */}
        <div
          className="absolute bottom-0 left-0 right-0 rounded-sm"
          style={{
            height: fillHeight,
            backgroundColor: color,
            opacity: 0.4,
          }}
        />

        {/* Thumb */}
        <div
          className="absolute rounded-sm shadow-lg"
          style={{
            width: width - 8,
            height: 10,
            left: -(width - 8 - 6) / 2,
            top: Math.max(0, Math.min(height - 10, thumbY - 5)),
            backgroundColor: '#e0e0e0',
            border: `1px solid ${color}`,
            cursor: 'grab',
          }}
        >
          {/* Grip lines */}
          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ width: width - 16, height: 1, backgroundColor: '#666' }}
          />
        </div>
      </div>

      {/* Center line marker (unity = 80%) */}
      <div
        className="absolute pointer-events-none"
        style={{
          width: width - 4,
          height: 1,
          top: height * (1 - 0.8),
          left: 2,
          backgroundColor: 'var(--text-secondary)',
          opacity: 0.3,
        }}
      />
    </div>
  );
}
