import Decimal from 'decimal.js';

export type FoodCategory = 'overtime' | 'meeting' | 'testing_reporting' | 'other';

export interface FoodPolicy {
  mealRate: string;
  snackRate: string;
  workStart: string;
  workEnd: string;
  overtimeStart: string;
  overtimeEnd: string;
  testingMinMinutes: number;
}

export interface ScheduleViolation {
  field: 'startTime' | 'endTime' | 'eventDate';
  message: string;
}

export interface ScheduleInput {
  category: FoodCategory;
  eventDate: string;
  startTime: string;
  endTime: string;
}

const toMinutes = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

// Hari dihitung dari string tanggal secara UTC agar tidak bergantung zona waktu perangkat.
function isWeekday(eventDate: string) {
  const [year = 0, month = 1, day = 1] = eventDate.split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return weekday >= 1 && weekday <= 5;
}

export function validateSchedule(
  input: ScheduleInput,
  policy: FoodPolicy,
): ScheduleViolation | null {
  const start = toMinutes(input.startTime);
  const end = toMinutes(input.endTime);
  if (end <= start) {
    return { field: 'endTime', message: 'Waktu selesai harus setelah waktu mulai.' };
  }
  if (input.category === 'other') return null;

  const weekday = isWeekday(input.eventDate);
  if (input.category === 'overtime') {
    if (!weekday) return null;
    if (start < toMinutes(policy.overtimeStart)) {
      return {
        field: 'startTime',
        message: `Lembur di hari kerja dimulai pukul ${policy.overtimeStart} atau lebih.`,
      };
    }
    if (end > toMinutes(policy.overtimeEnd)) {
      return {
        field: 'endTime',
        message: `Lembur di hari kerja selesai paling lambat pukul ${policy.overtimeEnd}.`,
      };
    }
    return null;
  }

  if (!weekday) {
    return {
      field: 'eventDate',
      message: 'Rapat dan pengujian dilaksanakan Senin–Jumat. Pilih Lembur untuk akhir pekan.',
    };
  }
  if (start < toMinutes(policy.workStart)) {
    return {
      field: 'startTime',
      message: `Jam kerja dimulai pukul ${policy.workStart}.`,
    };
  }
  if (end > toMinutes(policy.workEnd)) {
    return { field: 'endTime', message: `Jam kerja berakhir pukul ${policy.workEnd}.` };
  }
  if (input.category === 'testing_reporting' && end - start < policy.testingMinMinutes) {
    return {
      field: 'endTime',
      message: `Pengujian minimal ${policy.testingMinMinutes / 60} jam kegiatan.`,
    };
  }
  return null;
}

export function computeTotals(
  input: { mealCount: number; snackCount: number },
  policy: FoodPolicy,
): { mealTotal: string; snackTotal: string; grandTotal: string } {
  const meal = new Decimal(policy.mealRate).times(input.mealCount);
  const snack = new Decimal(policy.snackRate).times(input.snackCount);
  return {
    mealTotal: meal.toFixed(2),
    snackTotal: snack.toFixed(2),
    grandTotal: meal.plus(snack).toFixed(2),
  };
}

// Mengembalikan bentuk `62…` atau null bila bukan nomor Indonesia yang masuk akal (9–15 digit).
export function normalizePhone(value: string): string | null {
  const digits = value.replace(/[\s\-().+]/g, '');
  if (!/^\d+$/.test(digits)) return null;
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  if (!normalized.startsWith('62')) return null;
  return normalized.length >= 9 && normalized.length <= 15 ? normalized : null;
}

export function maskAccountNumber(value: string): string {
  return `****${value.slice(-4)}`;
}
