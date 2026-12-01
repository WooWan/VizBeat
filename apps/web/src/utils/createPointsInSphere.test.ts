import { BufferAttribute, BufferGeometry } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPointsInSphere } from './createPointsInSphere';

describe('createPointsInSphere', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stride=3의 배수 길이(count * 3)로 유한한 좌표를 생성한다', () => {
    const count = 1667;
    const radius = 1.2;
    const positions = createPointsInSphere(count, radius);

    expect(positions).toBeInstanceOf(Float32Array);
    expect(positions.length).toBe(count * 3);
    expect(positions.length % 3).toBe(0);

    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i];
      const y = positions[i + 1];
      const z = positions[i + 2];

      expect(Number.isFinite(x)).toBe(true);
      expect(Number.isFinite(y)).toBe(true);
      expect(Number.isFinite(z)).toBe(true);

      const distance = Math.hypot(x, y, z);
      expect(distance).toBeLessThanOrEqual(radius + 1e-6);
    }
  });

  it('난수 경계값(0, 1 근사치)에서도 NaN 없이 반경 내부 좌표를 반환한다', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const zeroPositions = createPointsInSphere(4, 1.2);
    expect(Array.from(zeroPositions).every((v) => Number.isFinite(v))).toBe(true);

    vi.spyOn(Math, 'random').mockReturnValue(1 - Number.EPSILON);
    const edgePositions = createPointsInSphere(4, 1.2);
    for (let i = 0; i < edgePositions.length; i += 3) {
      const distance = Math.hypot(edgePositions[i], edgePositions[i + 1], edgePositions[i + 2]);
      expect(Number.isFinite(distance)).toBe(true);
      expect(distance).toBeLessThanOrEqual(1.2 + 1e-5);
    }
  });

  it('Three.js BufferGeometry의 computeBoundingSphere에서 NaN 없이 바운딩 구를 계산한다', () => {
    const positions = createPointsInSphere(1667, 1.2);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.computeBoundingSphere();

    expect(geometry.boundingSphere).not.toBeNull();
    expect(Number.isFinite(geometry.boundingSphere!.radius)).toBe(true);
    expect(geometry.boundingSphere!.radius).toBeGreaterThan(0);
    expect(geometry.boundingSphere!.radius).toBeLessThanOrEqual(1.2 + geometry.boundingSphere!.center.length() + 1e-5);
  });
});
