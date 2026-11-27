import 'reflect-metadata';
import crypto from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import type { App } from 'supertest/types';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { configureApp } from '../../bootstrap';
import { validateEnv } from '../../config/env.schema';
import { PrismaModule } from '../../prisma/prisma.module';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { RabModule } from '../rab/rab.module';
import { RabService } from '../rab/rab.service';
import { PurchaseRequestsModule } from './purchase-requests.module';
import { PurchaseRequestsService } from './purchase-requests.service';
import { PurchaseAnalyticsService } from './purchase-analytics.service';
import type { CreatePurchaseRequestDto } from './dto/purchase-request.dto';

describe('purchase revision with isolated PostgreSQL', () => {
  let app: INestApplication<App>,
    db: PrismaService,
    service: PurchaseRequestsService,
    rabs: RabService,
    analytics: PurchaseAnalyticsService;
  const prefix = 'purchase-revision-' + crypto.randomUUID();
  let ordinal = 0;
  let admin: AuthenticatedUser,
    owner: AuthenticatedUser,
    other: AuthenticatedUser,
    researchId: string,
    passwordHash: string;
  const actor = (user: {
    id: string;
    name: string;
    identifier: string;
    email: string;
    role: 'admin' | 'pengaju';
    createdAt: Date;
  }): AuthenticatedUser => ({ ...user, createdAt: user.createdAt.toISOString() });
  const input = (): CreatePurchaseRequestDto => ({
    sourceMode: 'manual',
    item: 'Sensor',
    unit: 'unit',
    quantity: 1,
    unitPrice: '60',
    researchId,
    requiredDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    url: 'https://example.test/original',
    notes: '',
    rabDocumentId: null,
    rabItemId: null,
  });
  const csv = {
    originalname: 'rab.csv',
    mimetype: 'text/csv',
    buffer: Buffer.from('Barang,Jumlah,Harga\nSensor,1,100'),
    size: 30,
  };
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, validate: validateEnv }),
        PrismaModule,
        PurchaseRequestsModule,
        RabModule,
      ],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    db = app.get(PrismaService);
    service = app.get(PurchaseRequestsService);
    rabs = app.get(RabService);
    analytics = app.get(PurchaseAnalyticsService);
    passwordHash = await bcrypt.hash('purchase-test-password', 4);
    csv.size = csv.buffer.length;
  });
  beforeEach(async () => {
    const suffix = prefix + '-' + ++ordinal;
    researchId = (await db.researchType.create({ data: { name: suffix, allocated: '1000000' } }))
      .id;
    const users = await Promise.all(
      (['admin', 'owner', 'other'] as const).map((name) =>
        db.user.create({
          data: {
            name,
            identifier: suffix + '-' + name,
            email: suffix + '-' + name + '@example.test',
            role: name === 'admin' ? 'admin' : 'pengaju',
            passwordHash,
          },
        }),
      ),
    );
    admin = actor(users[0]!);
    owner = actor(users[1]!);
    other = actor(users[2]!);
    await db.userResearchAssignment.create({ data: { userId: owner.id, researchId } });
  });
  afterAll(async () => {
    if (db) {
      const projects = await db.researchType.findMany({
        where: { name: { startsWith: prefix } },
        select: { id: true },
      });
      const ids = projects.map((p) => p.id);
      await db.requestReplacementProposal.deleteMany({
        where: { request: { researchId: { in: ids } } },
      });
      await db.requestReplacementCase.deleteMany({
        where: { request: { researchId: { in: ids } } },
      });
      await db.purchaseRequest.deleteMany({ where: { researchId: { in: ids } } });
      await db.rabSourceFile.deleteMany({ where: { document: { researchId: { in: ids } } } });
      await db.rabItem.deleteMany({ where: { document: { researchId: { in: ids } } } });
      await db.rabDocument.deleteMany({ where: { researchId: { in: ids } } });
      await db.userResearchAssignment.deleteMany({ where: { researchId: { in: ids } } });
      await db.researchType.deleteMany({ where: { id: { in: ids } } });
      await db.user.deleteMany({ where: { identifier: { startsWith: prefix } } });
    }
    await app?.close();
  });
  async function login(user: AuthenticatedUser) {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: user.email, password: 'purchase-test-password' })
      .expect(200);
    const cookies = response.headers['set-cookie'] as unknown;
    return Array.isArray(cookies) ? cookies.join('; ') : String(cookies);
  }
  it('enforces role, owner, source and required revision through HTTP', async () => {
    const ownCookie = await login(owner),
      adminCookie = await login(admin),
      otherCookie = await login(other);
    const created = await service.create(input(), owner);
    await request(app.getHttpServer())
      .post('/api/v1/requests/' + created.id + '/cancel')
      .set('Cookie', ownCookie)
      .send({})
      .expect(400);
    await request(app.getHttpServer())
      .get('/api/v1/requests/' + created.id)
      .set('Cookie', otherCookie)
      .expect(404);
    await request(app.getHttpServer())
      .post('/api/v1/requests/' + created.id + '/replacements')
      .set('Cookie', adminCookie)
      .send({
        caseId: 'fake',
        url: 'https://example.test/new',
        unitPrice: '70',
        reason: 'new',
        expectedRevision: 0,
      })
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/v1/requests/' + created.id + '/replacement-cases')
      .set('Cookie', ownCookie)
      .send({ reason: 'gone', expectedRevision: 0 })
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/v1/requests')
      .set('Cookie', ownCookie)
      .send({ ...input(), sourceMode: 'rab', rabDocumentId: 'fake', rabItemId: 'fake' })
      .expect(400);
    await request(app.getHttpServer())
      .patch('/api/v1/requests/' + created.id + '/submission-status')
      .set('Cookie', ownCookie)
      .send({ expectedStatus: 'not_submitted', nextStatus: 'submitted', expectedRevision: 0 })
      .expect(403);
  });
  it('cancels without deletion and records exactly one history after an approval race', async () => {
    const created = await service.create(input(), owner);
    const results = await Promise.allSettled([
      service.cancelByPengaju(created.id, 0, owner),
      service.changeStatusByAdmin(
        created.id,
        {
          expectedStatus: 'pending_review',
          nextStatus: 'approved',
          expectedRevision: 0,
          reason: '',
        },
        admin,
      ),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    const row = await db.purchaseRequest.findUniqueOrThrow({
      where: { id: created.id },
      include: { statusHistory: true },
    });
    expect(row.deleted).toBe(false);
    expect(row.revision).toBe(1);
    expect(row.statusHistory).toHaveLength(1);
    expect(['cancelled', 'approved']).toContain(row.status);
  });
  it('does not overcommit a budget when different requests are approved concurrently', async () => {
    await db.researchType.update({ where: { id: researchId }, data: { allocated: '100' } });
    const a = await service.create(input(), owner),
      b = await service.create(input(), owner);
    const results = await Promise.allSettled(
      [a, b].map((row) =>
        service.changeStatusByAdmin(
          row.id,
          {
            expectedStatus: 'pending_review',
            nextStatus: 'approved',
            expectedRevision: 0,
            reason: '',
          },
          admin,
        ),
      ),
    );
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(await db.purchaseRequest.count({ where: { researchId, status: 'approved' } })).toBe(1);
  });
  it('handles requester alternatives, rejection, resubmission and concurrent Admin review atomically', async () => {
    const row = await service.create(input(), owner);
    const approved = await service.changeStatusByAdmin(
      row.id,
      { expectedStatus: 'pending_review', nextStatus: 'approved', expectedRevision: 0, reason: '' },
      admin,
    );
    const opened = await service.requestReplacementByAdmin(
      row.id,
      {
        reason: 'Stock unavailable',
        expectedRevision: approved.revision,
        confirmOriginalOrderUnavailable: false,
      },
      admin,
    );
    const caseId = opened.replacementCases![0]!.id;
    let pending = await service.proposeReplacementByPengaju(
      row.id,
      {
        caseId,
        url: 'https://example.test/new',
        unitPrice: '70',
        reason: 'Alternative',
        expectedRevision: opened.revision,
      },
      owner,
    );
    expect(pending.url).toBe(row.url);
    await expect(
      service.changeStatusByAdmin(
        row.id,
        {
          expectedStatus: 'approved',
          nextStatus: 'ordered',
          expectedRevision: pending.revision,
          reason: '',
        },
        admin,
      ),
    ).rejects.toHaveProperty('status', 409);
    const rejected = await service.reviewReplacementByAdmin(
      row.id,
      pending.replacements.at(-1)!.id,
      { decision: 'rejected', response: 'Need warranty', expectedRevision: pending.revision },
      admin,
    );
    expect(rejected.replacementCases![0]!.status).toBe('awaiting_link');
    expect(rejected.unitPrice).toBe('60');
    pending = await service.proposeReplacementByPengaju(
      row.id,
      {
        caseId,
        url: 'https://example.test/warranty',
        unitPrice: '65',
        reason: 'Warranty included',
        expectedRevision: rejected.revision,
      },
      owner,
    );
    const proposalId = pending.replacements.at(-1)!.id;
    await expect(
      service.reviewReplacementByAdmin(
        row.id,
        proposalId,
        { decision: 'accepted', response: '', expectedRevision: pending.revision },
        owner,
      ),
    ).rejects.toHaveProperty('status', 403);
    const reviews = await Promise.allSettled(
      [1, 2].map(() =>
        service.reviewReplacementByAdmin(
          row.id,
          proposalId,
          { decision: 'accepted', response: '', expectedRevision: pending.revision },
          admin,
        ),
      ),
    );
    expect(reviews.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    const accepted = await service.findOneForActor(row.id, owner);
    expect(accepted.unitPrice).toBe('65');
    expect(accepted.url).toBe('https://example.test/warranty');
    expect(accepted.purchaseKind).toBe('non_rab');
    expect(accepted.replacementCases![0]!.status).toBe('resolved');
    expect(accepted.replacements).toHaveLength(2);
    expect(
      await db.userNotification.count({
        where: { recipientId: owner.id, proposalId, kind: 'replacement' },
      }),
    ).toBe(1);
  });
  it('keeps an over-budget alternative pending and requires original-order confirmation', async () => {
    let row = await service.create(input(), owner);
    row = await service.changeStatusByAdmin(
      row.id,
      {
        expectedStatus: 'pending_review',
        nextStatus: 'approved',
        expectedRevision: row.revision,
        reason: '',
      },
      admin,
    );
    row = await service.changeStatusByAdmin(
      row.id,
      {
        expectedStatus: 'approved',
        nextStatus: 'ordered',
        expectedRevision: row.revision,
        reason: '',
      },
      admin,
    );
    await expect(
      service.requestReplacementByAdmin(
        row.id,
        { reason: 'gone', expectedRevision: row.revision, confirmOriginalOrderUnavailable: false },
        admin,
      ),
    ).rejects.toHaveProperty('status', 400);
    row = await service.requestReplacementByAdmin(
      row.id,
      { reason: 'gone', expectedRevision: row.revision, confirmOriginalOrderUnavailable: true },
      admin,
    );
    row = await service.proposeReplacementByPengaju(
      row.id,
      {
        caseId: row.replacementCases![0]!.id,
        url: 'https://example.test/expensive',
        unitPrice: '2000000',
        reason: 'expensive',
        expectedRevision: row.revision,
      },
      owner,
    );
    await expect(
      service.reviewReplacementByAdmin(
        row.id,
        row.replacements.at(-1)!.id,
        { decision: 'accepted', response: '', expectedRevision: row.revision },
        admin,
      ),
    ).rejects.toHaveProperty('status', 400);
    const unchanged = await service.findOneForActor(row.id, owner);
    expect(unchanged.unitPrice).toBe('60');
    expect(unchanged.revision).toBe(row.revision);
    expect(unchanged.replacements.at(-1)!.status).toBe('pending');
  });
  it('persists RAB versions, validates sources and protects file access across sessions', async () => {
    const metadata = {
      researchId,
      name: 'RAB',
      items: [{ name: 'Sensor', quantity: 2, unit: 'unit', unitPrice: '500000', notes: '' }],
    };
    const first = (await rabs.createVersion(metadata, csv, admin)).data;
    expect(
      (await db.researchType.findUniqueOrThrow({ where: { id: researchId } })).allocated.toFixed(0),
    ).toBe('2000000');
    const own = await login(owner),
      foreign = await login(other);
    await request(app.getHttpServer())
      .get('/api/v1/rabs/' + first.id + '/file')
      .set('Cookie', own)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/rabs/' + first.id + '/file')
      .set('Cookie', foreign)
      .expect(404);
    const row = await service.create(
      { ...input(), sourceMode: 'rab', rabDocumentId: first.id, rabItemId: first.items[0]!.id },
      owner,
    );
    expect(row.purchaseKind).toBe('rab');
    expect(row.rabSourceItemId).toBe(first.items[0]!.id);
    await rabs.createVersion({ ...metadata, name: 'New RAB' }, csv, admin);
    expect((await rabs.find(first.id, owner)).active).toBe(false);
    await expect(
      service.create(
        { ...input(), sourceMode: 'rab', rabDocumentId: first.id, rabItemId: first.items[0]!.id },
        owner,
      ),
    ).rejects.toHaveProperty('status', 400);
    const refetched = await service.findOneForActor(row.id, owner);
    expect(refetched.rabDocumentId).toBe(first.id);
  });
  it('migrates local provenance idempotently, rejects changed payloads and restores missing sources', async () => {
    const row = await service.create(input(), owner);
    await db.purchaseRequest.update({
      where: { id: row.id },
      data: { rabDocumentId: 'legacy-doc', rabItemId: 'legacy-item', purchaseKind: 'rab' },
    });
    const metadata = {
      researchId,
      name: 'Local RAB',
      legacyDocumentId: 'legacy-doc',
      legacyVersion: 1,
      active: true,
      items: [
        {
          legacyItemId: 'legacy-item',
          name: 'Sensor',
          quantity: 1,
          unit: 'unit',
          unitPrice: '100',
          notes: '',
        },
      ],
    };
    const first = await rabs.migrateLocal(metadata, undefined, admin),
      again = await rabs.migrateLocal(metadata, undefined, admin);
    expect(first.matchedRequestCount).toBe(1);
    expect(again.data.id).toBe(first.data.id);
    expect(again.matchedRequestCount).toBe(0);
    expect(first.data.source).toBeNull();
    expect((await service.findOneForActor(row.id, owner)).rabSourceItemId).toBe(
      first.data.items[0]!.id,
    );
    await expect(
      rabs.migrateLocal({ ...metadata, name: 'Changed' }, undefined, admin),
    ).rejects.toHaveProperty('status', 409);
    await rabs.restoreFile(first.data.id, csv, admin);
    expect((await rabs.find(first.data.id, owner)).source).not.toBeNull();
  });
  it('reconciles summary with active RAB and scoped recorded invoices without estimates', async () => {
    await rabs.createVersion(
      {
        researchId,
        name: 'Old',
        items: [{ name: 'Old', quantity: 1, unit: 'unit', unitPrice: '500000', notes: '' }],
      },
      csv,
      admin,
    );
    await rabs.createVersion(
      {
        researchId,
        name: 'Active',
        items: [{ name: 'Plan', quantity: 2, unit: 'unit', unitPrice: '500000', notes: '' }],
      },
      csv,
      admin,
    );
    const values = [
      { kind: 'rab' as const, amount: '100000' },
      { kind: 'rab' as const, amount: '150000' },
      { kind: 'non_rab' as const, amount: '75000' },
      { kind: null, amount: '50' },
    ];
    for (const value of values) {
      const row = await service.create(input(), owner);
      await db.purchaseRequest.update({
        where: { id: row.id },
        data: { status: 'ordered', purchaseKind: value.kind, invoiceAmount: value.amount },
      });
    }
    const pending = await service.create(input(), owner);
    await db.purchaseRequest.update({
      where: { id: pending.id },
      data: { invoiceAmount: '999999' },
    });
    const missing = await service.create(input(), owner);
    await db.purchaseRequest.update({ where: { id: missing.id }, data: { status: 'ordered' } });
    const cancelled = await service.create(input(), owner);
    await service.cancelByPengaju(cancelled.id, cancelled.revision, owner);
    const { data } = await analytics.summaryForActor(owner);
    expect(data).toMatchObject({
      totalRab: '1000000.00',
      rabPurchases: '250000.00',
      nonRabPurchases: '75000.00',
      cancelledCount: 1,
      missingInvoiceCount: 1,
      unclassifiedCount: 1,
      unclassifiedAmount: '50.00',
    });
    expect((await analytics.summaryForActor(other)).data.cancelledCount).toBe(0);
  });
});
