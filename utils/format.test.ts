import { describe, expect, it } from 'vitest';
import { formatDuration, formatTimer, splitMinutes } from './format';

describe('formatTimer', () => {
  it.each([
    [0, '0:00'],
    [5, '0:05'],
    [59, '0:59'],
    [60, '1:00'],
    [754, '12:34'],
    [3599, '59:59'],
    [3600, '1:00:00'],
    [3723, '1:02:03'],
  ])('formats %d seconds as %s', (seconds, expected) => {
    expect(formatTimer(seconds)).toBe(expected);
  });

  it('rounds partial seconds up', () => {
    expect(formatTimer(0.2)).toBe('0:01');
  });

  it('never shows a negative time', () => {
    expect(formatTimer(-12)).toBe('0:00');
  });
});

describe('splitMinutes', () => {
  it.each([
    [0, 0, 0],
    [15, 0, 15],
    [59, 0, 59],
    [60, 1, 0],
    [90, 1, 30],
    [1440, 24, 0],
  ])('splits %d minutes into %d h %d min', (total, hours, minutes) => {
    expect(splitMinutes(total)).toEqual({ hours, minutes });
  });

  it('rounds to the minute', () => {
    expect(splitMinutes(89.6)).toEqual({ hours: 1, minutes: 30 });
    expect(splitMinutes(59.5)).toEqual({ hours: 1, minutes: 0 });
  });

  it('never returns negative values', () => {
    expect(splitMinutes(-10)).toEqual({ hours: 0, minutes: 0 });
  });
});

describe('formatDuration', () => {
  it.each([
    [0, '0 s'],
    [45, '45 s'],
    [59.9, '59 s'],
    [60, '1 min'],
    [119, '1 min'],
    [900, '15 min'],
    [3599, '59 min'],
    [3600, '1 h'],
    [3659, '1 h'],
    [5400, '1 h 30 min'],
    [90000, '25 h'],
  ])('formats %d seconds as %s', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
  });

  it('never shows a negative duration', () => {
    expect(formatDuration(-5)).toBe('0 s');
  });
});
