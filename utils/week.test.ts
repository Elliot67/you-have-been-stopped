import { describe, expect, it } from 'vitest';
import { firstDayOfWeek, weekOrder } from './week';

describe('firstDayOfWeek', () => {
  it('follows the locale', () => {
    expect(firstDayOfWeek('fr')).toBe(1);
    expect(firstDayOfWeek('fr-FR')).toBe(1);
    expect(firstDayOfWeek('en-GB')).toBe(1);
    expect(firstDayOfWeek('en-US')).toBe(0);
    expect(firstDayOfWeek('en')).toBe(0);
    expect(firstDayOfWeek('pt-BR')).toBe(0);
    expect(firstDayOfWeek('ar-EG')).toBe(6);
  });

  it('falls back to Monday on an invalid locale', () => {
    expect(firstDayOfWeek('not a locale!')).toBe(1);
  });
});

describe('weekOrder', () => {
  it('lists the 7 days from the first one', () => {
    expect(weekOrder(1)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(weekOrder(0)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(weekOrder(6)).toEqual([6, 0, 1, 2, 3, 4, 5]);
  });
});
