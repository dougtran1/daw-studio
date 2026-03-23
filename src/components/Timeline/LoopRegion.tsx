import { useRef, useCallback, useState } from 'react';
import { useProjectStore } from '../../store/project-store';
import { useUIStore } from '../../store/ui-store';

interface LoopRegionProps {
  scrollLeft: number;
  height: number;
}

type DragMode = 'move' | 'left' | 'right' | null;

const HANDLE_WIDTH = 8;

export function LoopRegion({ scrollLeft, height }: LoopRegionProps) {
  const loopStart = useProjectStore((s) => s.project.loopStart);
  const loopEnd = useProjectStore((s) => s.project.loopEnd);
  const loopEnabled = useProjectStore((s) => s.project.loopEnabled);
  const setLoopRegion = useProjectStore((s) => s.setLoopRegion);
  const pixelsPerSecond = useUIStore((s) => s.pixelsPerSecond);

  const [dragMode, setDragMode] = useState<DragMode>(null);
  const dragStartRef = useRef({ x: 0, loopStart: 0, loopEnd: 0 });

  if (!loopEnabled || loopEnd <= loopStart) return null;

  const leftPx = loopStart * pixelsPerSecond - scrollLeft;
  const widthPx = (loopEnd - loopStart) * pixelsPerSecond;

  const handlePointerDown = useCallback(
    (e: React.PointerEvent, mode: DragMode) => {
      e.stopPropagation();
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setDragMode(mode);
      dragStartRef.current = { x: e.clientX, loopStart, loopEnd };
    },
    [loopStart, loopEnd]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragMode) return;
      const dx = e.clientX - dragStartRef.current.x;
      const dt = dx / pixelsPerSecond;
      const { loopStart: origStart, loopEnd: origEnd } = dragStartRef.current;
      const duration = origEnd - origStart;

      if (dragMode === 'move') {
        const newStart = Math.max(0, origStart + dt);
        setLoopRegion(newStart, newStart + duration);
      } else if (dragMode === 'left') {
        const newStart = Math.max(0, Math.min(origEnd - 0.1, origStart + dt));
        setLoopRegion(newStart, origEnd);
      } else if (dragMode === 'right') {
        const newEnd = Math.max(origStart + 0.1, origEnd + dt);
        setLoopRegion(origStart, newEnd);
      }
    },
    [dragMode, pixelsPerSecond, setLoopRegion]
  );

  const handlePointerUp = useCallback(() => {
    setDragMode(null);
  }, []);

  return (
    <div
      className="absolute top-0 z-10 pointer-events-none"
      style={{ left: leftPx, width: widthPx, height }}
    >
      {/* Shaded region */}
      <div
        className="absolute inset-0 pointer-events-auto"
        style={{
          backgroundColor: 'var(--accent)',
          opacity: 0.08,
          cursor: dragMode === 'move' ? 'grabbing' : 'grab',
        }}
        onPointerDown={(e) => handlePointerDown(e, 'move')}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />

      {/* Top bar */}
      <div
        className="absolute top-0 left-0 right-0 h-[3px] pointer-events-auto"
        style={{ backgroundColor: 'var(--accent)', opacity: 0.6, cursor: 'grab' }}
        onPointerDown={(e) => handlePointerDown(e, 'move')}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />

      {/* Left handle */}
      <div
        className="absolute top-0 bottom-0 pointer-events-auto"
        style={{
          left: 0,
          width: HANDLE_WIDTH,
          cursor: 'ew-resize',
        }}
        onPointerDown={(e) => handlePointerDown(e, 'left')}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div
          className="absolute top-0 left-0 w-[2px] h-full"
          style={{ backgroundColor: 'var(--accent)', opacity: 0.6 }}
        />
      </div>

      {/* Right handle */}
      <div
        className="absolute top-0 bottom-0 pointer-events-auto"
        style={{
          right: 0,
          width: HANDLE_WIDTH,
          cursor: 'ew-resize',
        }}
        onPointerDown={(e) => handlePointerDown(e, 'right')}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div
          className="absolute top-0 right-0 w-[2px] h-full"
          style={{ backgroundColor: 'var(--accent)', opacity: 0.6 }}
        />
      </div>
    </div>
  );
}
