import { afterEach, describe, expect, it, vi } from 'vitest';
import { installFoodPurchaseMocks } from './food-fetch-shim';

const me = {
  data: {
    user: {
      id: 'u1',
      name: 'Pengaju Demo',
      identifier: '1',
      email: 'p@x.id',
      role: 'pengaju',
      researchIds: [],
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  },
};
let restore: (() => void) | undefined;
const realFetch = globalThis.fetch;
afterEach(() => {
  restore?.();
  globalThis.fetch = realFetch;
});

function install() {
  const original = vi.fn((input: RequestInfo | URL) => {
    const url = String(input instanceof Request ? input.url : input);
    return Promise.resolve(
      url.endsWith('/auth/me')
        ? Response.json(me)
        : Response.json({ from: 'network' }, { status: 200 }),
    );
  });
  globalThis.fetch = original;
  restore = installFoodPurchaseMocks();
  return original;
}

describe('fetch shim Pembelian Makanan', () => {
  it('menjawab /food-purchases dari data contoh tanpa service worker', async () => {
    install();
    const response = await fetch('/api/v1/food-purchases/policy', { credentials: 'include' });
    const body = (await response.json()) as { data: { mealRate: string } };
    expect(body.data.mealRate).toBe('30000.00');
  });

  it('meneruskan endpoint lain ke jaringan tanpa diubah', async () => {
    const original = install();
    const response = await fetch('/api/v1/research-types');
    expect(await response.json()).toEqual({ from: 'network' });
    expect(original).toHaveBeenCalledTimes(1);
  });

  it('memakai identitas dari /auth/me nyata untuk menentukan peran', async () => {
    install();
    const response = await fetch('/api/v1/food-purchases', { credentials: 'include' });
    const body = (await response.json()) as { data: Array<{ owner: { name: string } }> };
    expect(body.data.every((item) => item.owner.name === 'Pengaju Demo')).toBe(true);
  });

  it('restore mengembalikan fetch asli', async () => {
    const original = install();
    restore?.();
    restore = undefined;
    await fetch('/api/v1/food-purchases/policy');
    expect(original).toHaveBeenCalledTimes(1);
  });
});
