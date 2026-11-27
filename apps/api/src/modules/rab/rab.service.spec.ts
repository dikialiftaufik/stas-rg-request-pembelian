import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service';
import { rabCreateSchema, rabMigrationSchema } from './dto/rab.dto';
import { RabService, validateRabSource } from './rab.service';

const item = { name: 'Sensor', quantity: 1, unit: 'unit', unitPrice: '100.01', notes: '' };
describe('RAB input validation', () => {
  it('adds imported RAB total to the target research allocation', async () => {
    let allocated = new Prisma.Decimal('1000000');
    const tx = {
      researchType: {
        findUnique: vi.fn(() =>
          Promise.resolve({
            id: 'r-1',
            name: 'Riset 1',
            description: '',
            allocated,
          }),
        ),
        update: vi.fn(({ data }: { data: { allocated: Prisma.Decimal } }) => {
          allocated = data.allocated;
          return Promise.resolve({ id: 'r-1', allocated });
        }),
      },
      rabDocument: {
        aggregate: vi.fn(() => Promise.resolve({ _max: { version: 1 } })),
        updateMany: vi.fn(() => Promise.resolve({ count: 1 })),
        create: vi.fn(() =>
          Promise.resolve({
            id: 'doc-2',
            researchId: 'r-1',
            name: 'RAB Baru',
            version: 2,
            active: true,
            legacyDocumentId: null,
            createdAt: new Date('2026-11-19T00:00:00.000Z'),
            createdById: 'admin-1',
            source: {
              id: 'src-2',
              name: 'plan.csv',
              mime: 'text/csv',
              size: 22,
              uploadedAt: new Date('2026-11-19T00:00:00.000Z'),
              uploadedById: 'admin-1',
            },
            items: [
              {
                id: 'item-1',
                name: 'Sensor A',
                quantity: 2,
                unit: 'unit',
                unitPrice: new Prisma.Decimal('250000'),
                notes: '',
              },
              {
                id: 'item-2',
                name: 'Sensor B',
                quantity: 3,
                unit: 'set',
                unitPrice: new Prisma.Decimal('100000'),
                notes: '',
              },
            ],
          }),
        ),
      },
    };
    const prisma = {
      $transaction: <T>(fn: (client: unknown) => Promise<T>) => fn(tx),
    } as unknown as PrismaService;
    const service = new RabService(prisma);
    const buffer = Buffer.from('Barang,Jumlah\nSensor,1');

    await service.createVersion(
      {
        researchId: 'r-1',
        name: 'RAB Baru',
        items: [
          { name: 'Sensor A', quantity: 2, unit: 'unit', unitPrice: '250000', notes: '' },
          { name: 'Sensor B', quantity: 3, unit: 'set', unitPrice: '100000', notes: '' },
        ],
      },
      {
        originalname: 'plan.csv',
        mimetype: 'text/csv',
        buffer,
        size: buffer.length,
      },
      {
        id: 'admin-1',
        name: 'Admin',
        identifier: 'ADM',
        email: 'admin@example.test',
        role: 'admin',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    );

    expect(tx.researchType.update).toHaveBeenCalledTimes(1);
    expect(allocated.toFixed(0)).toBe('1800000');
  });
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
