import { http, HttpResponse } from 'msw';
import { foodPurchaseHandlers } from './food-purchases';

export const handlers = [
  http.get('*/api/v1/setup', () =>
    HttpResponse.json({ data: { mode: 'mock', backendConnected: false } }),
  ),
  ...foodPurchaseHandlers,
];
