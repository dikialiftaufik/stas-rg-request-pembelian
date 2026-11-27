import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { serializable } from '../purchase-requests/purchase-request-transaction';
import type { UploadedInvoiceFileInput } from '../purchase-requests/purchase-requests.service';
import type { RabCreateDto, RabMigrationDto } from './dto/rab.dto';
import { rabInclude, toRabItem } from './rab.types';

export function validateRabSource(file: UploadedInvoiceFileInput) {
  if (file.size <= 0 || file.size > 10 * 1024 * 1024 || file.buffer.byteLength !== file.size)
    throw new BadRequestException('File RAB wajib berisi data, maksimal 10 MB.');
  const bytes = Buffer.from(file.buffer);
  const extension = file.originalname.toLowerCase().split('.').at(-1);
  if (extension === 'pdf' && bytes.subarray(0, 5).toString() === '%PDF-') return 'application/pdf';
  if (extension === 'csv' && !bytes.includes(0)) return 'text/csv';
  if (
    extension === 'xlsx' &&
    bytes[0] === 80 &&
    bytes[1] === 75 &&
    bytes.includes(Buffer.from('[Content_Types].xml')) &&
    bytes.includes(Buffer.from('xl/workbook.xml'))
  )
    return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  throw new BadRequestException('Gunakan sumber CSV, PDF, atau XLSX yang valid.');
}

