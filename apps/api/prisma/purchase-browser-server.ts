import 'reflect-metadata';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { NestFactory } from '@nestjs/core';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/bootstrap';

// This server can only seed an explicitly selected disposable test database.
async function main() {
  const databaseUrl = process.env.TEST_DATABASE_URL;
  if (!databaseUrl) throw new Error('TEST_DATABASE_URL must select a dedicated _test database.');
  const target = new URL(databaseUrl);
  if (!['postgres:', 'postgresql:'].includes(target.protocol) || !target.pathname.endsWith('_test'))
    throw new Error('TEST_DATABASE_URL must select a dedicated PostgreSQL _test database.');
  const envPath = path.resolve(__dirname, '..', '.env');
  const workingUrl = existsSync(envPath)
    ? readFileSync(envPath, 'utf8').match(/^DATABASE_URL\s*=\s*["']?([^\r\n"']+)/m)?.[1]
    : undefined;
  for (const candidate of [process.env.DATABASE_URL, workingUrl]) {
    if (!candidate) continue;
    const working = new URL(candidate);
    if (
      working.hostname === target.hostname &&
      (working.port || '5432') === (target.port || '5432') &&
      working.pathname === target.pathname
    )
      throw new Error('Refusing browser fixtures on the working database.');
  }
  process.env.DATABASE_URL = databaseUrl;
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'purchase-browser-tests-only-secret-2026';
  process.env.COOKIE_SECURE = 'false';
  process.env.CORS_ORIGINS = 'http://127.0.0.1:4173';
  const db = new PrismaClient();
  const passwordHash = await bcrypt.hash('browser-test-password', 4);
  const research = await db.researchType.upsert({
    where: { id: 'browser-revision-research' },
    create: {
      id: 'browser-revision-research',
      name: 'Browser revision research',
      allocated: '10000000',
    },
    update: {},
  });
  const users = await Promise.all(
    (['admin', 'owner'] as const).map((name) =>
      db.user.upsert({
        where: { id: 'browser-revision-' + name },
        create: {
          id: 'browser-revision-' + name,
          name,
          identifier: 'browser-revision-' + name,
          email: name + '@browser-revision.test',
          role: name === 'admin' ? 'admin' : 'pengaju',
          passwordHash,
        },
        update: { passwordHash },
      }),
    ),
  );
  await db.userResearchAssignment.upsert({
    where: { userId_researchId: { userId: users[1]!.id, researchId: research.id } },
    create: { userId: users[1]!.id, researchId: research.id },
    update: {},
  });
  const ids = ['pending', 'replacement', 'invoice'].map((id) => 'browser-revision-' + id);
  await db.requestReplacementProposal.deleteMany({ where: { requestId: { in: ids } } });
  await db.requestReplacementCase.deleteMany({ where: { requestId: { in: ids } } });
  await db.purchaseRequest.deleteMany({ where: { id: { in: ids } } });
  await db.rabDocument.upsert({
    where: { id: 'browser-revision-rab' },
    create: {
      id: 'browser-revision-rab',
      researchId: research.id,
      name: 'RAB Browser',
      version: 1,
      createdById: users[0]!.id,
      items: { create: { name: 'Sensor', quantity: 2, unit: 'unit', unitPrice: '500000' } },
    },
    update: {},
  });
  for (const [index, id] of ids.entries())
    await db.purchaseRequest.create({
      data: {
        id,
        ownerId: users[1]!.id,
        researchId: research.id,
        item: ['Sensor pembatalan', 'Sensor pengganti', 'Sensor invoice'][index]!,
        unit: 'unit',
        quantity: 1,
        unitPrice: '100000',
        requiredDate: '2026-12-15',
        url: 'https://example.test/original',
        purchaseKind: index === 2 ? 'rab' : 'non_rab',
        status: index === 0 ? 'pending_review' : index === 1 ? 'approved' : 'ordered',
        ...(index === 2
          ? {
              invoiceAmount: '75000',
              invoiceDate: '2026-11-18',
              invoiceNumber: 'INV-BROWSER',
              invoiceUrl: 'https://example.test/invoice',
              invoiceUpdatedAt: new Date(),
              invoiceUpdatedById: users[0]!.id,
            }
          : {}),
      },
    });
  await db.$disconnect();
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  app.enableShutdownHooks();
  await app.listen(3081, '127.0.0.1');
}
void main();
