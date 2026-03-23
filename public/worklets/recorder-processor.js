class RecorderProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._recording = false;
    this.port.onmessage = (e) => {
      if (e.data.command === 'start') this._recording = true;
      if (e.data.command === 'stop') {
        this._recording = false;
        this.port.postMessage({ type: 'stopped' });
      }
    };
  }

  process(inputs) {
    if (this._recording && inputs[0] && inputs[0][0]) {
      const channelData = new Float32Array(inputs[0][0]);
      this.port.postMessage(
        { type: 'audio', buffer: channelData },
        [channelData.buffer]
      );
    }
    return true;
  }
}

registerProcessor('recorder-processor', RecorderProcessor);
