import { z } from 'zod';

const environmentSchema = z.object({
  VITE_API_BASE_URL: z
    .string()
    .default('/api/v1')
    .refine((value) => {
      if (value.startsWith('/') && !value.startsWith('//')) return true;
      try {
        const url = new URL(value);
        return (
          url.protocol === 'https:' ||
          (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
        );
      } catch {
        return false;
      }
    }, 'API harus berupa path relatif, HTTPS, atau HTTP localhost.'),
  VITE_ENABLE_MOCKS: z.enum(['true', 'false']).default('false'),
  // Server tiruan khusus Pembelian Makanan selama backend belum ada (dev dan produksi);
  // tidak menyentuh endpoint lain. Set 'false' begitu backend tersedia.
  VITE_MOCK_FOOD_PURCHASES: z.enum(['true', 'false']).default('true'),
});

export function parseClientEnvironment(values: Record<string, unknown>) {
  const parsed = environmentSchema.parse(values);
  return {
    apiBaseUrl: parsed.VITE_API_BASE_URL,
    enableMocks: parsed.VITE_ENABLE_MOCKS === 'true',
    mockFoodPurchases: parsed.VITE_MOCK_FOOD_PURCHASES === 'true',
  };
}

export const clientEnvironment = parseClientEnvironment(import.meta.env);
