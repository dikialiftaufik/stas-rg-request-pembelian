import { describe, expect, it } from 'vitest';
import {
  computeTotals,
  maskAccountNumber,
  normalizePhone,
  validateSchedule,
  type FoodPolicy,
} from './rules';

const policy: FoodPolicy = {
  mealRate: '30000.00',
  snackRate: '15000.00',
  workStart: '08:00',
  workEnd: '16:00',
  overtimeStart: '18:00',
  overtimeEnd: '22:00',
  testingMinMinutes: 180,
};

// 2026-12-17 = Kamis, 2026-12-19 = Sabtu.
const THU = '2026-12-17';
const SAT = '2026-12-19';

describe('validateSchedule', () => {
  it('menerima rapat tepat di jam kerja 08:00–16:00', () => {
    expect(
      validateSchedule(
        { category: 'meeting', eventDate: THU, startTime: '08:00', endTime: '16:00' },
        policy,
      ),
    ).toBeNull();
  });

  it('menolak rapat yang mulai sebelum 08:00', () => {
    expect(
      validateSchedule(
        { category: 'meeting', eventDate: THU, startTime: '07:59', endTime: '10:00' },
        policy,
      )?.field,
    ).toBe('startTime');
  });

  it('menolak rapat yang selesai setelah 16:00', () => {
    expect(
      validateSchedule(
        { category: 'meeting', eventDate: THU, startTime: '15:00', endTime: '16:01' },
        policy,
      )?.field,
    ).toBe('endTime');
  });

  it('menolak rapat di akhir pekan', () => {
    expect(
      validateSchedule(
        { category: 'meeting', eventDate: SAT, startTime: '09:00', endTime: '11:00' },
        policy,
      )?.field,
    ).toBe('eventDate');
  });

  it('menolak pengujian 179 menit dan menerima 180 menit', () => {
    expect(
      validateSchedule(
        { category: 'testing_reporting', eventDate: THU, startTime: '09:00', endTime: '11:59' },
        policy,
      )?.field,
    ).toBe('endTime');
    expect(
      validateSchedule(
        { category: 'testing_reporting', eventDate: THU, startTime: '09:00', endTime: '12:00' },
        policy,
      ),
    ).toBeNull();
  });

  it('menerima lembur 18:00–22:00 di hari kerja dan menolak yang separuh di jam kerja', () => {
    expect(
      validateSchedule(
        { category: 'overtime', eventDate: THU, startTime: '18:00', endTime: '22:00' },
        policy,
      ),
    ).toBeNull();
    expect(
      validateSchedule(
        { category: 'overtime', eventDate: THU, startTime: '16:00', endTime: '19:00' },
        policy,
      )?.field,
    ).toBe('startTime');
  });

  it('menerima lembur akhir pekan di jam berapa pun', () => {
    expect(
      validateSchedule(
        { category: 'overtime', eventDate: SAT, startTime: '07:00', endTime: '13:00' },
        policy,
      ),
    ).toBeNull();
  });

  it('menolak selesai ≤ mulai, termasuk lewat tengah malam', () => {
    expect(
      validateSchedule(
        { category: 'meeting', eventDate: THU, startTime: '10:00', endTime: '10:00' },
        policy,
      )?.field,
    ).toBe('endTime');
    expect(
      validateSchedule(
        { category: 'overtime', eventDate: THU, startTime: '22:00', endTime: '00:30' },
        policy,
      )?.field,
    ).toBe('endTime');
  });

  it('membebaskan jam untuk kategori lainnya', () => {
    expect(
      validateSchedule(
        { category: 'other', eventDate: SAT, startTime: '03:00', endTime: '04:00' },
        policy,
      ),
    ).toBeNull();
  });
});

describe('computeTotals', () => {
  it('menghitung total pagu dari tarif per orang', () => {
    expect(computeTotals({ mealCount: 10, snackCount: 10 }, policy)).toEqual({
      mealTotal: '300000.00',
      snackTotal: '150000.00',
      grandTotal: '450000.00',
    });
  });

  it('memberi 0.00 bila jumlahnya nol', () => {
    expect(computeTotals({ mealCount: 0, snackCount: 2 }, policy).mealTotal).toBe('0.00');
  });
});

describe('normalizePhone', () => {
  it.each(['+6281234567890', '081234567890', '62 812 3456 7890'])('menormalkan %s', (value) => {
    expect(normalizePhone(value)).toBe('6281234567890');
  });

  it('menolak nomor yang terlalu pendek', () => {
    expect(normalizePhone('12345')).toBeNull();
  });
});

describe('maskAccountNumber', () => {
  it('menyisakan empat digit terakhir', () => {
    expect(maskAccountNumber('0123456789')).toBe('****6789');
  });
});
