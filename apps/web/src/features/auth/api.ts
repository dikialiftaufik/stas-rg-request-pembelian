import { z } from 'zod';
import { apiRequest } from '@/lib/api-client';
import { userSchema } from '../demo/model';

const sessionResponseSchema = z.object({ data: z.object({ user: userSchema }) });

export async function loginUserApi(identifier: string, password: string) {
  const response = await apiRequest<unknown>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
  return sessionResponseSchema.parse(response).data.user;
}

export async function fetchCurrentSessionApi() {
  const response = await apiRequest<unknown>('/auth/me');
  return sessionResponseSchema.parse(response).data.user;
}

export async function logoutUserApi() {
  await apiRequest<unknown>('/auth/logout', { method: 'POST' });
}
