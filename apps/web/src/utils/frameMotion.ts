const REFERENCE_FPS = 60;
const MAX_DELTA = 0.1;

const toReferenceFrames = (delta: number) => Math.min(delta, MAX_DELTA) * REFERENCE_FPS;

/**
 * 기준 주사율(REFERENCE_FPS)에서 프레임당 `factor`만큼 보간하던 `lerp`를
 * 실제 경과 시간(`delta`)에 독립적인 지수 감쇠 보간으로 변환한다.
 */
export function dampFrame(current: number, target: number, factor: number, delta: number) {
  const t = 1 - (1 - factor) ** toReferenceFrames(delta);
  return (1 - t) * current + t * target;
}

/**
 * 기준 주사율(REFERENCE_FPS)에서 프레임당 `step`만큼 증가하던 값을
 * 실제 경과 시간(`delta`)에 비례한 변화량으로 변환한다.
 */
export function stepFrame(step: number, delta: number) {
  return step * toReferenceFrames(delta);
}
