import { describe, expect, it } from 'vitest';
import {
  caretAfterFormat,
  formatMoneyValue,
  parseIntegerInput,
  parseMoneyInput,
} from './numeric-input';

describe('parseMoneyInput', () => {
  it.each([
    ['1000000', '1000000', '1.000.000'],
    ['0555', '555', '555'],
    ['00', '0', '0'],
    ['1.250.000', '1250000', '1.250.000'],
    ['Rp 1.250.000', '1250000', '1.250.000'],
    ['abc', '', ''],
    ['', '', ''],
    ['-5', '5', '5'],
    ['12,345', '12.34', '12,34'],
    ['0,5', '0.5', '0,5'],
    ['12,', '12', '12,'],
    [',', '0', '0,'],
  ])('mengurai %j menjadi canonical %j dan tampilan %j', (raw, canonical, display) => {
    expect(parseMoneyInput(raw)).toEqual({ canonical, display });
  });

  it('memotong bilangan bulat di atas 16 digit', () => {
    expect(parseMoneyInput('12345678901234567890').canonical).toBe('1234567890123456');
  });

  it('membuang desimal bila maxFractionDigits 0', () => {
    expect(parseMoneyInput('12,5', { maxFractionDigits: 0 }).canonical).toBe('125');
  });
});

describe('formatMoneyValue', () => {
  it('menyembunyikan desimal yang seluruhnya nol', () => {
    expect(formatMoneyValue('1250000.00')).toBe('1.250.000');
  });

  it('mempertahankan desimal bermakna', () => {
    expect(formatMoneyValue('1250000.5')).toBe('1.250.000,5');
  });

  it('mengembalikan string kosong untuk nilai kosong', () => {
    expect(formatMoneyValue('')).toBe('');
  });

  it('mengembalikan teks apa adanya bila bukan angka kanonik (mis. sel CSV tidak valid)', () => {
    expect(formatMoneyValue('abc')).toBe('abc');
    expect(formatMoneyValue('1.250.000,50')).toBe('1.250.000,50');
  });
});

describe('parseIntegerInput', () => {
  it.each([
    ['007', 7, '7'],
    ['', null, ''],
    ['a1b2', 12, '12'],
    ['0', 0, '0'],
  ])('mengurai %j', (raw, value, display) => {
    expect(parseIntegerInput(raw)).toEqual({ value, display });
  });
});

describe('caretAfterFormat', () => {
  it('menaruh kursor di ujung saat mengetik di ujung', () => {
    expect(caretAfterFormat('1.2500', 6, '12.500')).toBe(6);
  });

  it('menjaga kursor setelah digit yang sama saat menyisipkan di tengah', () => {
    expect(caretAfterFormat('1.2950.000', 4, '12.950.000')).toBe(4);
  });
});
