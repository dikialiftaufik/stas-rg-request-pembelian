import { describe, expect, it } from 'vitest';
import { foodPolicy } from './fixtures';
import {
  createFoodFormSchema,
  foodClosingSchema,
  foodPurchasePayloadSchema,
  toFoodPurchasePayload,
  validatePdfFile,
  type FoodFormValues,
} from './schema';

const valid: FoodFormValues = {
  researchIds: ['research-1'],
  otherProjectName: '',
  picName: 'Pengaju Demo',
  picPhone: '081234567890',
  category: 'meeting',
  categoryOther: '',
  agenda: 'Rapat mingguan',
  eventDate: '2026-12-17',
  startTime: '09:00',
  endTime: '11:00',
  participants: [{ name: 'Ani' }, { name: 'Budi' }],
  mealCount: 2,
  snackCount: 2,
  paymentMethod: 'admin_purchase',
  bankName: '',
  accountNumber: '',
  accountHolder: '',
  menuDetail: '10x Nasi Box Ayam Bakar',
  notes: '',
  invoiceUrl: 'https://1drv.ms/f/contoh',
  documentation: new File(['%PDF-1.4'], 'dokumentasi.pdf', { type: 'application/pdf' }),
};

const schema = createFoodFormSchema(foodPolicy);
function firstIssue(values: FoodFormValues) {
  const result = schema.safeParse(values);
  return result.success ? null : result.error.issues[0];
}

describe('createFoodFormSchema', () => {
  it('menerima isian yang lengkap', () => {
    expect(schema.safeParse(valid).success).toBe(true);
  });

  it('menandai peserta duplikat pada baris kedua, abaikan huruf besar/kecil', () => {
    const issue = firstIssue({ ...valid, participants: [{ name: 'Ani' }, { name: 'ani' }] });
    expect(issue?.path).toEqual(['participants', 1, 'name']);
  });

  it('menandai nama peserta yang hanya spasi', () => {
    const issue = firstIssue({
      ...valid,
      participants: [{ name: '  ' }],
      mealCount: 1,
      snackCount: 1,
    });
    expect(issue?.path).toEqual(['participants', 0, 'name']);
    expect(issue?.message).toBe('Nama peserta wajib diisi.');
  });

  it('menolak lebih dari 100 peserta', () => {
    const participants = Array.from({ length: 101 }, (_, index) => ({ name: `Peserta ${index}` }));
    expect(firstIssue({ ...valid, participants, mealCount: 1, snackCount: 1 })?.path).toEqual([
      'participants',
    ]);
  });

  it('mewajibkan data rekening untuk reimburse', () => {
    expect(firstIssue({ ...valid, paymentMethod: 'reimburse', menuDetail: '' })?.path).toEqual([
      'bankName',
    ]);
    expect(
      schema.safeParse({
        ...valid,
        paymentMethod: 'reimburse',
        menuDetail: '',
        bankName: 'BCA',
        accountNumber: '0123456789',
        accountHolder: 'Pengaju Demo',
      }).success,
    ).toBe(true);
  });

  it('mewajibkan menu untuk pembelian lewat admin', () => {
    expect(firstIssue({ ...valid, menuDetail: '' })?.path).toEqual(['menuDetail']);
  });

  it('menolak jumlah makan melebihi jumlah peserta', () => {
    expect(firstIssue({ ...valid, mealCount: 3 })?.path).toEqual(['mealCount']);
  });

  it('menolak bila makan dan snack sama-sama 0', () => {
    expect(firstIssue({ ...valid, mealCount: 0, snackCount: 0 })?.path).toEqual(['mealCount']);
  });

  it('menandai pelanggaran jadwal pada kolom yang tepat', () => {
    expect(firstIssue({ ...valid, startTime: '07:00' })?.path).toEqual(['startTime']);
  });

  it('menolak nomor WA tidak valid', () => {
    expect(firstIssue({ ...valid, picPhone: '12345' })?.path).toEqual(['picPhone']);
  });

  it('mewajibkan teks jenis pengajuan bila memilih Lainnya', () => {
    expect(firstIssue({ ...valid, category: 'other', categoryOther: '' })?.path).toEqual([
      'categoryOther',
    ]);
  });

  it('menyertakan pesan Indonesia saat jumlah dikosongkan (NaN)', () => {
    expect(firstIssue({ ...valid, mealCount: Number.NaN })?.message).toBe('Jumlah wajib diisi.');
  });
});

describe('toFoodPurchasePayload', () => {
  it('reimburse: membawa rekening, membuang menu, dan menormalkan nomor WA', () => {
    const payload = toFoodPurchasePayload({
      ...valid,
      paymentMethod: 'reimburse',
      menuDetail: 'sisa teks',
      bankName: 'BCA',
      accountNumber: '0123456789',
      accountHolder: 'Pengaju Demo',
    });
    expect(payload.picPhone).toBe('6281234567890');
    expect(payload).toMatchObject({ paymentMethod: 'reimburse', accountNumber: '0123456789' });
    expect(payload).not.toHaveProperty('menuDetail');
    expect(foodPurchasePayloadSchema.safeParse(payload).success).toBe(true);
  });

  it('admin_purchase: membawa menu, membuang rekening, dan memangkas nama peserta', () => {
    const payload = toFoodPurchasePayload({
      ...valid,
      bankName: 'sisa',
      participants: [{ name: ' Ani ' }, { name: 'Budi' }],
    });
    expect(payload).toMatchObject({
      paymentMethod: 'admin_purchase',
      participants: ['Ani', 'Budi'],
    });
    expect(payload).not.toHaveProperty('bankName');
  });
});

describe('foodClosingSchema', () => {
  it.each(['http://x.id/a', 'javascript:alert(1)', 'bukan url'])('menolak %s', (invoiceUrl) => {
    expect(foodClosingSchema.safeParse({ invoiceUrl }).success).toBe(false);
  });

  it('menerima tautan https', () => {
    expect(foodClosingSchema.safeParse({ invoiceUrl: 'https://1drv.ms/f/abc' }).success).toBe(true);
  });
});

describe('validatePdfFile', () => {
  const file = (type: string, size: number, name = 'dokumentasi.pdf') =>
    new File([new Uint8Array(size)], name, { type });

  it('menerima PDF di bawah 10 MB', () => {
    expect(validatePdfFile(file('application/pdf', 1024))).toBeNull();
  });

  it('menolak file selain PDF', () => {
    expect(validatePdfFile(file('image/png', 1024, 'foto.png'))).toBe(
      'Dokumentasi harus berupa file PDF.',
    );
  });

  it('menolak PDF lebih dari 10 MB', () => {
    expect(validatePdfFile(file('application/pdf', 10 * 1024 * 1024 + 1))).toBe(
      'Ukuran PDF maksimal 10 MB.',
    );
  });
});