@Injectable()
export class RabService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}
  private admin(actor: AuthenticatedUser) {
    if (actor.role !== 'admin') throw new ForbiddenException('Hanya Admin dapat mengelola RAB.');
  }
  private async scope(actor: AuthenticatedUser): Promise<Prisma.RabDocumentWhereInput> {
    if (actor.role === 'admin') return {};
    const assignments = await this.prisma.userResearchAssignment.findMany({
      where: { userId: actor.id },
    });
    return {
      OR: [
        { researchId: { in: assignments.map((a) => a.researchId) } },
        { items: { some: { requests: { some: { ownerId: actor.id, deleted: false } } } } },
      ],
    };
  }
  async list(actor: AuthenticatedUser) {
    return {
      data: (
        await this.prisma.rabDocument.findMany({
          where: await this.scope(actor),
          include: rabInclude,
          orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        })
      ).map(toRabItem),
    };
  }
  async find(id: string, actor: AuthenticatedUser) {
    const record = await this.prisma.rabDocument.findFirst({
      where: { AND: [{ id }, await this.scope(actor)] },
      include: rabInclude,
    });
    if (!record) throw new NotFoundException('RAB tidak ditemukan atau tidak dapat diakses.');
    return record;
  }
  async file(id: string, actor: AuthenticatedUser) {
    await this.find(id, actor);
    const file = await this.prisma.rabSourceFile.findUnique({ where: { documentId: id } });
    if (!file)
      throw new NotFoundException('File sumber RAB belum tersedia. Minta Admin mengunggah ulang.');
    return file;
  }
  private fileData(file: UploadedInvoiceFileInput, actor: AuthenticatedUser) {
    return {
      name: file.originalname.split(/[\\/]/).at(-1)!.slice(0, 250),
      mime: validateRabSource(file),
      size: file.size,
      content: new Uint8Array(file.buffer),
      uploadedById: actor.id,
    };
  }
  async createVersion(
    dto: RabCreateDto,
    file: UploadedInvoiceFileInput | undefined,
    actor: AuthenticatedUser,
  ) {
    this.admin(actor);
    if (!file) throw new BadRequestException('File sumber RAB wajib diunggah.');
    const source = this.fileData(file, actor);
    return serializable(this.prisma, async (tx) => {
      const research = await tx.researchType.findUnique({ where: { id: dto.researchId } });
      if (!research) throw new BadRequestException('Riset tidak ditemukan.');
      const rabTotal = dto.items.reduce(
        (sum, item) => sum.plus(new Prisma.Decimal(item.unitPrice).times(item.quantity)),
        new Prisma.Decimal(0),
      );
      const version = await tx.rabDocument.aggregate({
        where: { researchId: dto.researchId },
        _max: { version: true },
      });
      await tx.rabDocument.updateMany({
        where: { researchId: dto.researchId, active: true },
        data: { active: false },
      });
      await tx.researchType.update({
        where: { id: dto.researchId },
        data: { allocated: research.allocated.plus(rabTotal) },
      });
      const doc = await tx.rabDocument.create({
        data: {
          name: dto.name,
          researchId: dto.researchId,
          version: (version._max.version ?? 0) + 1,
          createdById: actor.id,
          source: { create: source },
          items: {
            create: dto.items.map((item) => ({
              name: item.name,
              quantity: item.quantity,
              unit: item.unit,
              unitPrice: item.unitPrice,
              notes: item.notes,
            })),
          },
        },
        include: rabInclude,
      });
      return { data: toRabItem(doc) };
    });
  }
  async migrateLocal(
    dto: RabMigrationDto,
    file: UploadedInvoiceFileInput | undefined,
    actor: AuthenticatedUser,
  ) {
    this.admin(actor);
    const source = file ? this.fileData(file, actor) : undefined;
    return serializable(this.prisma, async (tx) => {
      if (!(await tx.researchType.findUnique({ where: { id: dto.researchId } })))
        throw new BadRequestException('Riset tidak ditemukan.');
      const existing = await tx.rabDocument.findUnique({
        where: {
          researchId_legacyDocumentId: {
            researchId: dto.researchId,
            legacyDocumentId: dto.legacyDocumentId,
          },
        },
        include: rabInclude,
      });
      if (
        existing &&
        (existing.name !== dto.name ||
          existing.items.length !== dto.items.length ||
          existing.items.some(
            (item) =>
              !dto.items.some(
                (input) =>
                  input.legacyItemId === item.legacyItemId &&
                  input.name === item.name &&
                  input.unit === item.unit &&
                  input.quantity === item.quantity &&
                  input.notes === item.notes &&
                  item.unitPrice.eq(input.unitPrice),
              ),
          ))
      )
        throw new ConflictException('Sumber lokal ini sudah disinkron dengan isi berbeda.');
      const version = await tx.rabDocument.aggregate({
        where: { researchId: dto.researchId },
        _max: { version: true },
      });
      const doc =
        existing ??
        (await tx.rabDocument.create({
          data: {
            name: dto.name,
            researchId: dto.researchId,
            version: (version._max.version ?? 0) + 1,
            active: dto.active && version._max.version === null,
            createdById: actor.id,
            legacyDocumentId: dto.legacyDocumentId,
            legacyVersion: dto.legacyVersion,
            ...(source ? { source: { create: source } } : {}),
            items: { create: dto.items },
          },
          include: rabInclude,
        }));
      let matchedRequestCount = 0;
      for (const item of doc.items) {
        const result = await tx.purchaseRequest.updateMany({
          where: {
            researchId: dto.researchId,
            rabDocumentId: dto.legacyDocumentId,
            rabItemId: item.legacyItemId,
            rabSourceItemId: null,
          },
          data: { rabSourceItemId: item.id, purchaseKind: 'rab', revision: { increment: 1 } },
        });
        matchedRequestCount += result.count;
      }
      return {
        data: toRabItem(doc),
        mapping: {
          documentId: doc.id,
          items: doc.items.map((item) => ({ legacyItemId: item.legacyItemId, itemId: item.id })),
        },
        matchedRequestCount,
        warnings: doc.source
          ? []
          : ['File sumber belum tersedia. Unggah ulang untuk memulihkan pratinjau.'],
      };
    });
  }
  async activate(id: string, actor: AuthenticatedUser) {
    this.admin(actor);
    return serializable(this.prisma, async (tx) => {
      const doc = await tx.rabDocument.findUnique({ where: { id } });
      if (!doc) throw new NotFoundException('RAB tidak ditemukan.');
      await tx.rabDocument.updateMany({
        where: { researchId: doc.researchId, active: true },
        data: { active: false },
      });
      return {
        data: toRabItem(
          await tx.rabDocument.update({
            where: { id },
            data: { active: true },
            include: rabInclude,
          }),
        ),
      };
    });
  }
  async restoreFile(
    id: string,
    file: UploadedInvoiceFileInput | undefined,
    actor: AuthenticatedUser,
  ) {
    this.admin(actor);
    await this.find(id, actor);
    if (!file) throw new BadRequestException('Pilih file sumber RAB.');
    const data = this.fileData(file, actor);
    await this.prisma.rabSourceFile.upsert({
      where: { documentId: id },
      create: { documentId: id, ...data },
      update: { ...data, uploadedAt: new Date() },
    });
    return { data: toRabItem(await this.find(id, actor)) };
  }
}
