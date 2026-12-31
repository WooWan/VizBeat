import { calculateRms, normalizeSample } from './waveform';

describe('normalizeSample', () => {
  it('무음 기준값을 중심으로 파형의 부호를 유지한다.', () => {
    expect(normalizeSample(0)).toBe(-1);
    expect(normalizeSample(128)).toBe(0);
    expect(normalizeSample(255)).toBe(127 / 128);
  });
});

describe('calculateRms', () => {
  it('빈 버퍼와 무음의 RMS는 0이다.', () => {
    expect(calculateRms(new Uint8Array(0))).toBe(0);
    expect(calculateRms(new Uint8Array(128).fill(128))).toBe(0);
  });

  it('크기가 같은 양수와 음수 샘플이 서로 상쇄되지 않는다.', () => {
    expect(calculateRms(Uint8Array.of(64, 192))).toBe(0.5);
  });

  it('같은 신호가 첫 번째에 있든 마지막에 있든 동일하게 반영한다.', () => {
    expect(calculateRms(Uint8Array.of(192, 128, 128, 128))).toBe(0.25);
    expect(calculateRms(Uint8Array.of(128, 128, 128, 192))).toBe(0.25);
  });
});
