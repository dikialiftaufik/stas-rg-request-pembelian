import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { apiServer } from '@/test/api-server';
import { AppProviders } from '@/test/app-providers';
import { signInTestUser } from '@/test/auth';
import { makeFoodDetail } from './fixtures';
import { splitPastedNames } from './paste-names';

async function renderForm(path = '/food-purchases/new', role: 'pengaju' | 'admin' = 'pengaju') {
  await signInTestUser(role);
  window.history.replaceState({}, '', path);
  render(
    <AppProviders>
      <App />
    </AppProviders>,
  );
  await screen.findByRole('form', { hidden: false }).catch(() => undefined);
  await screen.findByLabelText('Agenda kegiatan').catch(() => undefined);
}

const meal = () => screen.getByLabelText('Jumlah pagu makan');
const snack = () => screen.getByLabelText('Jumlah snack/minum');
const summary = () =>
  screen.getByRole('heading', { name: 'Ringkasan pagu' }).closest('aside') as HTMLElement;

async function addParticipants(user: ReturnType<typeof userEvent.setup>, count: number) {
  for (let index = 0; index < count; index += 1) {
    await user.click(screen.getByRole('button', { name: 'Tambah peserta' }));
  }
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Nomor WA'), '081234567890');
  await user.type(screen.getByLabelText('Agenda kegiatan'), 'Rapat evaluasi');
  fireEvent.change(screen.getByLabelText('Tanggal kegiatan'), { target: { value: '2026-12-17' } });
  fireEvent.change(screen.getByLabelText('Jam mulai'), { target: { value: '09:00' } });
  fireEvent.change(screen.getByLabelText('Jam selesai'), { target: { value: '11:00' } });
  await user.type(screen.getByLabelText('Nama peserta 1'), 'Ani');
  await addParticipants(user, 1);
  await user.type(screen.getByLabelText('Nama peserta 2'), 'Budi');
  await user.type(screen.getByLabelText('Pilihan menu dan tempat'), '2x Nasi Box');
}

describe('splitPastedNames', () => {
  it('membuang penomoran dan baris kosong', () => {
    expect(splitPastedNames('1. Ani\n2) Budi\r\n\n 3 - Citra ')).toEqual(['Ani', 'Budi', 'Citra']);
  });
});

