export interface WaveformPeaks {
  peaks: Float32Array; // [min, max, min, max, ...]
  samplesPerPixel: number;
}

export function computePeaks(buffer: AudioBuffer, samplesPerPixel: number): Float32Array {
  // Mix down to mono for display
  const channel = buffer.getChannelData(0);
  const length = Math.ceil(channel.length / samplesPerPixel);
  const peaks = new Float32Array(length * 2);

  for (let i = 0; i < length; i++) {
    let min = 1.0;
    let max = -1.0;
    const start = i * samplesPerPixel;
    const end = Math.min(start + samplesPerPixel, channel.length);

    for (let j = start; j < end; j++) {
      if (channel[j] < min) min = channel[j];
      if (channel[j] > max) max = channel[j];
    }

    peaks[i * 2] = min;
    peaks[i * 2 + 1] = max;
  }

  return peaks;
}

const cache = new Map<string, Map<number, Float32Array>>();

export function getCachedPeaks(
  key: string,
  buffer: AudioBuffer,
  samplesPerPixel: number
): Float32Array {
  let resolutions = cache.get(key);
  if (!resolutions) {
    resolutions = new Map();
    cache.set(key, resolutions);
  }

  let peaks = resolutions.get(samplesPerPixel);
  if (!peaks) {
    peaks = computePeaks(buffer, samplesPerPixel);
    resolutions.set(samplesPerPixel, peaks);
  }

  return peaks;
}

export function clearPeaksCache(key: string): void {
  cache.delete(key);
}
