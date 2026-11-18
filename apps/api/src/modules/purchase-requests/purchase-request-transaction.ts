import { ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { PrismaService } from '../../prisma/prisma.service';

export async function serializable<T>(
  prisma: PrismaService,
  action: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(action, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2034')
        throw error;
      if (attempt === 2)
        throw new ConflictException('Data berubah bersamaan. Muat ulang lalu coba kembali.');
    }
  }
  throw new ConflictException('Transaksi tidak dapat diselesaikan.');
}

export async function claimRequest(
  tx: Prisma.TransactionClient,
  request: { id: string; revision: number; status: Prisma.PurchaseRequestWhereInput['status'] },
) {
  // A conditional SQL UPDATE locks the row, even when incrementing by zero.
  // The caller writes the actual change and increments the revision once in this transaction.
  const result = await tx.purchaseRequest.updateMany({
    where: { id: request.id, revision: request.revision, status: request.status, deleted: false },
    data: { revision: { increment: 0 } },
  });
  if (result.count !== 1)
    throw new ConflictException('Data sudah berubah. Muat ulang sebelum melanjutkan.');
}
