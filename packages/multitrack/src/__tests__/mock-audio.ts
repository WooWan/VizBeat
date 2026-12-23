export interface GainEvent {
  type: 'set' | 'linearRamp' | 'cancel';
  value?: number;
  time: number;
}

export class MockAudioParam {
  value = 1;
  events: GainEvent[] = [];

  setValueAtTime(value: number, time: number): this {
    this.value = value;
    this.events.push({ type: 'set', value, time });
    return this;
  }

  linearRampToValueAtTime(value: number, endTime: number): this {
    this.value = value;
    this.events.push({ type: 'linearRamp', value, time: endTime });
    return this;
  }

  cancelScheduledValues(time: number): this {
    this.events.push({ type: 'cancel', time });
    return this;
  }
}

export class MockAudioNode {
  connections = new Set<MockAudioNode>();
  disconnected = false;

  connect(destination: MockAudioNode): MockAudioNode {
    this.connections.add(destination);
    return destination;
  }

  disconnect(destination?: MockAudioNode): void {
    if (destination) {
      this.connections.delete(destination);
    } else {
      this.connections.clear();
      this.disconnected = true;
    }
  }
}

export class MockGainNode extends MockAudioNode {
  gain = new MockAudioParam();
}

export interface ScheduledStart {
  when: number;
  offset?: number;
  duration?: number;
}

export class MockAudioBufferSourceNode extends MockAudioNode {
  buffer: AudioBuffer | null = null;
  onended: (() => void) | null = null;
  started: ScheduledStart | null = null;
  stoppedAt: number | null = null;

  start(when = 0, offset?: number, duration?: number): void {
    this.started = { when, offset, duration };
  }

  stop(when = 0): void {
    this.stoppedAt = when;
  }

  triggerEnded(): void {
    this.onended?.();
  }
}

export function createMockAudioBuffer(durationSeconds: number, sampleRate = 48000, channels = 2): AudioBuffer {
  const length = Math.max(1, Math.round(durationSeconds * sampleRate));
  const data = Array.from({ length: channels }, () => new Float32Array(length));
  return {
    sampleRate,
    length,
    duration: length / sampleRate,
    numberOfChannels: channels,
    getChannelData(channel: number) {
      return data[channel];
    },
    copyFromChannel(dest: Float32Array, ch: number, offset = 0) {
      dest.set(data[ch].subarray(offset, offset + dest.length));
    },
    copyToChannel(src: Float32Array, ch: number, offset = 0) {
      data[ch].set(src, offset);
    }
  } as AudioBuffer;
}

export class MockAudioContext {
  currentTime = 0;
  sampleRate = 48000;
  state: AudioContextState | 'interrupted' = 'running';
  destination = new MockAudioNode();
  gainNodes: MockGainNode[] = [];
  sourceNodes: MockAudioBufferSourceNode[] = [];
  closed = false;
  resumeBlocked = false;
  resumeCalls = 0;

  createGain(): GainNode {
    const node = new MockGainNode();
    this.gainNodes.push(node);
    return node as unknown as GainNode;
  }

  createBufferSource(): AudioBufferSourceNode {
    const node = new MockAudioBufferSourceNode();
    this.sourceNodes.push(node);
    return node as unknown as AudioBufferSourceNode;
  }

  createBuffer(channels: number, length: number, sampleRate: number): AudioBuffer {
    return createMockAudioBuffer(length / sampleRate, sampleRate, channels);
  }

  async decodeAudioData(arrayBuffer: ArrayBuffer): Promise<AudioBuffer> {
    const seconds = Math.max(1, arrayBuffer.byteLength / 1000);
    return createMockAudioBuffer(seconds, this.sampleRate, 2);
  }

  async resume(): Promise<void> {
    this.resumeCalls++;
    if (!this.resumeBlocked && (this.state === 'suspended' || this.state === 'interrupted')) {
      this.state = 'running';
    }
  }

  async close(): Promise<void> {
    this.closed = true;
    this.state = 'closed';
  }
}
