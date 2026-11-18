import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { handlers } from '../mocks/handlers';
import { createDemoFixture } from './demo-fixture';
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
