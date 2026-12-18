import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { App } from '@/App';
import { apiServer } from '@/test/api-server';
import { AppProviders } from '@/test/app-providers';
import { signInTestUser } from '@/test/auth';
import { makeFoodDetail } from './fixtures';

const upload = vi.hoisted(() => ({ done: false }));
const documentation = {
  fileName: 'dokumentasi.pdf',
  size: 2048,
  uploadedAt: '2026-12-17T03:00:00.000Z',
};

// FormData jsdom tidak dapat diserialisasi fetch Node, jadi unggahan diganti dan GET mengikuti hasilnya.
vi.mock('./api', async (importOriginal) => {
  const original = await importOriginal<Record<string, unknown>>();
  return {
    ...original,
    uploadFoodDocumentationApi: vi.fn(() => {
      upload.done = true;
      return Promise.resolve({});
    }),
  };
});

async function renderDetail(id: string, role: 'pengaju' | 'admin' = 'pengaju') {
  await signInTestUser(role);
  window.history.replaceState({}, '', `/food-purchases/${id}`);
  render(
    <AppProviders>
      <App />
    </AppProviders>,
  );
  await screen.findByRole('heading', { level: 1 });
  await screen.findByText(/Rincian pagu/);
}

describe('halaman detail pengajuan makanan', () => {
  it('Pengaju melihat Edit dan Batalkan pada pengajuan menunggu persetujuan, tanpa kartu Tinjauan', async () => {
    await renderDetail('food-1');
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute(
      'href',
      expect.stringContaining('/food-purchases/food-1/edit'),
    );
    expect(screen.getByRole('button', { name: 'Batalkan pengajuan' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Tinjauan' })).not.toBeInTheDocument();
  });

  it('Admin tidak melihat Edit atau Batalkan tetapi melihat kartu Tinjauan', async () => {
    await renderDetail('food-1', 'admin');
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Batalkan pengajuan' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tinjauan' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Setujui' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Tolak' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Selesaikan' })).not.toBeInTheDocument();
  });

  it('menampilkan nomor rekening lengkap hanya di detail dan linimasa dengan nama aktor', async () => {
    await renderDetail('food-2');
    expect(screen.getByText('0123456789')).toBeVisible();
    expect(screen.getByText(/Admin Contoh/)).toBeVisible();
  });

  it('Tolak tanpa alasan tidak mengirim permintaan', async () => {
    const user = userEvent.setup();
    const calls = vi.fn();
    apiServer.use(
      http.post('*/api/v1/food-purchases/food-1/status', () => {
        calls();
        return HttpResponse.json({ data: makeFoodDetail({ status: 'rejected' }) });
      }),
    );
    await renderDetail('food-1', 'admin');
    await user.click(screen.getByRole('button', { name: 'Tolak' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Tolak pengajuan' }));
    expect(await within(dialog).findByText('Alasan penolakan wajib diisi.')).toBeVisible();
    expect(calls).not.toHaveBeenCalled();
  });

  it('Admin menolak dengan alasan dan alasan tampil di detail', async () => {
    const user = userEvent.setup();
    await renderDetail('food-1', 'admin');
    await user.click(screen.getByRole('button', { name: 'Tolak' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Alasan penolakan'), 'Anggaran habis');
    await user.click(within(dialog).getByRole('button', { name: 'Tolak pengajuan' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findAllByText('Anggaran habis')).not.toHaveLength(0);
    expect(screen.queryByRole('button', { name: 'Setujui' })).not.toBeInTheDocument();
  });

  it('Admin menyetujui lewat dialog konfirmasi yang menyebut agenda', async () => {
    const user = userEvent.setup();
    await renderDetail('food-1', 'admin');
    await user.click(screen.getByRole('button', { name: 'Setujui' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent(/Rapat koordinasi implementasi/);
    await user.click(within(dialog).getByRole('button', { name: 'Setujui pengajuan' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByRole('button', { name: 'Selesaikan' })).toBeVisible();
  });

  it('Selesaikan nonaktif dan menjelaskan alasannya saat penutupan belum lengkap', async () => {
    await renderDetail('food-2', 'admin');
    const finish = screen.getByRole('button', { name: 'Selesaikan' });
    expect(finish).toBeDisabled();
    expect(screen.getByText('Link invoice dan dokumentasi belum lengkap.')).toBeVisible();
    expect(finish).toHaveAccessibleDescription('Link invoice dan dokumentasi belum lengkap.');
  });

  it('kartu Penutupan (link invoice dan dokumentasi) tampil sejak pengajuan menunggu persetujuan', async () => {
    await renderDetail('food-1');
    expect(await screen.findByRole('heading', { name: 'Penutupan' })).toBeVisible();
  });

  it('menolak link invoice non-HTTPS', async () => {
    const user = userEvent.setup();
    await renderDetail('food-2');
    await user.type(await screen.findByLabelText('Link invoice'), 'http://contoh.id/invoice');
    await user.click(screen.getByRole('button', { name: 'Simpan link' }));
    expect(
      await screen.findByText('Gunakan tautan HTTPS, misalnya link folder OneDrive.'),
    ).toBeVisible();
  });

  it('Pengaju menyimpan link invoice HTTPS yang valid', async () => {
    const user = userEvent.setup();
    await renderDetail('food-2');
    await user.type(await screen.findByLabelText('Link invoice'), 'https://1drv.ms/f/abc');
    await user.click(screen.getByRole('button', { name: 'Simpan link' }));
    expect(await screen.findByText('Link invoice tersimpan.')).toBeVisible();
  });

  it('menolak dokumentasi non-PDF dan menerima PDF', async () => {
    const user = userEvent.setup({ applyAccept: false });
    await renderDetail('food-2');
    const input = await screen.findByLabelText('Dokumentasi (PDF, maks. 10 MB)');
    await user.upload(input, new File(['x'], 'foto.png', { type: 'image/png' }));
    expect(await screen.findByText('Dokumentasi harus berupa file PDF.')).toBeVisible();
    apiServer.use(
      http.get('*/api/v1/food-purchases/food-2', () =>
        HttpResponse.json({
          data: makeFoodDetail({
            id: 'food-2',
            status: 'approved',
            revision: 2,
            documentation: upload.done ? documentation : null,
          }),
        }),
      ),
    );
    await user.upload(
      input,
      new File(['%PDF-1.4'], 'dokumentasi.pdf', { type: 'application/pdf' }),
    );
    expect(await screen.findByText('dokumentasi.pdf')).toBeVisible();
  });

  it('menampilkan pesan saat pengajuan tidak ditemukan', async () => {
    await signInTestUser('pengaju');
    window.history.replaceState({}, '', '/food-purchases/missing');
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );
    expect(await screen.findByText(/tidak ditemukan atau tidak dapat diakses/i)).toBeVisible();
    expect(screen.getAllByRole('link', { name: /Pembelian Makanan/ }).length).toBeGreaterThan(0);
  });

  it('Pengaju tidak dapat membuka pengajuan milik Pengaju lain', async () => {
    await signInTestUser('pengaju');
    window.history.replaceState({}, '', '/food-purchases/food-6');
    render(
      <AppProviders>
        <App />
      </AppProviders>,
    );
    expect(await screen.findByText(/tidak ditemukan atau tidak dapat diakses/i)).toBeVisible();
  });

  it('menampilkan alasan penolakan pada pengajuan yang ditolak', async () => {
    await renderDetail('food-4');
    expect(screen.getAllByText('Anggaran pagu bulan ini sudah habis.').length).toBeGreaterThan(0);
  });
});
