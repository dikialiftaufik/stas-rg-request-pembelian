import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { apiServer } from '@/test/api-server';
import { AppProviders } from '@/test/app-providers';
import { signInTestUser } from '@/test/auth';

async function renderList(role: 'admin' | 'pengaju', search = '') {
  await signInTestUser(role);
  window.history.replaceState({}, '', `/food-purchases${search}`);
  const view = render(
    <AppProviders>
      <App />
    </AppProviders>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Pembelian Makanan' });
  return view;
}

describe('halaman daftar Pembelian Makanan', () => {
  it('memberi tahu bahwa data masih contoh dan tidak disimpan di server', async () => {
    await renderList('pengaju');
    expect(await screen.findByRole('note')).toHaveTextContent(
      'Data contoh: pengajuan belum disimpan di server.',
    );
  });

  it('Pengaju melihat tombol Buat pengajuan dan tidak melihat kolom Pengaju', async () => {
    await renderList('pengaju');
    expect(await screen.findByRole('link', { name: /Buat pengajuan/ })).toHaveAttribute(
      'href',
      '/food-purchases/new?returnTo=%2Ffood-purchases',
    );
    const table = await screen.findByRole('table');
    expect(within(table).queryByRole('columnheader', { name: /Pengaju/ })).not.toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: /Total pagu/ })).toBeVisible();
  });

  it('Admin membuka antrean Perlu ditinjau dengan tombol Tinjau, tanpa Buat pengajuan', async () => {
    await renderList('admin');
    await screen.findByRole('table');
    expect(screen.queryByRole('link', { name: /Buat pengajuan/ })).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Pengaju/ })).toBeVisible();
    expect(screen.getByRole('button', { name: /^Perlu ditinjau \(2\)/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText(/dari 2 data/)).toBeVisible();
    expect(screen.getAllByRole('link', { name: /^Tinjau / })).toHaveLength(2);
  });

  it('Admin dapat berpindah ke Semua dan melihat seluruh pengajuan', async () => {
    const user = userEvent.setup();
    await renderList('admin');
    await screen.findByRole('table');
    await user.click(screen.getByRole('button', { name: /^Semua \(6\)/ }));
    expect(await screen.findByText(/dari 6 data/)).toBeVisible();
  });

  it('Pengaju membuka tab Semua dan tidak melihat tombol Tinjau', async () => {
    await renderList('pengaju');
    await screen.findByRole('table');
    expect(screen.getByRole('button', { name: /^Semua \(5\)/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.queryByRole('link', { name: /^Tinjau / })).not.toBeInTheDocument();
  });

  it('tab status menyaring baris dan menghitung jumlahnya', async () => {
    const user = userEvent.setup();
    await renderList('pengaju', '?size=20');
    await screen.findByRole('table');
    await user.click(screen.getByRole('button', { name: /^Ditolak \(1\)/ }));
    expect(await screen.findByText('Rapat evaluasi bulanan')).toBeVisible();
    expect(screen.queryByText('Pengujian prototipe rompi cerdas')).not.toBeInTheDocument();
  });

  it('tidak pernah menampilkan nomor rekening lengkap, hanya yang dimasking', async () => {
    await renderList('pengaju', '?size=20');
    await screen.findByRole('table');
    expect(screen.queryByText(/0123456789/)).not.toBeInTheDocument();
    expect(screen.getByText('****6789')).toBeVisible();
  });

  it('menonaktifkan Batalkan pada pengajuan yang sudah disetujui dengan alasan di title', async () => {
    await renderList('pengaju', '?size=20');
    await screen.findByRole('table');
    const row = screen.getByText('Pengujian lapangan akhir pekan').closest('tr')!;
    const cancel = within(row).getByRole('button', { name: /Batalkan pengajuan/ });
    expect(cancel).toBeDisabled();
    expect(cancel).toHaveAttribute(
      'title',
      'Hanya pengajuan yang menunggu persetujuan yang dapat dibatalkan',
    );
  });

  it('pencarian menyaring baris berdasarkan agenda', async () => {
    const user = userEvent.setup();
    await renderList('pengaju', '?size=20');
    await screen.findByRole('table');
    await user.type(screen.getByRole('searchbox', { name: 'Cari pengajuan' }), 'prototipe');
    expect(screen.getByText('Pengujian prototipe rompi cerdas')).toBeVisible();
    expect(screen.queryByText('Rapat evaluasi bulanan')).not.toBeInTheDocument();
  });

  it('membatalkan pengajuan lewat dialog konfirmasi', async () => {
    const user = userEvent.setup();
    await renderList('pengaju', '?size=20');
    await screen.findByRole('table');
    const row = screen.getByText(/Rapat koordinasi implementasi/).closest('tr')!;
    await user.click(within(row).getByRole('button', { name: /Batalkan pengajuan/ }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Batalkan pengajuan' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(
      within(await screen.findByRole('table')).getAllByText('Dibatalkan').length,
    ).toBeGreaterThan(0);
  });

  it('menampilkan keadaan kosong dengan saran', async () => {
    apiServer.use(
      http.get('*/api/v1/food-purchases', () =>
        HttpResponse.json({ data: [], meta: { total: 0 } }),
      ),
    );
    await renderList('pengaju');
    expect(await screen.findByText('Belum ada pengajuan.')).toBeVisible();
    expect(screen.getByRole('link', { name: /Buat pengajuan pertama/ })).toBeVisible();
  });

  it('Admin tanpa antrean melihat penjelasan, bukan ajakan membuat pengajuan', async () => {
    apiServer.use(
      http.get('*/api/v1/food-purchases', () =>
        HttpResponse.json({ data: [], meta: { total: 0 } }),
      ),
    );
    await renderList('admin');
    expect(await screen.findByText('Belum ada pengajuan masuk.')).toBeVisible();
    expect(screen.queryByRole('link', { name: /Buat pengajuan/ })).not.toBeInTheDocument();
  });

  it('menjelaskan bahwa fitur belum tersedia di server saat endpoint 404', async () => {
    apiServer.use(
      http.get('*/api/v1/food-purchases', () =>
        HttpResponse.json({ message: 'Not Found' }, { status: 404 }),
      ),
    );
    await renderList('pengaju');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Fitur Pembelian Makanan belum tersedia di server.',
    );
  });

  it('menampilkan galat dengan tombol Coba lagi yang memuat ulang', async () => {
    const user = userEvent.setup();
    let calls = 0;
    apiServer.use(
      http.get('*/api/v1/food-purchases', () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ message: 'Server sibuk.' }, { status: 500 })
          : HttpResponse.json({ data: [], meta: { total: 0 } });
      }),
    );
    await renderList('pengaju');
    expect(await screen.findByRole('alert')).toHaveTextContent('Daftar pengajuan gagal dimuat.');
    await user.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByText('Belum ada pengajuan.')).toBeVisible();
  });

  it('menahan tabel di dalam wrapper agar halaman tidak melebar karena agenda panjang', async () => {
    await renderList('pengaju');
    await screen.findByRole('table');
    const wrap = screen.getByRole('region', { name: 'Tabel Pembelian Makanan' });
    expect(wrap).toHaveAttribute('tabindex', '0');
  });
});
