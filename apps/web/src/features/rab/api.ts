import { z } from 'zod';
import { apiBlob, apiRequest } from '@/lib/api-client';
import { rabDocumentSchema } from '../demo/model';
import type { RabDocument, RabItemInput } from '../demo/model';
import { getAttachment } from '../demo/attachment-db';

const single = z.object({ data: rabDocumentSchema });
export async function fetchRabsApi() {
  const raw = await apiRequest<unknown>('/rabs', { method: 'GET' });
  return z.object({ data: z.array(rabDocumentSchema) }).parse(raw).data;
}
export async function fetchRabByIdApi(id: string) {
  return single.parse(
    await apiRequest<unknown>(`/rabs/${encodeURIComponent(id)}`, { method: 'GET' }),
  ).data;
}
export function downloadRabFileApi(id: string) {
  return apiBlob(`/rabs/${encodeURIComponent(id)}/file`);
}
export async function createRabApi(input: {
  researchId: string;
  name: string;
  items: RabItemInput[];
  file: File;
}) {
  const body = new FormData();
  body.append(
    'metadata',
    JSON.stringify({ researchId: input.researchId, name: input.name, items: input.items }),
  );
  body.append('file', input.file);
  return single.parse(await apiRequest<unknown>('/rabs', { method: 'POST', body })).data;
}
export async function migrateLocalRab(doc: RabDocument) {
  const body = new FormData();
  body.append(
    'metadata',
    JSON.stringify({
      researchId: doc.researchId,
      name: doc.name,
      legacyDocumentId: doc.id,
      legacyVersion: doc.version,
      active: doc.active,
      items: doc.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: item.unitPrice,
        notes: item.notes,
        legacyItemId: item.id,
      })),
    }),
  );
  if (doc.source) {
    const blob = await getAttachment(doc.source).catch(() => null);
    if (blob) body.append('file', blob, doc.source.name);
  }
  const schema = single.extend({
    mapping: z.object({
      documentId: z.string(),
      items: z.array(z.object({ legacyItemId: z.string().nullable(), itemId: z.string() })),
    }),
    matchedRequestCount: z.number(),
    warnings: z.array(z.string()),
  });
  return schema.parse(await apiRequest<unknown>('/rabs/migrate-local', { method: 'POST', body }));
}
export async function activateRabApi(id: string) {
  return single.parse(
    await apiRequest<unknown>(`/rabs/${encodeURIComponent(id)}/activate`, { method: 'POST' }),
  ).data;
}
export async function restoreRabFileApi(id: string, file: File) {
  const body = new FormData();
  body.append('file', file);
  return single.parse(
    await apiRequest<unknown>(`/rabs/${encodeURIComponent(id)}/file`, { method: 'PUT', body }),
  ).data;
}
