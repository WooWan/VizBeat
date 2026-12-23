import { describe, expect, it } from 'vitest';
import { computeAudible, Mixer, RAMP_SECONDS } from '../mixer';
import { MockAudioContext, MockGainNode } from './mock-audio';

describe('Mixer', () => {
  it('computes audible state from muted and solo without losing muted state on unsolo', () => {
    const initial = computeAudible({
      vocal: { muted: false, solo: false },
      drum: { muted: true, solo: false },
      bass: { muted: false, solo: false }
    });
    expect(initial).toEqual({ vocal: true, drum: false, bass: true });

    // Solo vocal -> bass becomes inaudible, drum stays muted
    const soloed = computeAudible({
      vocal: { muted: false, solo: true },
      drum: { muted: true, solo: false },
      bass: { muted: false, solo: false }
    });
    expect(soloed).toEqual({ vocal: true, drum: false, bass: false });

    // Unsolo vocal -> drum is STILL muted, bass is audible again
    const unsoloed = computeAudible({
      vocal: { muted: false, solo: false },
      drum: { muted: true, solo: false },
      bass: { muted: false, solo: false }
    });
    expect(unsoloed).toEqual({ vocal: true, drum: false, bass: true });
  });

  it('routes trackGain -> playbackGain -> masterGain -> destination and exposes taps immediately', () => {
    const ctx = new MockAudioContext();
    const mixer = new Mixer({
      audioContext: ctx as unknown as AudioContext,
      tracks: {
        vocal: { src: 'vocal.m4a', volume: 0.8 },
        drum: { src: 'drum.m4a', volume: 0.5, muted: true }
      }
    });

    const vocalOut = mixer.output('vocal') as unknown as MockGainNode;
    const drumOut = mixer.output('drum') as unknown as MockGainNode;
    const masterOut = mixer.output() as unknown as MockGainNode;

    expect(vocalOut.gain.value).toBe(0.8);
    expect(drumOut.gain.value).toBe(0);
    expect(masterOut.connections.has(ctx.destination)).toBe(true);
    expect(vocalOut.connections.size).toBe(1);
    expect(drumOut.connections.size).toBe(1);
  });

  it('ramps gains smoothly when changing track mix and master volume/mute', () => {
    const ctx = new MockAudioContext();
    ctx.currentTime = 5;

    const mixer = new Mixer({
      audioContext: ctx as unknown as AudioContext,
      tracks: {
        vocal: { src: 'v.m4a', volume: 1 },
        drum: { src: 'd.m4a', volume: 0.5 }
      }
    });

    mixer.setTrack('vocal', { solo: true });
    const drumOut = mixer.output('drum') as unknown as MockGainNode;
    expect(mixer.getTrackState('drum').audible).toBe(false);
    expect(drumOut.gain.events).toContainEqual({ type: 'linearRamp', value: 0, time: 5 + RAMP_SECONDS });

    // Master volume and mute do not overwrite individual track volumes
    mixer.setVolume(0.4);
    expect(mixer.getMasterState()).toEqual({ volume: 0.4, muted: false });
    expect(mixer.getTrackState('vocal').volume).toBe(1);
    expect(mixer.getTrackState('drum').volume).toBe(0.5);

    mixer.setMuted(true);
    const masterOut = mixer.output() as unknown as MockGainNode;
    expect(masterOut.gain.events[masterOut.gain.events.length - 1]).toEqual({
      type: 'linearRamp',
      value: 0,
      time: 5 + RAMP_SECONDS
    });
  });

  it('recovers suspended and Safari interrupted AudioContext and rejects when autoplay is blocked', async () => {
    const ctx = new MockAudioContext();
    const mixer = new Mixer({
      audioContext: ctx as unknown as AudioContext,
      tracks: { vocal: { src: 'v.m4a' } }
    });

    ctx.state = 'suspended';
    await mixer.resumeContext();
    expect(ctx.state).toBe('running');

    ctx.state = 'interrupted';
    await mixer.resumeContext();
    expect(ctx.state).toBe('running');

    ctx.state = 'suspended';
    ctx.resumeBlocked = true;
    await expect(mixer.resumeContext()).rejects.toThrow(/autoplay/i);
  });

  it('does not close an injected AudioContext on destroy', () => {
    const ctx = new MockAudioContext();
    const mixer = new Mixer({
      audioContext: ctx as unknown as AudioContext,
      tracks: { vocal: { src: 'v.m4a' } }
    });

    mixer.destroy();
    expect(ctx.closed).toBe(false);
  });
});
