import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { resetDemoState } from '../features/demo/store';
import type * as SeedModule from '../features/demo/seed';
import { authSession } from '../features/auth/auth-provider';
import { apiServer, testApi } from './api-server';
import { resetFoodPurchaseMocks } from '../mocks/food-purchases';

// Legacy domain tests use deterministic fixtures; live startup keeps an empty API cache.
vi.mock('../features/demo/seed', async (importOriginal) => {
  const actual = await importOriginal<typeof SeedModule>();
  const { createDemoFixture } = await import('./demo-fixture');
  return { ...actual, createSeed: createDemoFixture };
});

window.scrollTo = vi.fn();

beforeAll(() => apiServer.listen({ onUnhandledFrame: 'error' }));
afterAll(() => apiServer.close());
beforeEach(() => {
  authSession.invalidate();
  apiServer.resetHandlers();
  testApi.reset();
  window.history.replaceState({}, '', '/');
  sessionStorage.clear();
  resetDemoState();
  resetFoodPurchaseMocks();
});
Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
  configurable: true,
  value: function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  },
});
Object.defineProperty(HTMLDialogElement.prototype, 'close', {
  configurable: true,
  value: function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  },
});
afterEach(() => {
  cleanup();
  authSession.invalidate();
});
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
