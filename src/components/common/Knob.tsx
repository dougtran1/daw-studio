import { useRef, useCallback, useState } from 'react';

interface KnobProps {
  value: number; // -1 to 1 for pan, 0–1 for generic
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: number;
  color?: string;
  label?: string;
}

const START_ANGLE = -135;
const END_ANGLE = 135;
const TOTAL_RANGE = END_ANGLE - START_ANGLE; // 270 degrees

export function Knob({
  value,
  onChange,
  min = -1,
  max = 1,
  size = 28,
  color = 'var(--accent)',
}: KnobProps) {
  const knobRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const startYRef = useRef(0);
  const startValueRef = useRef(0);

  const normalized = (value - min) / (max - min); // 0–1
  const angle = START_ANGLE + normalized * TOTAL_RANGE;

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      setDragging(true);
      startYRef.current = e.clientY;
      startValueRef.current = value;
    },
    [value]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging) return;
      const dy = startYRef.current - e.clientY; // up = positive
      const sensitivity = 200; // pixels for full range
      const delta = (dy / sensitivity) * (max - min);
      const newValue = Math.max(min, Math.min(max, startValueRef.current + delta));
      onChange(newValue);
    },
    [dragging, min, max, onChange]
  );

  const onPointerUp = useCallback(() => {
    setDragging(false);
  }, []);

  // Double-click to reset to center
  const onDoubleClick = useCallback(() => {
    onChange((min + max) / 2);
  }, [min, max, onChange]);

  const r = size / 2;
  const trackR = r - 3;

  return (
    <div
      ref={knobRef}
      className="relative cursor-pointer select-none"
      style={{ width: size, height: size }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onDoubleClick={onDoubleClick}
      title={`${value.toFixed(2)}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Background arc */}
        <circle
          cx={r}
          cy={r}
          r={trackR}
          fill="var(--bg-primary)"
          stroke="var(--track-border)"
          strokeWidth={1.5}
        />

        {/* Value arc */}
        {normalized > 0.005 && (
          <path
            d={describeArc(r, r, trackR - 1, START_ANGLE, angle)}
            fill="none"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
          />
        )}

        {/* Indicator line */}
        <line
          x1={r}
          y1={r}
          x2={r + (trackR - 2) * Math.cos(((angle - 90) * Math.PI) / 180)}
          y2={r + (trackR - 2) * Math.sin(((angle - 90) * Math.PI) / 180)}
          stroke={dragging ? '#ffffff' : '#cccccc'}
          strokeWidth={2}
          strokeLinecap="round"
        />

        {/* Center dot */}
        <circle cx={r} cy={r} r={2} fill="#888" />
      </svg>
    </div>
  );
}

// SVG arc path helper
function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}
