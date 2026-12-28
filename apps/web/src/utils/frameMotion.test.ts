import { describe, expect, it } from 'vitest';
import { dampFrame, stepFrame } from './frameMotion';

describe('frameMotion', () => {
  it('60Hz 한 프레임과 120Hz 두 프레임의 보간 결과가 일치한다', () => {
    const oneStep60 = dampFrame(0, 10, 0.05, 1 / 60);
    const twoSteps120 = dampFrame(dampFrame(0, 10, 0.05, 1 / 120), 10, 0.05, 1 / 120);

    expect(oneStep60).toBeCloseTo(twoSteps120, 10);
  });

  it('delta가 최대치(0.1초)를 넘어도 보폭이 클램프된다', () => {
    expect(stepFrame(1, 0.5)).toBe(stepFrame(1, 0.1));
  });
});
