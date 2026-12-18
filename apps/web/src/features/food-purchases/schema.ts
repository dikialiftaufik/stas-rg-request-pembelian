import { z } from 'zod';
import { moneySchema } from '../demo/model';
import { normalizePhone, validateSchedule } from './rules';
import type { FoodPolicy } from './rules';

export const foodCategorySchema = z.enum(['overtime', 'meeting', 'testing_reporting', 'other']);
export const foodStatusSchema = z.enum([
  'pending_review',
  'approved',
  'rejected',
  'cancelled',
  'completed',
]);
export const foodPaymentMethodSchema = z.enum(['reimburse', 'admin_purchase']);
export type FoodStatus = z.infer<typeof foodStatusSchema>;
export type FoodPaymentMethod = z.infer<typeof foodPaymentMethodSchema>;

export const MAX_PARTICIPANTS = 100;
export const MAX_PDF_BYTES = 10 * 1024 * 1024;
const timeSchema = z
  .string()
  .min(1, 'Jam wajib diisi.')
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Gunakan format jam HH:mm.');

// ---------- Respons server ----------

export const foodPolicySchema = z.object({
  mealRate: moneySchema,
  snackRate: moneySchema,
  workStart: z.string(),
  workEnd: z.string(),
  overtimeStart: z.string(),
  overtimeEnd: z.string(),
  testingMinMinutes: z.number().int().positive(),
});

const partySchema = z.object({ id: z.string(), name: z.string() });

export const foodPurchaseSummarySchema = z.object({
  id: z.string(),
  owner: partySchema,
  projects: z.array(partySchema),
  otherProjectName: z.string().nullable(),
  category: foodCategorySchema,
  categoryOther: z.string().nullable(),
  agenda: z.string(),
  eventDate: z.iso.date(),
  startTime: z.string(),
  endTime: z.string(),
  participantCount: z.number().int().nonnegative(),
  mealCount: z.number().int().nonnegative(),
  snackCount: z.number().int().nonnegative(),
  grandTotal: moneySchema,
  paymentMethod: foodPaymentMethodSchema,
  accountMasked: z.string().nullable(),
  status: foodStatusSchema,
  revision: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
});

export const foodPurchaseDetailSchema = foodPurchaseSummarySchema
  .omit({ participantCount: true, accountMasked: true })
  .extend({
    picName: z.string(),
    picPhone: z.string(),
    participants: z.array(z.string()),
    mealRate: moneySchema,
    snackRate: moneySchema,
    mealTotal: moneySchema,
    snackTotal: moneySchema,
    bankName: z.string().nullable(),
    accountNumber: z.string().nullable(),
    accountHolder: z.string().nullable(),
    menuDetail: z.string().nullable(),
    notes: z.string(),
    invoiceUrl: z.string(),
    documentation: z
      .object({
        fileName: z.string(),
        size: z.number().int().nonnegative(),
        uploadedAt: z.iso.datetime(),
      })
      .nullable(),
    rejectionReason: z.string().nullable(),
    history: z.array(
      z.object({
        status: foodStatusSchema,
        actorName: z.string(),
        at: z.iso.datetime(),
        reason: z.string().nullable(),
      }),
    ),
  });

export type FoodPurchaseSummary = z.infer<typeof foodPurchaseSummarySchema>;
export type FoodPurchaseDetail = z.infer<typeof foodPurchaseDetailSchema>;

export const foodListResponseSchema = z.object({
  data: z.array(foodPurchaseSummarySchema),
  meta: z.object({ total: z.number().int().nonnegative() }),
});
export const foodDetailResponseSchema = z.object({ data: foodPurchaseDetailSchema });
export const foodPolicyResponseSchema = z.object({ data: foodPolicySchema });

// ---------- Isian form ----------

