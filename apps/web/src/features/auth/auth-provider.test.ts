import { describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { ApiError } from '@/lib/api-client';
import { apiServer } from '@/test/api-server';
import { signInTestUser } from '@/test/auth';
import { createDemoFixture } from '@/test/demo-fixture';
import {
  consumeAdminNotice,
  currentUser,
  getSnapshot,
  setAuthenticatedUserSession,
} from '../demo/store';
import type { DemoUser } from '../demo/model';
import { fetchRequestsApi } from '../requests/api';
import { authSession, createAuthSession } from './auth-provider';

function harness() {
  const fixture = createDemoFixture();
  const admin = fixture.users.find((user) => user.role === 'admin')!;
  const pengaju = fixture.users.find((user) => user.id === 'demo-pengaju')!;
  const dependencies = {
    login: vi.fn(() => Promise.resolve(admin)),
    me: vi.fn(() => Promise.resolve(admin)),
    logout: vi.fn(() => Promise.resolve()),
    loadWorkspace: vi.fn((user: DemoUser) =>
      Promise.resolve({
        user,
        research: fixture.research,
        users: user.role === 'admin' ? fixture.users : [],
        participants: fixture.users,
        requests: fixture.requests.filter(
          (request) => user.role === 'admin' || request.ownerId === user.id,
        ),
        notifications: fixture.notifications.filter((notice) => notice.recipientId === user.id),
      }),
    ),
  };
  return { ...createAuthSession(dependencies), dependencies, admin, pengaju };
}

describe('server authentication', () => {
  it('rejects cached identity when the server session has expired', async () => {
    const session = harness();
    setAuthenticatedUserSession(session.admin);
    session.dependencies.me.mockRejectedValue(new ApiError(401, 'Sesi berakhir.'));
    await session.ensure();
    expect(session.getSnapshot().status).toBe('anonymous');
    expect(currentUser()).toBeNull();
    expect(getSnapshot().requests).toEqual([]);
    expect(await session.authProvider.check()).toMatchObject({ authenticated: false });
  });

  it.each([0, 502, 503, 504])(
    'does not fall back to demo credentials on API error %s',
    async (status) => {
      const session = harness();
      session.dependencies.login.mockRejectedValue(new ApiError(status, 'API tidak tersedia.'));
      const result = await session.authProvider.login({
        identifier: 'admin@gmail.com',
        password: 'admin123',
      });
      expect(result.success).toBe(false);
      expect(currentUser()).toBeNull();
      expect(session.dependencies.loadWorkspace).not.toHaveBeenCalled();
    },
  );

  it('shows a retryable bootstrap failure instead of restoring stale cached data', async () => {
    const session = harness();
    setAuthenticatedUserSession(session.admin);
    session.dependencies.me.mockRejectedValueOnce(new ApiError(0, 'Koneksi terputus.'));
    await session.ensure();
    expect(session.getSnapshot()).toMatchObject({ status: 'error', error: 'Koneksi terputus.' });
    expect(currentUser()).toBeNull();
    await session.ensure(true);
    expect(session.getSnapshot().status).toBe('authenticated');
  });

  it('does not publish partial data when workspace hydration fails', async () => {
    const session = harness();
    session.dependencies.loadWorkspace.mockRejectedValue(
      new ApiError(500, 'Gagal memuat request.'),
    );
    expect(
      (await session.authProvider.login({ identifier: 'admin', password: 'admin123' })).success,
    ).toBe(false);
    expect(currentUser()).toBeNull();
    expect(getSnapshot().requests).toEqual([]);
  });

  it('deduplicates bootstrap and preserves the notice marker for a verified existing session', async () => {
    const session = harness();
    setAuthenticatedUserSession(session.admin);
    consumeAdminNotice();
    const first = session.ensure();
    expect(session.ensure()).toBe(first);
    await first;
    await session.ensure();
    expect(session.dependencies.me).toHaveBeenCalledTimes(1);
    expect(getSnapshot().adminNoticeSeen).toBe(true);
  });

  it('replaces the previous account workspace instead of mixing request caches', async () => {
    const session = harness();
    await session.authProvider.login({ identifier: 'admin', password: 'admin123' });
    expect(getSnapshot().requests).toHaveLength(24);
    session.dependencies.login.mockResolvedValue(session.pengaju);
    await session.authProvider.login({ identifier: 'pengaju', password: 'pengaju123' });
    expect(currentUser()?.id).toBe(session.pengaju.id);
    expect(getSnapshot().requests.length).toBeGreaterThan(0);
    expect(getSnapshot().requests.every((request) => request.ownerId === session.pengaju.id)).toBe(
      true,
    );
  });

  it('ignores bootstrap finishing after logout', async () => {
    const session = harness();
    let resolveSession!: (user: DemoUser) => void;
    session.dependencies.me.mockReturnValue(
      new Promise((resolve) => {
        resolveSession = resolve;
      }),
    );
    const bootstrap = session.ensure();
    await session.authProvider.logout({});
    resolveSession(session.admin);
    await bootstrap;
    expect(session.getSnapshot().status).toBe('anonymous');
    expect(currentUser()).toBeNull();
    expect(session.dependencies.loadWorkspace).not.toHaveBeenCalled();
  });

  it('clears local identity but reports an unconfirmed server logout as a failure', async () => {
    const session = harness();
    await session.authProvider.login({ identifier: 'admin', password: 'admin123' });
    session.dependencies.logout.mockRejectedValue(new ApiError(0, 'Koneksi terputus.'));
    expect((await session.authProvider.logout({})).success).toBe(false);
    expect(currentUser()).toBeNull();
    expect(getSnapshot().requests).toEqual([]);
  });

  it('expires the active UI session when a business API returns 401', async () => {
    await signInTestUser();
    apiServer.use(
      http.get('*/api/v1/requests', () =>
        HttpResponse.json({ message: 'Sesi berakhir.' }, { status: 401 }),
      ),
    );
    await expect(fetchRequestsApi()).rejects.toMatchObject({ status: 401 });
    expect(authSession.getSnapshot().status).toBe('anonymous');
    expect(currentUser()).toBeNull();
    expect(getSnapshot().requests).toEqual([]);
  });
});
