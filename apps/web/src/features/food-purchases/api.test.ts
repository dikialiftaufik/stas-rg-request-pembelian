import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api-client';
import { apiServer } from '@/test/api-server';
import {
  cancelFoodPurchaseApi,
  changeFoodStatusApi,
  createFoodPurchaseApi,
  fetchFoodPolicyApi,
  fetchFoodPurchaseApi,
  fetchFoodPurchasesApi,
  uploadFoodDocumentationApi,
} from './api';
import { foodPolicy, makeFoodDetail, toFoodSummary } from './fixtures';
import { toFoodPurchasePayload } from './schema';
import type { FoodFormValues } from './schema';

const form: FoodFormValues = {
  researchIds: ['research-1'],
  otherProjectName: '',
  picName: 'Pengaju Demo',
  picPhone: '081234567890',
  category: 'meeting',
  categoryOther: '',
  agenda: 'Rapat mingguan',
  eventDate: '2026-12-17',
  startTime: '09:00',
  endTime: '11:00',
  participants: [{ name: 'Ani' }, { name: 'Budi' }],
  mealCount: 2,
  snackCount: 2,
  paymentMethod: 'reimburse',
  bankName: 'BCA',
  accountNumber: '0123456789',
  accountHolder: 'Pengaju Demo',
  menuDetail: '',
  notes: '',
  invoiceUrl: 'https://1drv.ms/f/contoh',
  documentation: null,
};

describe('klien API Pembelian Makanan', () => {
  it('mengurai daftar pengajuan', async () => {
    apiServer.use(
      http.get('*/api/v1/food-purchases', () =>
        HttpResponse.json({ data: [toFoodSummary(makeFoodDetail())], meta: { total: 1 } }),
      ),
    );
    const result = await fetchFoodPurchasesApi();
    expect(result.meta.total).toBe(1);
    expect(result.data[0]?.agenda).toBe('Rapat koordinasi mingguan');
  });

  it('menolak respons yang kehilangan field wajib', async () => {
    const broken: Record<string, unknown> = { ...toFoodSummary(makeFoodDetail()) };
    delete broken.agenda;
    apiServer.use(
      http.get('*/api/v1/food-purchases', () =>
        HttpResponse.json({ data: [broken], meta: { total: 1 } }),
      ),
    );
    await expect(fetchFoodPurchasesApi()).rejects.toThrow();
  });

  it('mengurai kebijakan tarif dan jam', async () => {
    apiServer.use(
      http.get('*/api/v1/food-purchases/policy', () => HttpResponse.json({ data: foodPolicy })),
    );
    await expect(fetchFoodPolicyApi()).resolves.toEqual(foodPolicy);
  });

  it('meneruskan 404 sebagai ApiError dengan status', async () => {
    apiServer.use(
      http.get('*/api/v1/food-purchases/missing', () =>
        HttpResponse.json({ message: 'Pengajuan tidak ditemukan.' }, { status: 404 }),
      ),
    );
    await expect(fetchFoodPurchaseApi('missing')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      message: 'Pengajuan tidak ditemukan.',
    });
  });

  it('mengirim payload ternormalisasi saat membuat pengajuan reimburse', async () => {
    let body: Record<string, unknown> = {};
    apiServer.use(
      http.post('*/api/v1/food-purchases', async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ data: makeFoodDetail() }, { status: 201 });
      }),
    );
    await createFoodPurchaseApi(toFoodPurchasePayload(form));
    expect(body.picPhone).toBe('6281234567890');
    expect(body.participants).toEqual(['Ani', 'Budi']);
    expect(body).not.toHaveProperty('menuDetail');
    expect(body.accountNumber).toBe('0123456789');
  });

  it('mengirim revision saat membatalkan', async () => {
    let body: unknown;
    apiServer.use(
      http.post('*/api/v1/food-purchases/food-1/cancel', async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ data: makeFoodDetail({ status: 'cancelled' }) });
      }),
    );
    await cancelFoodPurchaseApi('food-1', 4);
    expect(body).toEqual({ revision: 4 });
  });

  it('hanya mengirim reason bila diisi pada perubahan status', async () => {
    const bodies: unknown[] = [];
    apiServer.use(
      http.post('*/api/v1/food-purchases/food-1/status', async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json({ data: makeFoodDetail({ status: 'approved' }) });
      }),
    );
    await changeFoodStatusApi('food-1', { status: 'approved', reason: '', revision: 1 });
    await changeFoodStatusApi('food-1', {
      status: 'rejected',
      reason: 'Anggaran habis',
      revision: 1,
    });
    expect(bodies).toEqual([
      { status: 'approved', revision: 1 },
      { status: 'rejected', reason: 'Anggaran habis', revision: 1 },
    ]);
  });

  it('membedakan konflik revisi 409', async () => {
    apiServer.use(
      http.post('*/api/v1/food-purchases/food-1/cancel', () =>
        HttpResponse.json({ message: 'Data sudah berubah.' }, { status: 409 }),
      ),
    );
    const error = await cancelFoodPurchaseApi('food-1', 0).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(409);
  });

  it('mengunggah PDF sebagai multipart dengan field file', async () => {
    // FormData jsdom tidak dapat diserialisasi fetch Node; yang diuji adalah body yang dibangun kode.
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ data: makeFoodDetail({ status: 'approved' }) }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    const file = new File(['%PDF-1.4'], 'dokumentasi.pdf', { type: 'application/pdf' });
    await uploadFoodDocumentationApi('food-1', file);
    const init = fetchSpy.mock.calls[0]?.[1];
    expect(init?.method).toBe('PUT');
    expect(init?.body).toBeInstanceOf(FormData);
    expect(((init?.body as FormData).get('file') as File).name).toBe('dokumentasi.pdf');
    fetchSpy.mockRestore();
  });
});
