import { describe, expect, it } from 'vitest';
import { rabCreateSchema, rabMigrationSchema } from './dto/rab.dto';
import { validateRabSource } from './rab.service';

const item = { name: 'Sensor', quantity: 1, unit: 'unit', unitPrice: '100.01', notes: '' };
describe('RAB input validation', () => {
  it('rejects zero prices, invalid quantity, excessive items and duplicate legacy identifiers', () => {
    for (const change of [
      { unitPrice: '0' },
      { quantity: 0 },
      { quantity: 1.5 },
      { unitPrice: '1e10' },
    ])
      expect(
        rabCreateSchema.safeParse({
          researchId: 'r',
          name: 'Plan',
          items: [{ ...item, ...change }],
        }).success,
      ).toBe(false);
    expect(
      rabCreateSchema.safeParse({
        researchId: 'r',
        name: 'Plan',
        items: Array.from({ length: 1001 }, () => item),
      }).success,
    ).toBe(false);
    expect(
      rabMigrationSchema.safeParse({
        researchId: 'r',
        name: 'Plan',
        legacyDocumentId: 'd',
        legacyVersion: 1,
        active: true,
        items: [
          { ...item, legacyItemId: 'same' },
          { ...item, legacyItemId: 'same' },
        ],
      }).success,
    ).toBe(false);
  });
  it('validates source content independently of browser MIME', () => {
    const buffer = Buffer.from('Barang,Jumlah\nSensor,1');
    expect(
      validateRabSource({
        originalname: 'plan.csv',
        mimetype: 'anything',
        buffer,
        size: buffer.length,
      }),
    ).toBe('text/csv');
    expect(() =>
      validateRabSource({
        originalname: 'plan.xlsx',
        mimetype: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        buffer,
        size: buffer.length,
      }),
    ).toThrow();
    expect(() =>
      validateRabSource({
        originalname: 'plan.csv',
        mimetype: 'text/csv',
        buffer: Buffer.from([0, 1]),
        size: 2,
      }),
    ).toThrow();
  });
});