// Link invoice dan dokumentasi dilampirkan saat pengajuan dibuat (bukan setelah disetujui).
export const invoiceUrlSchema = z
  .string()
  .trim()
  .min(1, 'Link invoice wajib diisi.')
  .refine((value) => {
    try {
      return new URL(value).protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Gunakan tautan HTTPS, misalnya link folder OneDrive.');

const foodFormShape = z.object({
  researchIds: z.array(z.string()).min(1, 'Pilih minimal satu project.'),
  otherProjectName: z.string().trim().max(100, 'Nama project lain maksimal 100 karakter.'),
  picName: z
    .string()
    .trim()
    .min(1, 'Nama pengaju wajib diisi.')
    .max(150, 'Nama pengaju maksimal 150 karakter.'),
  picPhone: z
    .string()
    .refine(
      (value) => normalizePhone(value) !== null,
      'Nomor WA tidak valid. Contoh: 081234567890.',
    ),
  category: foodCategorySchema,
  categoryOther: z.string().trim().max(100, 'Jenis pengajuan maksimal 100 karakter.'),
  agenda: z
    .string()
    .trim()
    .min(1, 'Nama atau agenda kegiatan wajib diisi.')
    .max(200, 'Agenda maksimal 200 karakter.'),
  eventDate: z
    .string()
    .min(1, 'Tanggal kegiatan wajib diisi.')
    .pipe(z.iso.date('Tanggal kegiatan tidak valid.')),
  startTime: timeSchema,
  endTime: timeSchema,
  participants: z
    .array(z.object({ name: z.string() }))
    .min(1, 'Tambahkan minimal satu peserta.')
    .max(MAX_PARTICIPANTS, `Maksimal ${String(MAX_PARTICIPANTS)} peserta.`),
  mealCount: z
    .number({ error: 'Jumlah wajib diisi.' })
    .int('Jumlah harus bilangan bulat.')
    .min(0, 'Jumlah tidak boleh negatif.'),
  snackCount: z
    .number({ error: 'Jumlah wajib diisi.' })
    .int('Jumlah harus bilangan bulat.')
    .min(0, 'Jumlah tidak boleh negatif.'),
  paymentMethod: foodPaymentMethodSchema,
  bankName: z.string().trim().max(100, 'Nama bank maksimal 100 karakter.'),
  accountNumber: z.string().trim(),
  accountHolder: z.string().trim().max(150, 'Nama pemilik maksimal 150 karakter.'),
  menuDetail: z.string().trim().max(1000, 'Pilihan menu maksimal 1.000 karakter.'),
  notes: z.string().trim().max(200, 'Catatan maksimal 200 karakter.'),
  invoiceUrl: invoiceUrlSchema,
  // Berkas PDF dokumentasi; diunggah setelah pengajuan tersimpan.
  documentation: z.custom<File | null>((value) => value === null || value instanceof File),
});

export type FoodFormValues = z.infer<typeof foodFormShape>;

export function createFoodFormSchema(
  policy: FoodPolicy,
  options: { hasDocumentation?: boolean } = {},
) {
  return foodFormShape.superRefine((values, context) => {
    if (values.documentation) {
      const problem = validatePdfFile(values.documentation);
      if (problem) context.addIssue({ code: 'custom', path: ['documentation'], message: problem });
    } else if (!options.hasDocumentation) {
      context.addIssue({
        code: 'custom',
        path: ['documentation'],
        message: 'Unggah dokumentasi dalam bentuk PDF.',
      });
    }

    const seen = new Set<string>();
    values.participants.forEach((participant, index) => {
      const key = participant.name.trim().toLowerCase();
      if (!key) {
        context.addIssue({
          code: 'custom',
          path: ['participants', index, 'name'],
          message: 'Nama peserta wajib diisi.',
        });
      } else if (seen.has(key)) {
        context.addIssue({
          code: 'custom',
          path: ['participants', index, 'name'],
          message: 'Nama peserta sudah ada di daftar.',
        });
      }
      seen.add(key);
    });

    const count = values.participants.length;
    if (values.mealCount > count) {
      context.addIssue({
        code: 'custom',
        path: ['mealCount'],
        message: 'Jumlah pagu makan tidak boleh melebihi jumlah peserta.',
      });
    } else if (values.snackCount > count) {
      context.addIssue({
        code: 'custom',
        path: ['snackCount'],
        message: 'Jumlah snack/minum tidak boleh melebihi jumlah peserta.',
      });
    } else if (values.mealCount === 0 && values.snackCount === 0) {
      context.addIssue({
        code: 'custom',
        path: ['mealCount'],
        message: 'Isi minimal salah satu: pagu makan atau snack/minum.',
      });
    }

    if (values.category === 'other' && !values.categoryOther) {
      context.addIssue({
        code: 'custom',
        path: ['categoryOther'],
        message: 'Tuliskan jenis pengajuan lainnya.',
      });
    }

    const violation = validateSchedule(values, policy);
    if (violation) {
      context.addIssue({ code: 'custom', path: [violation.field], message: violation.message });
    }

    if (values.paymentMethod === 'reimburse') {
      if (!values.bankName) {
        context.addIssue({
          code: 'custom',
          path: ['bankName'],
          message: 'Nama bank atau e-wallet wajib diisi.',
        });
      }
      if (!/^\d{5,30}$/.test(values.accountNumber)) {
        context.addIssue({
          code: 'custom',
          path: ['accountNumber'],
          message: 'Nomor rekening harus berupa 5–30 digit angka.',
        });
      }
      if (!values.accountHolder) {
        context.addIssue({
          code: 'custom',
          path: ['accountHolder'],
          message: 'Nama pemilik rekening wajib diisi.',
        });
      }
    } else if (!values.menuDetail) {
      context.addIssue({
        code: 'custom',
        path: ['menuDetail'],
        message: 'Tuliskan tempat dan pilihan menu yang diminta.',
      });
    }
  });
}

// ---------- Payload ke server ----------

const payloadBase = {
  researchIds: z.array(z.string()).min(1),
  otherProjectName: z.string(),
  picName: z.string().min(1),
  picPhone: z.string(),
  category: foodCategorySchema,
  categoryOther: z.string(),
  agenda: z.string().min(1),
  eventDate: z.iso.date(),
  startTime: z.string(),
  endTime: z.string(),
  participants: z.array(z.string().min(1)).min(1).max(MAX_PARTICIPANTS),
  mealCount: z.number().int().nonnegative(),
  snackCount: z.number().int().nonnegative(),
  notes: z.string(),
  invoiceUrl: z.string().min(1),
};

export const foodPurchasePayloadSchema = z.discriminatedUnion('paymentMethod', [
  z.strictObject({
    ...payloadBase,
    paymentMethod: z.literal('reimburse'),
    bankName: z.string().min(1),
    accountNumber: z.string().min(1),
    accountHolder: z.string().min(1),
  }),
  z.strictObject({
    ...payloadBase,
    paymentMethod: z.literal('admin_purchase'),
    menuDetail: z.string().min(1),
  }),
]);
export type FoodPurchasePayload = z.infer<typeof foodPurchasePayloadSchema>;

// Mengubah isian form menjadi payload: hanya bagian pembayaran yang dipilih yang ikut terkirim.
export function toFoodPurchasePayload(values: FoodFormValues): FoodPurchasePayload {
  const base = {
    researchIds: values.researchIds,
    otherProjectName: values.otherProjectName.trim(),
    picName: values.picName.trim(),
    picPhone: normalizePhone(values.picPhone) ?? values.picPhone,
    category: values.category,
    categoryOther: values.category === 'other' ? values.categoryOther.trim() : '',
    agenda: values.agenda.trim(),
    eventDate: values.eventDate,
    startTime: values.startTime,
    endTime: values.endTime,
    participants: values.participants.map((participant) => participant.name.trim()),
    mealCount: values.mealCount,
    snackCount: values.snackCount,
    notes: values.notes.trim(),
    invoiceUrl: values.invoiceUrl.trim(),
  };
  return values.paymentMethod === 'reimburse'
    ? {
        ...base,
        paymentMethod: 'reimburse',
        bankName: values.bankName.trim(),
        accountNumber: values.accountNumber.trim(),
        accountHolder: values.accountHolder.trim(),
      }
    : { ...base, paymentMethod: 'admin_purchase', menuDetail: values.menuDetail.trim() };
}

// ---------- Penutupan ----------

export const foodClosingSchema = z.object({ invoiceUrl: invoiceUrlSchema });

export function validatePdfFile(file: File): string | null {
  if (file.type !== 'application/pdf') return 'Dokumentasi harus berupa file PDF.';
  if (file.size > MAX_PDF_BYTES) return 'Ukuran PDF maksimal 10 MB.';
  return null;
}

export const foodStatusInputSchema = z
  .object({
    status: z.enum(['approved', 'rejected', 'completed']),
    reason: z.string().trim().max(500, 'Alasan maksimal 500 karakter.'),
    revision: z.number().int().nonnegative(),
  })
  .refine((value) => value.status !== 'rejected' || value.reason.length > 0, {
    path: ['reason'],
    message: 'Alasan penolakan wajib diisi.',
  });
export type FoodStatusInput = z.infer<typeof foodStatusInputSchema>;
