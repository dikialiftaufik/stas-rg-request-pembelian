import type { Prisma } from '@prisma/client';

export const rabInclude = {
  items: {
    orderBy: { id: 'asc' as const },
    include: {
      requests: {
        where: {
          deleted: false,
          status: { notIn: ['rejected', 'cancelled'] },
        },
        select: { quantity: true },
      },
    },
  },
  source: {
    select: { id: true, name: true, mime: true, size: true, uploadedAt: true, uploadedById: true },
  },
} satisfies Prisma.RabDocumentInclude;
export type RabRecord = Prisma.RabDocumentGetPayload<{ include: typeof rabInclude }>;
export function toRabItem(record: RabRecord) {
  return {
    id: record.id,
    researchId: record.researchId,
    name: record.name,
    version: record.version,
    active: record.active,
    server: true,
    sourceKind: 'upload' as const,
    legacyDocumentId: record.legacyDocumentId,
    sourceAvailability: record.source ? 'available' : 'missing',
    createdAt: record.createdAt.toISOString(),
    createdBy: record.createdById,
    source: record.source
      ? {
          id: record.source.id,
          sessionId: 'server',
          name: record.source.name,
          mime: record.source.mime,
          size: record.source.size,
          uploadedAt: record.source.uploadedAt.toISOString(),
          uploadedBy: record.source.uploadedById,
        }
      : null,
    items: record.items.map((item) => {
      const usedQuantity = (item.requests ?? []).reduce((sum, req) => sum + req.quantity, 0);
      const remainingQuantity = Math.max(0, item.quantity - usedQuantity);
      return {
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        usedQuantity,
        remainingQuantity,
        unit: item.unit,
        unitPrice: item.unitPrice.toFixed(2),
        notes: item.notes,
      };
    }),
  };
}
