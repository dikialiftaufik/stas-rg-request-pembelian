import Decimal from 'decimal.js';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { handlers } from '../mocks/handlers';
import { createDemoFixture } from './demo-fixture';
import { rabItemInputSchema } from '../features/demo/model';
import { z } from 'zod';
import type { DemoSnapshot } from '../features/demo/model';

let snapshot = createDemoFixture();
let accountId: string | null = null;
const sessionUser = () => snapshot.users.find((user) => user.id === accountId);
const unauthorized = () => HttpResponse.json({ message: 'Sesi tidak ditemukan.' }, { status: 401 });

export const testApi = {
  reset() {
    snapshot = createDemoFixture();
    accountId = null;
  },
  authenticate(role: 'admin' | 'pengaju') {
    accountId = `demo-${role}`;
  },
  replaceSnapshot(value: DemoSnapshot) {
    snapshot = structuredClone(value);
  },
};

export const apiServer = setupServer(
  ...handlers,
  http.post('*/api/v1/auth/login', async ({ request }) => {
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object' || !('identifier' in body) || !('password' in body)) {
      return HttpResponse.json({ message: 'Input login tidak valid.' }, { status: 400 });
    }
    const user = snapshot.users.find(
      (entry) => entry.email === body.identifier || entry.identifier === body.identifier,
    );
    if (!user || body.password !== `${user.role}123`) {
      return HttpResponse.json({ message: 'ID/email atau password salah.' }, { status: 401 });
    }
    accountId = user.id;
    return HttpResponse.json({ data: { user } });
  }),
  http.get('*/api/v1/auth/me', () => {
    const user = sessionUser();
    return user ? HttpResponse.json({ data: { user } }) : unauthorized();
  }),
  http.post('*/api/v1/auth/logout', () => {
    accountId = null;
    return HttpResponse.json({ data: { loggedOut: true } });
  }),
  http.get('*/api/v1/research-types', () => {
    if (!sessionUser()) return unauthorized();
    return HttpResponse.json({
      data: snapshot.research.map((research) => ({
        ...research,
        committed: '0',
        remaining: research.allocated,
        requestCount: 0,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      })),
      meta: {
        total: snapshot.research.length,
        summary: { totalAllocated: '0', totalCommitted: '0', totalRemaining: '0' },
      },
    });
  }),
  http.get('*/api/v1/users', () => {
    const user = sessionUser();
    if (!user) return unauthorized();
    if (user.role !== 'admin')
      return HttpResponse.json({ message: 'Akses ditolak.' }, { status: 403 });
    return HttpResponse.json({
      data: snapshot.users.map((entry) => ({
        ...entry,
        isActive: true,
        lastLoginAt: null,
        updatedAt: entry.createdAt,
      })),
      meta: {
        total: snapshot.users.length,
        summary: { totalAdmins: 1, totalPengaju: snapshot.users.length - 1, totalInactive: 0 },
      },
    });
  }),
  http.post('*/api/v1/rabs', async ({ request }) => {
    const user = sessionUser();
    if (!user) return unauthorized();
    if (user.role !== 'admin')
      return HttpResponse.json({ message: 'Akses ditolak.' }, { status: 403 });
    const form = await request.formData();
    const metadata = form.get('metadata');
    if (typeof metadata !== 'string')
      return HttpResponse.json({ message: 'Metadata diperlukan.' }, { status: 400 });
    const raw = JSON.parse(metadata) as unknown;
    const input = z
      .object({ researchId: z.string(), name: z.string(), items: z.array(rabItemInputSchema) })
      .parse(raw);
    const file = form.get('file');
    if (!file || typeof file === 'string')
      return HttpResponse.json({ message: 'File diperlukan.' }, { status: 400 });
    const at = new Date().toISOString();
    const id = crypto.randomUUID();
    const doc = {
      id,
      ...input,
      version:
        Math.max(
          0,
          ...snapshot.rabDocuments
            .filter((doc) => doc.researchId === input.researchId)
            .map((doc) => doc.version),
        ) + 1,
      active: true,
      server: true,
      sourceKind: 'upload' as const,
      createdAt: at,
      createdBy: user.id,
      source: {
        id: 'file-' + id,
        sessionId: 'server',
        name: file.name,
        mime: file.type || 'text/csv',
        size: file.size,
        uploadedAt: at,
        uploadedBy: user.id,
      },
      items: input.items.map((item) => ({ ...item, id: crypto.randomUUID() })),
    };
    const rabTotal = input.items.reduce(
      (sum, item) => sum.plus(new Decimal(item.unitPrice).times(item.quantity)),
      new Decimal(0),
    );
    snapshot = {
      ...snapshot,
      research: snapshot.research.map((item) =>
        item.id === input.researchId
          ? {
              ...item,
              allocated: new Decimal(item.allocated)
                .plus(rabTotal)
                .toDecimalPlaces(2)
                .toFixed(2)
                .replace(/\.00$/, '')
                .replace(/(\.\d)0$/, '$1'),
            }
          : item,
      ),
      rabDocuments: [
        ...snapshot.rabDocuments.map((doc) =>
          doc.researchId === input.researchId ? { ...doc, active: false } : doc,
        ),
        doc,
      ],
    };
    return HttpResponse.json({ data: doc }, { status: 201 });
  }),
  http.get('*/api/v1/rabs', () => {
    const user = sessionUser();
    if (!user) return unauthorized();
    return HttpResponse.json({
      data: snapshot.rabDocuments
        .filter((doc) => user.role === 'admin' || user.researchIds.includes(doc.researchId))
        .map((doc) => ({ ...doc, server: true })),
    });
  }),
  http.get('*/api/v1/requests/summary', () => {
    const user = sessionUser();
    if (!user) return unauthorized();
    const own = snapshot.requests.filter(
      (row) => !row.deleted && (user.role === 'admin' || row.ownerId === user.id),
    );
    const docs = snapshot.rabDocuments.filter(
      (doc) => doc.active && user.researchIds.includes(doc.researchId),
    );
    const totalRab = docs
      .flatMap((doc) => doc.items)
      .reduce(
        (sum, item) => sum.plus(new Decimal(item.unitPrice).times(item.quantity)),
        new Decimal(0),
      );
    const purchased = own.filter((row) =>
      ['ordered', 'in_transit', 'delivered', 'completed'].includes(row.status),
    );
    const sum = (kind: 'rab' | 'non_rab' | null) =>
      purchased
        .filter((row) => (row.purchaseKind ?? null) === kind)
        .reduce((sum, row) => sum.plus(row.invoice?.amount ?? 0), new Decimal(0))
        .toFixed(2);
    return HttpResponse.json({
      data: {
        cancelledCount: own.filter((row) => row.status === 'cancelled').length,
        totalRab: totalRab.toFixed(2),
        rabPurchases: sum('rab'),
        nonRabPurchases: sum('non_rab'),
        rabAvailable: docs.length > 0,
        missingInvoiceCount: purchased.filter((row) => !row.invoice?.amount).length,
        unclassifiedCount: purchased.filter((row) => !row.purchaseKind).length,
        unclassifiedAmount: sum(null),
        generatedAt: new Date().toISOString(),
      },
    });
  }),
  http.get('*/api/v1/requests', () => {
    const user = sessionUser();
    if (!user) return unauthorized();
    return HttpResponse.json({
      data: snapshot.requests.filter(
        (request) => user.role === 'admin' || request.ownerId === user.id,
      ),
      meta: {
        total: snapshot.requests.length,
        participants: snapshot.users,
        notifications: snapshot.notifications.filter((notice) => notice.recipientId === user.id),
      },
    });
  }),
);
