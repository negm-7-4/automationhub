import { describe, expect, it } from 'vitest';
import { formatDuration, formatNumber, initials } from './utils';

describe('utils', () => {
  it('formats durations', () => {
    expect(formatDuration(null)).toBe('—');
    expect(formatDuration(500)).toBe('500ms');
    expect(formatDuration(1500)).toBe('1.5s');
    expect(formatDuration(65_000)).toBe('1m 5s');
  });

  it('formats numbers compactly above 10k', () => {
    expect(formatNumber(500)).toBe('500');
    expect(formatNumber(12_000)).toMatch(/12K/i);
  });

  it('derives initials', () => {
    expect(initials('Mohamed Negm')).toBe('MN');
    expect(initials('demo')).toBe('D');
  });
});
