import { useRef, useEffect, useCallback, useState } from 'react';
import type { AudioClip } from '../../types';
import { transport } from '../../audio/transport';
import { getCachedPeaks } from '../../audio/utils/waveform-cache';
import { useProjectStore } from '../../store/project-store';
import { useUIStore } from '../../store/ui-store';

interface ClipViewProps {
  clip: AudioClip;
  pixelsPerSecond: number;
  trackColor: string;
}

type DragMode = 'move' | 'trim-left' | 'trim-right' | null;

const TRIM_HANDLE_WIDTH = 6;

export function ClipView({ clip, pixelsPerSecond, trackColor }: ClipViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const updateClip = useProjectStore((s) => s.updateClip);
  const width = clip.duration * pixelsPerSecond;
  const height = 50;

  // Drag state
  const [dragMode, setDragMode] = useState<DragMode>(null);
  const dragStart = useRef({ x: 0, startTime: 0, offset: 0, duration: 0 });

  // Draw waveform
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = trackColor + '30';
    ctx.fillRect(0, 0, width, height);

    // Border
    ctx.strokeStyle = trackColor + '80';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

    // Trim handles visual
    ctx.fillStyle = trackColor + '50';
    ctx.fillRect(0, 0, TRIM_HANDLE_WIDTH, height);
    ctx.fillRect(width - TRIM_HANDLE_WIDTH, 0, TRIM_HANDLE_WIDTH, height);

    // Draw waveform
    const buffer = transport.getAudioBuffer(clip.audioBlobKey);
    if (!buffer) {
      ctx.fillStyle = '#ffffff80';
      ctx.font = '10px sans-serif';
      ctx.fillText(clip.name, 4, 14);
      return;
    }

    const samplesPerPixel = Math.max(1, Math.floor(buffer.sampleRate / pixelsPerSecond));
    const peaks = getCachedPeaks(clip.audioBlobKey, buffer, samplesPerPixel);

    const centerY = height / 2;
    const amplitude = height / 2 - 2;
    const offsetPixels = Math.floor(clip.offset * pixelsPerSecond);

    ctx.fillStyle = trackColor + 'cc';
    for (let x = 0; x < width; x++) {
      const peakIdx = (offsetPixels + x) * 2;
      if (peakIdx + 1 >= peaks.length) break;

      const min = peaks[peakIdx];
      const max = peaks[peakIdx + 1];

      const y1 = centerY - max * amplitude;
      const y2 = centerY - min * amplitude;
      ctx.fillRect(x, y1, 1, Math.max(1, y2 - y1));
    }

    // Clip name overlay
    ctx.fillStyle = '#ffffffcc';
    ctx.font = '10px sans-serif';
    ctx.fillText(clip.name, TRIM_HANDLE_WIDTH + 2, 12);
  }, [clip, pixelsPerSecond, trackColor, width]);

  const getCursorForPosition = useCallback(
    (localX: number): string => {
      if (localX < TRIM_HANDLE_WIDTH) return 'ew-resize';
      if (localX > width - TRIM_HANDLE_WIDTH) return 'ew-resize';
      return 'grab';
    },
    [width]
  );

  const getDragModeForPosition = useCallback(
    (localX: number): DragMode => {
      if (localX < TRIM_HANDLE_WIDTH) return 'trim-left';
      if (localX > width - TRIM_HANDLE_WIDTH) return 'trim-right';
      return 'move';
    },
    [width]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.stopPropagation();
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

      const rect = e.currentTarget.getBoundingClientRect();
      const localX = e.clientX - rect.left;
      const mode = getDragModeForPosition(localX);

      setDragMode(mode);
      dragStart.current = {
        x: e.clientX,
        startTime: clip.startTime,
        offset: clip.offset,
        duration: clip.duration,
      };
    },
    [clip.startTime, clip.offset, clip.duration, getDragModeForPosition]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragMode) {
        // Update cursor on hover
        const rect = e.currentTarget.getBoundingClientRect();
        const localX = e.clientX - rect.left;
        (e.currentTarget as HTMLElement).style.cursor = getCursorForPosition(localX);
        return;
      }

      const dx = e.clientX - dragStart.current.x;
      const dt = dx / pixelsPerSecond;

      const buffer = transport.getAudioBuffer(clip.audioBlobKey);
      const bufferDuration = buffer?.duration ?? clip.offset + clip.duration;

      if (dragMode === 'move') {
        const newStart = Math.max(0, dragStart.current.startTime + dt);
        updateClip(clip.trackId, clip.id, { startTime: newStart });
      } else if (dragMode === 'trim-left') {
        // Moving left edge: adjusts startTime and offset, keeps right edge fixed
        const maxTrim = dragStart.current.duration - 0.05; // minimum 50ms
        const trimDt = Math.max(-dragStart.current.offset, Math.min(maxTrim, dt));
        updateClip(clip.trackId, clip.id, {
          startTime: dragStart.current.startTime + trimDt,
          offset: dragStart.current.offset + trimDt,
          duration: dragStart.current.duration - trimDt,
        });
      } else if (dragMode === 'trim-right') {
        // Moving right edge: adjusts duration only
        const maxDuration = bufferDuration - dragStart.current.offset;
        const newDuration = Math.max(0.05, Math.min(maxDuration, dragStart.current.duration + dt));
        updateClip(clip.trackId, clip.id, { duration: newDuration });
      }
    },
    [dragMode, pixelsPerSecond, clip, updateClip, getCursorForPosition]
  );

  const handlePointerUp = useCallback(() => {
    setDragMode(null);
  }, []);

  return (
    <div
      className="absolute top-[4px] rounded-sm overflow-hidden"
      style={{
        left: clip.startTime * pixelsPerSecond,
        width,
        height,
        cursor: dragMode === 'move' ? 'grabbing' : undefined,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      <canvas
        ref={canvasRef}
        style={{ width, height, pointerEvents: 'none' }}
        className="block"
      />
    </div>
  );
}
