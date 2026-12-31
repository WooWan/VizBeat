import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPointsInSphere } from './createPointsInSphere';

describe('createPointsInSphere', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('난수 경계값에서도 반경 내부의 유한한 좌표를 요청한 수만큼 생성한다', () => {
    const count = 4;
    const radius = 1.2;

    for (const random of [0, 0.5, 1 - Number.EPSILON]) {
      vi.spyOn(Math, 'random').mockReturnValue(random);
      const positions = createPointsInSphere(count, radius);

      expect(positions).toBeInstanceOf(Float32Array);
      expect(positions).toHaveLength(count * 3);

      for (let i = 0; i < positions.length; i += 3) {
        const distance = Math.hypot(positions[i], positions[i + 1], positions[i + 2]);
        expect(distance).toBeLessThanOrEqual(radius + 1e-6);
      }
    }
  });
});
