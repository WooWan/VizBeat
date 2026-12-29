const REFERENCE_FPS = 120;
const MAX_DELTA = 0.1;

const toReferenceFrames = (delta: number) => Math.min(delta, MAX_DELTA) * REFERENCE_FPS;

export function dampFrame(current: number, target: number, factor: number, delta: number) {
  const t = 1 - (1 - factor) ** toReferenceFrames(delta);
  return (1 - t) * current + t * target;
}

export function stepFrame(step: number, delta: number) {
  return step * toReferenceFrames(delta);
}
