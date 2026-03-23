import { useRef, useEffect } from 'react';
import { useUIStore } from '../../store/ui-store';

interface TimeRulerProps {
  scrollLeft: number;
  width: number;
}

export function TimeRuler({ scrollLeft, width }: TimeRulerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pixelsPerSecond = useUIStore((s) => s.pixelsPerSecond);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = 30 * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, 30);
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, width, 30);

    // Determine tick interval based on zoom
    let tickInterval = 1; // seconds
    if (pixelsPerSecond < 20) tickInterval = 5;
    else if (pixelsPerSecond < 50) tickInterval = 2;
    else if (pixelsPerSecond > 150) tickInterval = 0.5;

    const startTime = Math.floor(scrollLeft / pixelsPerSecond / tickInterval) * tickInterval;
    const endTime = (scrollLeft + width) / pixelsPerSecond;

    ctx.strokeStyle = '#2a2a4a';
    ctx.fillStyle = '#a0a0a0';
    ctx.font = '10px "Segoe UI", system-ui, sans-serif';

    for (let t = startTime; t <= endTime; t += tickInterval) {
      const x = t * pixelsPerSecond - scrollLeft;
      if (x < 0) continue;

      // Major tick
      ctx.beginPath();
      ctx.moveTo(x, 20);
      ctx.lineTo(x, 30);
      ctx.stroke();

      // Label
      const mins = Math.floor(t / 60);
      const secs = t % 60;
      const label = tickInterval < 1
        ? `${mins}:${secs.toFixed(1).padStart(4, '0')}`
        : `${mins}:${Math.floor(secs).toString().padStart(2, '0')}`;
      ctx.fillText(label, x + 3, 16);

      // Minor ticks
      if (tickInterval >= 1) {
        for (let m = 1; m < 4; m++) {
          const mx = (t + (tickInterval * m) / 4) * pixelsPerSecond - scrollLeft;
          ctx.beginPath();
          ctx.moveTo(mx, 25);
          ctx.lineTo(mx, 30);
          ctx.stroke();
        }
      }
    }
  }, [scrollLeft, width, pixelsPerSecond]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height: 30 }}
      className="block shrink-0"
    />
  );
}
