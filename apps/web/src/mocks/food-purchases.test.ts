import { beforeEach, describe, expect, it } from 'vitest';
import { testApi } from '@/test/api-server';
import { resetFoodPurchaseMocks } from './food-purchases';

const BASE = 'http://localhost:3000/api/v1/food-purchases';

interface Item {
  id: string;
  status: string;
  revision: number;
  agenda: string;
  grandTotal: string;
  accountMasked?: string | null;
  owner: { id: string; name: string };
}
type One = { data: Item };
type Many = { data: Item[] };
type Failure = { message: string };

async function call<T = Failure>(method: string, path: string, body?: unknown) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    credentials: 'include',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? null : JSON.stringify(body),
  });
  const data = (await response.json().catch(() => null)) as T;
  return { status: response.status, data };
}

const newPayload = {
  researchIds: ['research-1'],
  otherProjectName: '',
  picName: 'Pengaju Demo',
  picPhone: '6281234567890',
  category: 'meeting',
  categoryOther: '',
  agenda: 'Rapat evaluasi',
  eventDate: '2026-12-17',
  startTime: '09:00',
  endTime: '11:00',
  participants: ['Ani', 'Budi'],
  mealCount: 2,
  snackCount: 2,
  paymentMethod: 'admin_purchase',
  menuDetail: '2x Nasi Box',
  notes: '',
  invoiceUrl: 'https://1drv.ms/f/contoh',
};

async function createAsPengaju() {
  testApi.authenticate('pengaju');
  return (await call<One>('POST', '', newPayload)).data.data;
}

beforeEach(() => resetFoodPurchaseMocks());

describe('server tiruan Pembelian Makanan', () => {
  it('menolak permintaan tanpa sesi dengan 401', async () => {
    expect((await call('GET', '')).status).toBe(401);
  });

  it('pengaju hanya melihat miliknya dan tidak pernah menerima rekening penuh di daftar', async () => {
    testApi.authenticate('pengaju');
    const { status, data } = await call<Many>('GET', '');
    expect(status).toBe(200);
    expect(data.data.length).toBeGreaterThan(0);
    expect(data.data.some((item) => item.owner.name === 'Rina Putri')).toBe(false);
    expect(data.data.every((item) => !('accountNumber' in item))).toBe(true);
    expect(data.data.some((item) => item.accountMasked === '****6789')).toBe(true);
  });

  it('admin melihat seluruh pengajuan', async () => {
    testApi.authenticate('admin');
    const { data } = await call<Many>('GET', '');
    expect(data.data).toHaveLength(6);
    expect(data.data.some((item) => item.owner.name === 'Rina Putri')).toBe(true);
  });

  it('memberi 404 untuk pengajuan milik pengaju lain', async () => {
    testApi.authenticate('admin');
    const other = (await call<Many>('GET', '')).data.data.find(
      (item) => item.owner.name === 'Rina Putri',
    );
    testApi.authenticate('pengaju');
    expect((await call('GET', `/${other?.id ?? ''}`)).status).toBe(404);
  });

  it('membuat pengajuan baru dengan total dari tarif server', async () => {
    testApi.authenticate('pengaju');
    const { status, data } = await call<One>('POST', '', newPayload);
    expect(status).toBe(201);
    // 2 × Rp30.000 + 2 × Rp15.000
    expect(data.data).toMatchObject({
      status: 'pending_review',
      revision: 0,
      grandTotal: '90000.00',
    });
  });

  it('menolak jadwal yang melanggar kebijakan dengan 400', async () => {
    testApi.authenticate('pengaju');
    const { status, data } = await call('POST', '', { ...newPayload, startTime: '07:00' });
    expect(status).toBe(400);
    expect(data.message).toContain('Jam kerja');
  });

  it('melarang admin membuat pengajuan', async () => {
    testApi.authenticate('admin');
    expect((await call('POST', '', newPayload)).status).toBe(403);
  });

  it('PATCH dengan revision basi → 409, dengan revision benar → naik satu', async () => {
    const created = await createAsPengaju();
    const stale = await call('PATCH', `/${created.id}`, {
      ...newPayload,
      agenda: 'Diubah',
      revision: 5,
    });
    expect(stale.status).toBe(409);
    const ok = await call<One>('PATCH', `/${created.id}`, {
      ...newPayload,
      agenda: 'Diubah',
      revision: created.revision,
    });
    expect(ok.status).toBe(200);
    expect(ok.data.data).toMatchObject({ agenda: 'Diubah', revision: 1 });
  });

  it('membatalkan hanya saat menunggu persetujuan', async () => {
    const created = await createAsPengaju();
    const cancelled = await call<One>('POST', `/${created.id}/cancel`, { revision: 0 });
    expect(cancelled.data.data.status).toBe('cancelled');
    expect((await call('POST', `/${created.id}/cancel`, { revision: 1 })).status).toBe(409);
  });

  it('melarang pengaju mengubah status', async () => {
    const created = await createAsPengaju();
    expect(
      (await call('POST', `/${created.id}/status`, { status: 'approved', revision: 0 })).status,
    ).toBe(403);
  });

  it('admin menyetujui, menolak tanpa alasan gagal, dan transisi tidak sah → 409', async () => {
    const created = await createAsPengaju();
    testApi.authenticate('admin');
    expect(
      (await call('POST', `/${created.id}/status`, { status: 'rejected', revision: 0 })).status,
    ).toBe(400);
    const approved = await call<One>('POST', `/${created.id}/status`, {
      status: 'approved',
      revision: 0,
    });
    expect(approved.data.data.status).toBe('approved');
    expect(
      (await call('POST', `/${created.id}/status`, { status: 'approved', revision: 1 })).status,
    ).toBe(409);
  });

  it('menolak Selesaikan sebelum link invoice dan dokumentasi lengkap', async () => {
    testApi.authenticate('admin');
    const approved = (await call<Many>('GET', '')).data.data.find(
      (item) => item.status === 'approved',
    );
    const { status, data } = await call('POST', `/${approved?.id ?? ''}/status`, {
      status: 'completed',
      revision: approved?.revision,
    });
    expect(status).toBe(400);
    expect(data.message).toContain('invoice');
  });
});
