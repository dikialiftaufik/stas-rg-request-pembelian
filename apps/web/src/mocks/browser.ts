import { setupWorker } from 'msw/browser';
import { foodPurchaseHandlers } from './food-purchases';
import { handlers } from './handlers';

export const worker = setupWorker(...handlers);
// Hanya Pembelian Makanan; endpoint lain tetap ke API nyata.
export const foodOnlyWorker = setupWorker(...foodPurchaseHandlers);
