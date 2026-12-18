import { describe, expect, it } from 'vitest';
import { completeTime, formatTimeTyping } from './time-format';

describe('input jam', () => {
  it.each([
    ['', ''],
    ['9', '09'],
    ['2', '2'],
    ['930', '09:30'],
    ['093', '09:3'],
    ['0930', '09:30'],
    ['09:30xyz', '09:30'],
    ['123456', '12:34'],
  ])('mengetik %s menjadi %s', (raw, expected) => {
    expect(formatTimeTyping(raw)).toBe(expected);
  });
  it.each([
    ['', ''],
    ['9', '09:00'],
    ['14', '14:00'],
    ['930', '09:30'],
    ['0930', '09:30'],
  ])('melengkapi %s menjadi %s', (raw, expected) => {
    expect(completeTime(raw)).toBe(expected);
  });
});
