import { describe, expect, it } from 'vitest';
import { formatTime } from './time';

describe('formatTime', () => {
  it('초 단위 시간을 MM:SS 형식으로 변환한다', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(9.8)).toBe('00:09');
    expect(formatTime(65)).toBe('01:05');
    expect(formatTime(600)).toBe('10:00');
  });
});
