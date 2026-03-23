import { useCallback } from 'react';
import type { Track } from '../../types';
import { useProjectStore } from '../../store/project-store';
import { audioEngine } from '../../audio/engine';
import { Fader } from '../common/Fader';
import { Knob } from '../common/Knob';
import { MeterCanvas } from '../common/MeterCanvas';

interface ChannelStripProps {
  track: Track;
}

function linearToDb(value: number): string {
  if (value <= 0) return '-∞';
  const db = 20 * Math.log10(value);
  return db > -0.05 ? '0.0' : db.toFixed(1);
}

export function ChannelStrip({ track }: ChannelStripProps) {
  const setTrackVolume = useProjectStore((s) => s.setTrackVolume);
  const setTrackPan = useProjectStore((s) => s.setTrackPan);
  const toggleMute = useProjectStore((s) => s.toggleMute);
  const toggleSolo = useProjectStore((s) => s.toggleSolo);
  const selectTrack = useProjectStore((s) => s.selectTrack);
  const selectedTrackId = useProjectStore((s) => s.selectedTrackId);

  const isSelected = selectedTrackId === track.id;

  const getLevel = useCallback(() => {
    const node = audioEngine.getTrack(track.id);
    return node ? node.getPeakLevel() : 0;
  }, [track.id]);

  return (
    <div
      className="flex flex-col items-center gap-1.5 p-2 rounded cursor-pointer transition-colors"
      style={{
        borderTop: `3px solid ${track.color}`,
        backgroundColor: isSelected ? 'var(--bg-tertiary)' : 'var(--bg-secondary)',
        border: isSelected ? `1px solid ${track.color}` : '1px solid var(--track-border)',
        borderTopWidth: 3,
        borderTopColor: track.color,
        minWidth: 72,
      }}
      onClick={() => selectTrack(track.id)}
    >
      {/* Track name */}
      <span className="text-[10px] font-medium truncate max-w-[60px] text-center">
        {track.name}
      </span>

      {/* Pan knob */}
      <div className="flex flex-col items-center">
        <span className="text-[8px] text-[var(--text-secondary)] uppercase">Pan</span>
        <Knob
          value={track.pan}
          onChange={(v) => setTrackPan(track.id, v)}
          min={-1}
          max={1}
          size={28}
          color={track.color}
        />
        <span className="text-[8px] text-[var(--text-secondary)]">
          {track.pan === 0 ? 'C' : track.pan < 0 ? `L${Math.round(Math.abs(track.pan) * 100)}` : `R${Math.round(track.pan * 100)}`}
        </span>
      </div>

      {/* Fader + Meter row */}
      <div className="flex items-end gap-1">
        <Fader
          value={track.volume}
          onChange={(v) => setTrackVolume(track.id, v)}
          height={100}
          width={28}
          color={track.color}
        />
        <MeterCanvas
          getLevel={getLevel}
          width={6}
          height={100}
        />
      </div>

      {/* dB readout */}
      <span className="text-[9px] font-mono text-[var(--text-secondary)]">
        {linearToDb(track.volume)} dB
      </span>

      {/* Mute / Solo / Arm */}
      <div className="flex gap-1">
        <button
          onClick={(e) => { e.stopPropagation(); toggleMute(track.id); }}
          className={`w-6 h-5 text-[10px] font-bold rounded transition-colors ${
            track.muted
              ? 'bg-[var(--accent)] text-white'
              : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-white'
          }`}
          title="Mute"
        >
          M
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); toggleSolo(track.id); }}
          className={`w-6 h-5 text-[10px] font-bold rounded transition-colors ${
            track.soloed
              ? 'bg-yellow-500 text-black'
              : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-white'
          }`}
          title="Solo"
        >
          S
        </button>
      </div>
    </div>
  );
}
