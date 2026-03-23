import { useCallback } from 'react';
import { useProjectStore } from '../../store/project-store';
import { audioEngine } from '../../audio/engine';
import { ChannelStrip } from './ChannelStrip';
import { Fader } from '../common/Fader';
import { MeterCanvas } from '../common/MeterCanvas';

export function MixerPanel() {
  const tracks = useProjectStore((s) => s.project.tracks);
  const masterVolume = useProjectStore((s) => s.project.masterVolume);
  const setMasterVolume = useProjectStore((s) => s.setMasterVolume);

  const getMasterLevel = useCallback(() => {
    const analyser = audioEngine.masterAnalyserNode;
    if (!analyser) return 0;
    const data = new Float32Array(analyser.frequencyBinCount);
    analyser.getFloatTimeDomainData(data);
    let peak = 0;
    for (let i = 0; i < data.length; i++) {
      const abs = Math.abs(data[i]);
      if (abs > peak) peak = abs;
    }
    return peak;
  }, []);

  function linearToDb(value: number): string {
    if (value <= 0) return '-∞';
    const db = 20 * Math.log10(value);
    return db > -0.05 ? '0.0' : db.toFixed(1);
  }

  return (
    <div className="bg-[var(--bg-secondary)] border-t border-[var(--track-border)] shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1 border-b border-[var(--track-border)]">
        <span className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
          Mixer
        </span>
        <span className="text-[9px] text-[var(--text-secondary)]">
          {tracks.length} track{tracks.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="flex items-end gap-2 p-3 overflow-x-auto">
        {/* Channel strips */}
        {tracks.map((track) => (
          <ChannelStrip key={track.id} track={track} />
        ))}

        {/* Separator */}
        {tracks.length > 0 && (
          <div className="w-px bg-[var(--track-border)] self-stretch mx-1" />
        )}

        {/* Master strip */}
        <div
          className="flex flex-col items-center gap-1.5 p-2 rounded"
          style={{
            backgroundColor: 'var(--bg-primary)',
            border: '1px solid var(--accent)',
            borderTopWidth: 3,
            borderTopColor: 'var(--accent)',
            minWidth: 80,
          }}
        >
          <span className="text-[10px] font-bold text-[var(--accent)] uppercase tracking-wider">
            Master
          </span>

          {/* Master fader + dual meters */}
          <div className="flex items-end gap-1">
            <MeterCanvas getLevel={getMasterLevel} width={6} height={100} />
            <Fader
              value={masterVolume}
              onChange={setMasterVolume}
              height={100}
              width={32}
              color="var(--accent)"
            />
            <MeterCanvas getLevel={getMasterLevel} width={6} height={100} />
          </div>

          {/* dB readout */}
          <span className="text-[9px] font-mono text-[var(--text-secondary)]">
            {linearToDb(masterVolume)} dB
          </span>
        </div>
      </div>
    </div>
  );
}
