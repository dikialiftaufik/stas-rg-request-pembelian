import { Inject, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../auth/auth.types';

const purchasedStatuses = ['ordered', 'in_transit', 'delivered', 'completed'] as const;
@Injectable()
export class PurchaseAnalyticsService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}
  summaryForActor(actor: AuthenticatedUser) {
    return this.prisma.$transaction(
      async (tx) => {
        const requests = await tx.purchaseRequest.findMany({
          where: { deleted: false, ...(actor.role === 'admin' ? {} : { ownerId: actor.id }) },
          select: { status: true, purchaseKind: true, invoiceAmount: true },
        });
        const assignments = await tx.userResearchAssignment.findMany({
          where: { userId: actor.id },
          select: { researchId: true },
        });
        const rabs =
          actor.role === 'pengaju'
            ? await tx.rabDocument.findMany({
                where: { active: true, researchId: { in: assignments.map((a) => a.researchId) } },
                include: { items: true },
              })
            : [];
        let totalRab = new Prisma.Decimal(0),
          rabPurchases = new Prisma.Decimal(0),
          nonRabPurchases = new Prisma.Decimal(0),
          unclassifiedAmount = new Prisma.Decimal(0);
        let missingInvoiceCount = 0,
          unclassifiedCount = 0;
        for (const doc of rabs)
          for (const item of doc.items)
            totalRab = totalRab.plus(item.unitPrice.times(item.quantity));
        for (const row of requests) {
          if (!purchasedStatuses.some((status) => status === row.status)) continue;
          if (row.purchaseKind === null) unclassifiedCount++;
          if (!row.invoiceAmount || row.invoiceAmount.lte(0)) {
            missingInvoiceCount++;
            continue;
          }
          if (row.purchaseKind === 'rab') rabPurchases = rabPurchases.plus(row.invoiceAmount);
          else if (row.purchaseKind === 'non_rab')
            nonRabPurchases = nonRabPurchases.plus(row.invoiceAmount);
          else unclassifiedAmount = unclassifiedAmount.plus(row.invoiceAmount);
        }
        return {
          data: {
            cancelledCount: requests.filter((row) => row.status === 'cancelled').length,
            totalRab: totalRab.toFixed(2),
            rabPurchases: rabPurchases.toFixed(2),
            nonRabPurchases: nonRabPurchases.toFixed(2),
            rabAvailable: rabs.length > 0,
            missingInvoiceCount,
            unclassifiedCount,
            unclassifiedAmount: unclassifiedAmount.toFixed(2),
            generatedAt: new Date().toISOString(),
          },
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
}
