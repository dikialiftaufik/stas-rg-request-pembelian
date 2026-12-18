import { getResponse, isPassthroughResponse } from 'msw';
import { foodPurchaseHandlers } from './food-purchases';

const FOOD_PATH = '/food-purchases';

function urlOf(input: RequestInfo | URL): URL | null {
  try {
    const raw = input instanceof Request ? input.url : input instanceof URL ? input.href : input;
    return new URL(raw, globalThis.location.href);
  } catch {
    return null;
  }
}

// Menjawab /food-purchases dari data contoh dengan membungkus fetch, tanpa service worker:
// tidak butuh HTTPS, tidak ada registrasi yang bisa gagal, dan sama di dev maupun produksi.
// Endpoint lain diteruskan ke fetch asli. Mengembalikan fungsi untuk memulihkan fetch.
export function installFoodPurchaseMocks(): () => void {
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = urlOf(input);
    if (!url?.pathname.includes(FOOD_PATH)) return original(input, init);
    // URL absolut agar Request valid di lingkungan non-peramban (tes) maupun peramban.
    const request = input instanceof Request ? new Request(input, init) : new Request(url, init);
    const response = await getResponse(foodPurchaseHandlers, request);
    return response && !isPassthroughResponse(response) ? response : original(input, init);
  };
  return () => {
    globalThis.fetch = original;
  };
}
