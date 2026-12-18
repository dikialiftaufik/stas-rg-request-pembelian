import { apiBlob, apiRequest } from '@/lib/api-client';
import {
  foodDetailResponseSchema,
  foodListResponseSchema,
  foodPolicyResponseSchema,
  foodPurchasePayloadSchema,
} from './schema';
import type { FoodPurchaseDetail, FoodPurchasePayload, FoodStatusInput } from './schema';
import type { FoodPolicy } from './rules';

const BASE = '/food-purchases';
const json = (value: unknown): string => JSON.stringify(value);
const path = (id: string, suffix = '') => `${BASE}/${encodeURIComponent(id)}${suffix}`;

async function detail(request: Promise<unknown>): Promise<FoodPurchaseDetail> {
  return foodDetailResponseSchema.parse(await request).data;
}

export async function fetchFoodPolicyApi(): Promise<FoodPolicy> {
  const raw = await apiRequest<unknown>(`${BASE}/policy`);
  return foodPolicyResponseSchema.parse(raw).data;
}

export async function fetchFoodPurchasesApi() {
  return foodListResponseSchema.parse(await apiRequest<unknown>(BASE));
}

export function fetchFoodPurchaseApi(id: string) {
  return detail(apiRequest<unknown>(path(id)));
}

export function createFoodPurchaseApi(payload: FoodPurchasePayload) {
  return detail(
    apiRequest<unknown>(BASE, {
      method: 'POST',
      body: json(foodPurchasePayloadSchema.parse(payload)),
    }),
  );
}

export function updateFoodPurchaseApi(id: string, payload: FoodPurchasePayload, revision: number) {
  return detail(
    apiRequest<unknown>(path(id), {
      method: 'PATCH',
      body: json({ ...foodPurchasePayloadSchema.parse(payload), revision }),
    }),
  );
}

export function cancelFoodPurchaseApi(id: string, revision: number) {
  return detail(
    apiRequest<unknown>(path(id, '/cancel'), { method: 'POST', body: json({ revision }) }),
  );
}

export function changeFoodStatusApi(id: string, input: FoodStatusInput) {
  const { reason, ...rest } = input;
  return detail(
    apiRequest<unknown>(path(id, '/status'), {
      method: 'POST',
      body: json(reason ? { ...rest, reason } : rest),
    }),
  );
}

export function saveFoodInvoiceLinkApi(
  id: string,
  input: { invoiceUrl: string; revision: number },
) {
  return detail(
    apiRequest<unknown>(path(id, '/invoice-link'), { method: 'PATCH', body: json(input) }),
  );
}

export function uploadFoodDocumentationApi(id: string, file: File) {
  const body = new FormData();
  body.append('file', file);
  return detail(apiRequest<unknown>(path(id, '/documentation'), { method: 'PUT', body }));
}

export function fetchFoodDocumentationApi(id: string): Promise<Blob> {
  return apiBlob(path(id, '/documentation'));
}
