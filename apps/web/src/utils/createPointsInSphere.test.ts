import { describe, expect, it } from 'vitest';
import { createPointsInSphere } from './createPointsInSphere';

describe('createPointsInSphere', () => {
  it('count * 3 길이로 반경 내부의 유한한 좌표를 생성한다', () => {
    const count = 1667;
    const radius = 1.2;
    const positions = createPointsInSphere(count, radius);

    expect(positions).toBeInstanceOf(Float32Array);
    expect(positions.length).toBe(count * 3);
    expect(positions.every(Number.isFinite)).toBe(true);

    let maxDistance = 0;
    for (let i = 0; i < positions.length; i += 3) {
      const distance = Math.hypot(positions[i], positions[i + 1], positions[i + 2]);
      if (distance > maxDistance) maxDistance = distance;
    }

    expect(maxDistance).toBeLessThanOrEqual(radius + 1e-6);
  });

  it('난수 경계값(0, 1 근사치)에서도 NaN 없이 반경 내부 좌표를 반환한다', () => {
    const zeroPositions = createPointsInSphere(4, 1.2, () => 0);
    expect(zeroPositions.every(Number.isFinite)).toBe(true);

    const edgePositions = createPointsInSphere(4, 1.2, () => 1 - Number.EPSILON);
    expect(edgePositions.every(Number.isFinite)).toBe(true);

    let maxDistance = 0;
    for (let i = 0; i < edgePositions.length; i += 3) {
      const distance = Math.hypot(edgePositions[i], edgePositions[i + 1], edgePositions[i + 2]);
      if (distance > maxDistance) maxDistance = distance;
    }

    expect(maxDistance).toBeLessThanOrEqual(1.2 + 1e-5);
  });
});