describe('form pengajuan makanan', () => {
  it('menjelaskan fitur belum tersedia saat kebijakan 404 dan menawarkan Coba lagi', async () => {
    apiServer.use(
      http.get('*/api/v1/food-purchases/policy', () =>
        HttpResponse.json({ message: 'Not Found' }, { status: 404 }),
      ),
    );
    await renderForm();
    expect(
      await screen.findByText('Fitur Pembelian Makanan belum tersedia di server.'),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeVisible();
  });

  it('Admin tidak diberi form pembuatan maupun edit, hanya penjelasan', async () => {
    await renderForm('/food-purchases/new', 'admin');
    expect(
      await screen.findByText(/Hanya Pengaju yang dapat membuat atau mengedit pengajuan/),
    ).toBeVisible();
    expect(screen.queryByLabelText('Agenda kegiatan')).not.toBeInTheDocument();
  });

  it('Admin yang membuka rute edit juga hanya melihat penjelasan', async () => {
    await renderForm('/food-purchases/food-1/edit', 'admin');
    expect(
      await screen.findByText(/Hanya Pengaju yang dapat membuat atau mengedit pengajuan/),
    ).toBeVisible();
    expect(screen.queryByLabelText('Agenda kegiatan')).not.toBeInTheDocument();
  });

  it('jumlah makan dan snack mengikuti jumlah peserta sampai diubah manual', async () => {
    const user = userEvent.setup();
    await renderForm();
    await addParticipants(user, 9);
    expect(meal()).toHaveValue('10');
    await addParticipants(user, 1);
    expect(meal()).toHaveValue('11');
    expect(snack()).toHaveValue('11');
    await user.clear(meal());
    await user.type(meal(), '5');
    await addParticipants(user, 1);
    expect(meal()).toHaveValue('5');
    expect(snack()).toHaveValue('12');
  });

  it('menghitung total pagu di ringkasan: 10 peserta = Rp 300.000 makan + Rp 150.000 snack', async () => {
    const user = userEvent.setup();
    await renderForm();
    await addParticipants(user, 9);
    expect(within(summary()).getByText('Rp 300.000')).toBeVisible();
    expect(within(summary()).getByText('Rp 150.000')).toBeVisible();
    expect(within(summary()).getByLabelText('Total pagu')).toHaveTextContent('Rp 450.000');
  });

  it('menempel daftar bernomor memecahnya menjadi baris peserta', async () => {
    const user = userEvent.setup();
    await renderForm();
    await user.click(screen.getByLabelText('Nama peserta 1'));
    await user.paste('1. Ani\n2. Budi\n3. Citra');
    expect(screen.getByLabelText('Nama peserta 1')).toHaveValue('Ani');
    expect(screen.getByLabelText('Nama peserta 2')).toHaveValue('Budi');
    expect(screen.getByLabelText('Nama peserta 3')).toHaveValue('Citra');
    expect(meal()).toHaveValue('3');
  });

  it('tombol tambah memindahkan fokus ke baris baru', async () => {
    const user = userEvent.setup();
    await renderForm();
    await addParticipants(user, 1);
    expect(screen.getByLabelText('Nama peserta 2')).toHaveFocus();
  });

  it('memunculkan kolom rekening untuk Reimburse dan menyembunyikan menu', async () => {
    const user = userEvent.setup();
    await renderForm();
    expect(screen.getByLabelText('Pilihan menu dan tempat')).toBeVisible();
    await user.click(screen.getByRole('radio', { name: /^Reimburse/ }));
    expect(screen.getByLabelText('Nomor rekening')).toBeVisible();
    expect(screen.getByLabelText('Nama bank atau e-wallet')).toBeVisible();
    expect(screen.getByLabelText('Nama pemilik rekening')).toBeVisible();
    expect(screen.queryByLabelText('Pilihan menu dan tempat')).not.toBeInTheDocument();
  });

  it('menampilkan pesan jadwal di bawah kolom jam mulai untuk rapat pukul 07:00', async () => {
    const user = userEvent.setup();
    await renderForm();
    await user.type(screen.getByLabelText('Agenda kegiatan'), 'Rapat pagi');
    fireEvent.change(screen.getByLabelText('Tanggal kegiatan'), {
      target: { value: '2026-12-17' },
    });
    fireEvent.change(screen.getByLabelText('Jam mulai'), { target: { value: '07:00' } });
    fireEvent.change(screen.getByLabelText('Jam selesai'), { target: { value: '09:00' } });
    await user.click(screen.getByRole('button', { name: 'Kirim pengajuan' }));
    const start = screen.getByLabelText('Jam mulai');
    expect(start).toHaveAttribute('aria-invalid', 'true');
    expect(document.getElementById('food-start-error')).toHaveTextContent(/Jam kerja/);
  });

  it('menandai peserta duplikat pada baris kedua', async () => {
    const user = userEvent.setup();
    await renderForm();
    await user.type(screen.getByLabelText('Nama peserta 1'), 'Ani');
    await addParticipants(user, 1);
    await user.type(screen.getByLabelText('Nama peserta 2'), 'ani');
    await user.click(screen.getByRole('button', { name: 'Kirim pengajuan' }));
    expect(await screen.findByText('Nama peserta sudah ada di daftar.')).toBeVisible();
    expect(screen.getByLabelText('Nama peserta 2')).toHaveAttribute('aria-invalid', 'true');
  });

  it('mengirim payload dengan WA 62… tanpa data rekening saat memilih lewat admin', async () => {
    const user = userEvent.setup();
    let body: Record<string, unknown> = {};
    apiServer.use(
      http.post('*/api/v1/food-purchases', async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ data: makeFoodDetail({ id: 'food-new' }) }, { status: 201 });
      }),
    );
    await renderForm();
    await user.click(screen.getByRole('radio', { name: /^Reimburse/ }));
    await user.type(screen.getByLabelText('Nomor rekening'), '12345');
    await user.click(screen.getByRole('radio', { name: /^Pembelian lewat admin/ }));
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Kirim pengajuan' }));
    await waitFor(() => expect(window.location.pathname).toBe('/food-purchases/food-new'));
    expect(body.picPhone).toBe('6281234567890');
    expect(body.paymentMethod).toBe('admin_purchase');
    expect(body).not.toHaveProperty('accountNumber');
    expect(body.participants).toEqual(['Ani', 'Budi']);
  });

  it('mempertahankan isian dan menjelaskan konflik saat server menjawab 409', async () => {
    const user = userEvent.setup();
    apiServer.use(
      http.post('*/api/v1/food-purchases', () =>
        HttpResponse.json({ message: 'konflik' }, { status: 409 }),
      ),
    );
    await renderForm();
    await fillValid(user);
    await user.click(screen.getByRole('button', { name: 'Kirim pengajuan' }));
    expect(await screen.findByText(/Data sudah berubah/)).toBeVisible();
    expect(screen.getByLabelText('Agenda kegiatan')).toHaveValue('Rapat evaluasi');
  });

  it('mode edit memuat nilai dan menyimpan dengan revision', async () => {
    const user = userEvent.setup();
    let body: Record<string, unknown> = {};
    apiServer.use(
      http.patch('*/api/v1/food-purchases/food-1', async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ data: makeFoodDetail() });
      }),
    );
    await renderForm('/food-purchases/food-1/edit');
    const agenda = await screen.findByLabelText('Agenda kegiatan');
    expect((agenda as HTMLInputElement).value).toContain('Rapat koordinasi');
    await user.type(agenda, ' baru');
    await user.click(screen.getByRole('button', { name: 'Simpan perubahan' }));
    await waitFor(() => expect(body.revision).toBe(0));
    expect(String(body.agenda)).toMatch(/ baru$/);
  });

  it('mode edit menolak pengajuan yang sudah disetujui dengan penjelasan', async () => {
    await renderForm('/food-purchases/food-2/edit');
    expect(await screen.findByText(/hanya dapat diedit saat menunggu persetujuan/i)).toBeVisible();
    expect(screen.queryByLabelText('Agenda kegiatan')).not.toBeInTheDocument();
  });
});
