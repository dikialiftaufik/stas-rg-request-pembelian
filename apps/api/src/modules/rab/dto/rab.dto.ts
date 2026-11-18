import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { positiveAllocatedSchema } from '../../research-types/dto/research-type.dto';

export const rabItemSchema = z.strictObject({
  name: z.string().trim().min(1).max(250),
  quantity: z.number().int().positive().max(1_000_000),
  unit: z.string().trim().min(1).max(60),
  unitPrice: positiveAllocatedSchema,
  notes: z.string().trim().max(4000).default(''),
  legacyItemId: z.string().min(1).max(200).optional(),
});
const itemsSchema = z
  .array(rabItemSchema)
  .min(1)
  .max(1000)
  .refine(
    (items) => items.every((item) => new Prisma.Decimal(item.unitPrice).gt(0)),
    'Harga harus lebih dari nol.',
  );
export const rabCreateSchema = z.strictObject({
  researchId: z.string().min(1),
  name: z.string().trim().min(1).max(250),
  items: itemsSchema,
});
export const rabMigrationSchema = rabCreateSchema
  .extend({
    legacyDocumentId: z.string().min(1).max(200),
    legacyVersion: z.number().int().positive(),
    active: z.boolean(),
  })
  .refine(
    (value) =>
      value.items.every((item) => !!item.legacyItemId) &&
      new Set(value.items.map((item) => item.legacyItemId)).size === value.items.length,
    'Setiap baris migrasi harus memiliki ID sumber yang unik.',
  );
export type RabCreateDto = z.infer<typeof rabCreateSchema>;
export type RabMigrationDto = z.infer<typeof rabMigrationSchema>;
