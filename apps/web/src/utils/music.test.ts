import { describe, expect, it } from 'vitest';
import { calculateIsSolo } from './music';

const allUnmuted = {
  vocal: false,
  drum: false,
  guitar: false,
  bass: false,
  piano: false,
  other: false
};

describe('calculateIsSolo', () => {
  it('해당 트랙만 음소거 해제되어 있으면 true를 반환한다', () => {
    const muted = { ...allUnmuted, vocal: true, drum: true, bass: true, piano: true, other: true };
    expect(calculateIsSolo('guitar', muted)).toBe(true);
    expect(calculateIsSolo('vocal', muted)).toBe(false);
  });

  it('다른 트랙도 함께 켜져 있거나 모든 트랙이 음소거면 false를 반환한다', () => {
    expect(calculateIsSolo('guitar', allUnmuted)).toBe(false);
    expect(
      calculateIsSolo('guitar', {
        vocal: true,
        drum: true,
        guitar: true,
        bass: true,
        piano: true,
        other: true
      })
    ).toBe(false);
  });
});
