import { useRef, useEffect, useCallback } from 'react';

interface MeterCanvasProps {
  getLevel: () => number; // 0–1 peak level
  width?: number;
  height?: number;
  orientation?: 'vertical' | 'horizontal';
}

const GREEN = '#22c55e';
const YELLOW = '#eab308';
const RED = '#ef4444';
const BG = '#1a1a2e';
const CLIP_THRESHOLD = 0.95;
const WARN_THRESHOLD = 0.7;

export function MeterCanvas({
  getLevel,
  width = 8,
  height = 120,
  orientation = 'vertical',
}: MeterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const smoothedRef = useRef(0);
  const peakRef = useRef(0);
  const peakHoldRef = useRef(0);
  const peakDecayRef = useRef(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rawLevel = getLevel();

    // Smooth the level (fast attack, slow release)
    const attack = 0.8;
    const release = 0.95;
    if (rawLevel > smoothedRef.current) {
      smoothedRef.current = smoothedRef.current * (1 - attack) + rawLevel * attack;
    } else {
      smoothedRef.current *= release;
    }

    // Peak hold with decay
    if (rawLevel > peakRef.current) {
      peakRef.current = rawLevel;
      peakHoldRef.current = 30; // hold for ~30 frames
    } else if (peakHoldRef.current > 0) {
      peakHoldRef.current--;
    } else {
      peakRef.current *= 0.97;
      peakDecayRef.current = peakRef.current;
    }

    const level = smoothedRef.current;
    const peak = peakRef.current;
    const w = canvas.width;
    const h = canvas.height;

    // Clear
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, w, h);

    if (orientation === 'vertical') {
      // Draw meter segments
      const segments = 30;
      const segHeight = (h - segments + 1) / segments;
      const gapSize = 1;

      for (let i = 0; i < segments; i++) {
        const segLevel = (segments - i) / segments;
        const y = i * (segHeight + gapSize);

        if (segLevel <= level) {
          if (segLevel > CLIP_THRESHOLD) {
            ctx.fillStyle = RED;
          } else if (segLevel > WARN_THRESHOLD) {
            ctx.fillStyle = YELLOW;
          } else {
            ctx.fillStyle = GREEN;
          }
        } else {
          // Dim version
          if (segLevel > CLIP_THRESHOLD) {
            ctx.fillStyle = '#3a1111';
          } else if (segLevel > WARN_THRESHOLD) {
            ctx.fillStyle = '#2a2511';
          } else {
            ctx.fillStyle = '#112211';
          }
        }

        ctx.fillRect(0, y, w, segHeight);
      }

      // Peak indicator line
      if (peak > 0.01) {
        const peakY = h * (1 - peak);
        ctx.fillStyle = peak > CLIP_THRESHOLD ? RED : '#ffffff';
        ctx.fillRect(0, peakY, w, 2);
      }
    } else {
      // Horizontal meter
      const fillWidth = level * w;
      const gradient = ctx.createLinearGradient(0, 0, w, 0);
      gradient.addColorStop(0, GREEN);
      gradient.addColorStop(WARN_THRESHOLD, YELLOW);
      gradient.addColorStop(CLIP_THRESHOLD, RED);

      ctx.fillStyle = '#112211';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, fillWidth, h);
    }

    animRef.current = requestAnimationFrame(draw);
  }, [getLevel, orientation]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ width, height, borderRadius: 2 }}
    />
  );
}
