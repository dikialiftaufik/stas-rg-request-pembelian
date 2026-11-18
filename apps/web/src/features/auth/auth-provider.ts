import { fetchRabsApi } from '../rab/api';
import type { AuthProvider } from '@refinedev/core';
import { advanceApiSession, ApiError, onUnauthorized } from '@/lib/api-client';
import { clearAuthenticatedUserSession, replaceAuthenticatedWorkspace } from '../demo/store';
import type { DemoUser } from '../demo/model';
import { fetchResearchTypesApi } from '../research-types/api';
import { fetchRequestsApi } from '../requests/api';
import { fetchUsersApi } from '../users/api';
import { fetchCurrentSessionApi, loginUserApi, logoutUserApi } from './api';

export type LoginValues = { identifier?: string; email?: string; password: string };
type SessionState = {
  status: 'idle' | 'loading' | 'authenticated' | 'anonymous' | 'error';
  user: DemoUser | null;
  error: string | null;
};

type AuthenticatedWorkspace = Parameters<typeof replaceAuthenticatedWorkspace>[0];

async function loadWorkspace(user: DemoUser): Promise<AuthenticatedWorkspace> {
  const [research, users, requests, rabDocuments] = await Promise.all([
    fetchResearchTypesApi(),
    user.role === 'admin' ? fetchUsersApi() : Promise.resolve(null),
    fetchRequestsApi(),
    fetchRabsApi(),
  ]);
  return { user, research: research.data, users: users?.data ?? [], ...requests, rabDocuments };
}

type SessionDependencies = {
  login: typeof loginUserApi;
  me: typeof fetchCurrentSessionApi;
  logout: typeof logoutUserApi;
  loadWorkspace: typeof loadWorkspace;
};

const defaultDependencies: SessionDependencies = {
  login: loginUserApi,
  me: fetchCurrentSessionApi,
  logout: logoutUserApi,
  loadWorkspace,
};

export function createAuthSession(dependencies: SessionDependencies = defaultDependencies) {
  let state: SessionState = { status: 'idle', user: null, error: null };
  let pending: Promise<void> | null = null;
  let generation = 0;
  const listeners = new Set<() => void>();

  function publish(next: SessionState) {
    state = next;
    listeners.forEach((listener) => listener());
  }

  function clear(status: 'idle' | 'anonymous' = 'anonymous') {
    advanceApiSession();
    generation++;
    pending = null;
    clearAuthenticatedUserSession();
    publish({ status, user: null, error: null });
  }

  function errorMessage(error: unknown) {
    return error instanceof ApiError
      ? error.message
      : 'Data dari server tidak dapat dimuat. Silakan coba lagi.';
  }

  function ensure(force = false): Promise<void> {
    if (pending) return pending;
    if (!force && state.status !== 'idle') return Promise.resolve();
    const operation = ++generation;
    advanceApiSession();
    publish({ status: 'loading', user: null, error: null });
    pending = (async () => {
      try {
        const user = await dependencies.me();
        if (operation !== generation) return;
        const workspace = await dependencies.loadWorkspace(user);
        if (operation !== generation) return;
        replaceAuthenticatedWorkspace(workspace, false);
        publish({ status: 'authenticated', user, error: null });
      } catch (error) {
        if (operation !== generation) return;
        clearAuthenticatedUserSession();
        publish({
          status: error instanceof ApiError && error.status === 401 ? 'anonymous' : 'error',
          user: null,
          error: error instanceof ApiError && error.status === 401 ? null : errorMessage(error),
        });
      } finally {
        if (operation === generation) pending = null;
      }
    })();
    return pending;
  }

  const authProvider: AuthProvider = {
    login: async ({ identifier, email, password }: LoginValues) => {
      const operation = ++generation;
      advanceApiSession();
      pending = null;
      clearAuthenticatedUserSession();
      publish({ status: 'anonymous', user: null, error: null });
      try {
        const user = await dependencies.login((identifier ?? email ?? '').trim(), password);
        if (operation !== generation) {
          return {
            success: false,
            error: { name: 'Sesi berubah', message: 'Silakan login ulang.' },
          };
        }
        const workspace = await dependencies.loadWorkspace(user);
        if (operation !== generation) {
          return {
            success: false,
            error: { name: 'Sesi berubah', message: 'Silakan login ulang.' },
          };
        }
        replaceAuthenticatedWorkspace(workspace, true);
        publish({ status: 'authenticated', user, error: null });
        return { success: true, redirectTo: '/dashboard' };
      } catch (error) {
        if (operation === generation) {
          clearAuthenticatedUserSession();
          publish({ status: 'anonymous', user: null, error: null });
        }
        return { success: false, error: { name: 'Login gagal', message: errorMessage(error) } };
      }
    },
    logout: async () => {
      // Invalidate pending work before waiting for the server; it must not restore the old session.
      clear();
      const operation = generation;
      publish({ status: 'loading', user: null, error: null });
      try {
        await dependencies.logout();
        if (operation === generation) publish({ status: 'anonymous', user: null, error: null });
        return { success: true, redirectTo: '/' };
      } catch (error) {
        if (operation === generation) publish({ status: 'anonymous', user: null, error: null });
        return {
          success: false,
          error: { name: 'Logout belum selesai', message: errorMessage(error) },
        };
      }
    },
    check: async () => {
      await ensure();
      return { authenticated: state.status === 'authenticated', redirectTo: '/' };
    },
    getIdentity: () => Promise.resolve(state.user),
    getPermissions: () => Promise.resolve(state.user?.role ?? null),
    onError: (error: unknown) => {
      if (error instanceof ApiError && error.status === 401) {
        clear();
        return Promise.resolve({ logout: true, redirectTo: '/' });
      }
      return Promise.resolve({});
    },
  };

  return {
    authProvider,
    ensure,
    expire: () => clear(),
    // Discard any previous operation before beginning a fresh session check.
    invalidate: () => clear('idle'),
    getSnapshot: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const authSession = createAuthSession();
export const authProvider = authSession.authProvider;
onUnauthorized(() => authSession.expire());
