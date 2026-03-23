import { useRef, useState, useCallback } from 'react';
import { useProjectStore } from '../../store/project-store';
import { useUIStore } from '../../store/ui-store';
import { useTransport } from '../../hooks/useTransport';
import { TimeRuler } from './TimeRuler';
import { TrackLane } from './TrackLane';
import { Playhead } from './Playhead';
import { LoopRegion } from './LoopRegion';

export function Timeline() {
  const tracks = useProjectStore((s) => s.project.tracks);
  const pixelsPerSecond = useUIStore((s) => s.pixelsPerSecond);
  const setPixelsPerSecond = useUIStore((s) => s.setPixelsPerSecond);
  const { seek } = useTransport();

  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollLeft, setScrollLeft] = useState(0);

  const handleScroll = useCallback(() => {
    if (containerRef.current) {
      setScrollLeft(containerRef.current.scrollLeft);
    }
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        setPixelsPerSecond(pixelsPerSecond * delta);
      }
    },
    [pixelsPerSecond, setPixelsPerSecond]
  );

  const handleTimelineClick = useCallback(
    (e: React.MouseEvent) => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left + containerRef.current.scrollLeft;
        const time = x / pixelsPerSecond;
        seek(Math.max(0, time));
      }
    },
    [pixelsPerSecond, seek]
  );

  // Calculate total width based on content or minimum
  const maxClipEnd = tracks.reduce((max, track) => {
    for (const clip of track.clips) {
      const end = clip.startTime + clip.duration;
      if (end > max) max = end;
    }
    return max;
  }, 30); // minimum 30 seconds visible

  const totalWidth = (maxClipEnd + 10) * pixelsPerSecond;
  const containerWidth = containerRef.current?.clientWidth ?? 800;
  const contentHeight = Math.max(tracks.length * 60 + 100, 300);

  return (
    <div
      className="flex-1 overflow-auto bg-[var(--bg-primary)] relative"
      ref={containerRef}
      onScroll={handleScroll}
      onWheel={handleWheel}
    >
      {/* Time Ruler */}
      <div className="sticky top-0 z-10">
        <TimeRuler scrollLeft={scrollLeft} width={Math.max(totalWidth, containerWidth)} />
      </div>

      {/* Track lanes */}
      <div
        className="relative"
        style={{ width: totalWidth, minHeight: '100%' }}
        onClick={handleTimelineClick}
      >
        {/* Loop region overlay */}
        <LoopRegion scrollLeft={scrollLeft} height={contentHeight} />

        {tracks.map((track) => (
          <TrackLane key={track.id} track={track} />
        ))}

        {tracks.length === 0 && (
          <div className="flex items-center justify-center h-[200px] text-[var(--text-secondary)] text-sm">
            Import an audio file or add a track to get started
          </div>
        )}

        {/* Playhead */}
        <Playhead scrollLeft={scrollLeft} />
      </div>
    </div>
  );
}
