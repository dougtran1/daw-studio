export class Recorder {
  private workletNode: AudioWorkletNode | null = null;
  private mediaStreamSource: MediaStreamAudioSourceNode | null = null;
  private chunks: Float32Array[] = [];
  private workletReady = false;
  private stream: MediaStream | null = null;

  async init(ctx: AudioContext): Promise<void> {
    if (this.workletReady) return;
    await ctx.audioWorklet.addModule('/worklets/recorder-processor.js');
    this.workletReady = true;
  }

  async start(ctx: AudioContext, deviceId?: string): Promise<void> {
    await this.init(ctx);

    this.chunks = [];

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: deviceId ? { exact: deviceId } : undefined,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    this.mediaStreamSource = ctx.createMediaStreamSource(this.stream);
    this.workletNode = new AudioWorkletNode(ctx, 'recorder-processor');

    this.workletNode.port.onmessage = (e) => {
      if (e.data.type === 'audio') {
        this.chunks.push(e.data.buffer);
      }
    };

    this.mediaStreamSource.connect(this.workletNode);
    // Don't connect to destination to avoid feedback
    this.workletNode.port.postMessage({ command: 'start' });
  }

  stop(ctx: AudioContext): AudioBuffer | null {
    if (!this.workletNode) return null;

    this.workletNode.port.postMessage({ command: 'stop' });
    this.mediaStreamSource?.disconnect();
    this.workletNode.disconnect();

    // Stop all mic tracks
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }

    this.workletNode = null;
    this.mediaStreamSource = null;

    if (this.chunks.length === 0) return null;

    // Merge chunks into a single AudioBuffer
    const totalLength = this.chunks.reduce((sum, c) => sum + c.length, 0);
    const merged = new Float32Array(totalLength);
    let offset = 0;
    for (const chunk of this.chunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }

    const buffer = ctx.createBuffer(1, totalLength, ctx.sampleRate);
    buffer.copyToChannel(merged, 0);
    this.chunks = [];
    return buffer;
  }

  get isRecording(): boolean {
    return this.workletNode !== null;
  }
}

export const recorder = new Recorder();
