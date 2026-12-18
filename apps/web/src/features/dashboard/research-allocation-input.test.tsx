import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '@/test/app-providers';
import { ResearchEditor } from './editors';
import { createResearchTypeApi } from '../research-types/api';

vi.mock('../research-types/api', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  createResearchTypeApi: vi.fn(),
}));

function renderEditor(research?: Parameters<typeof ResearchEditor>[0]['research']) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AppProviders>
        <ResearchEditor research={research} onClose={() => undefined} onSaved={() => undefined} />
      </AppProviders>
    </QueryClientProvider>,
  );
}

describe('Alokasi dana pada form riset', () => {
  beforeEach(() => {
    vi.mocked(createResearchTypeApi).mockReset();
    vi.mocked(createResearchTypeApi).mockRejectedValue(new Error('stop'));
  });

  it('dimulai kosong, bukan 0 bawaan', async () => {
    renderEditor();
    expect(await screen.findByLabelText('Alokasi dana (Rp)')).toHaveValue('');
  });

  it('tidak menghasilkan 0555 saat mengetik angka berawalan nol', async () => {
    const user = userEvent.setup();
    renderEditor();
    const input = await screen.findByLabelText('Alokasi dana (Rp)');
    await user.type(input, '0555');
    expect(input).toHaveValue('555');
  });

  it('menambah pemisah ribuan dan mengirim nilai kanonik', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.type(await screen.findByLabelText('Nama jenis riset'), 'Smart Vest');
    const input = screen.getByLabelText('Alokasi dana (Rp)');
    await user.type(input, '500000000');
    expect(input).toHaveValue('500.000.000');
    await user.click(screen.getByRole('button', { name: /^simpan$/i }));
    expect(createResearchTypeApi).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Smart Vest', allocated: '500000000' }),
    );
  });

  it('menampilkan alokasi tersimpan berformat saat mengedit', async () => {
    renderEditor({
      id: 'r1',
      name: 'Smart Vest',
      description: '',
      allocated: '1250000.00',
    });
    expect(await screen.findByLabelText('Alokasi dana (Rp)')).toHaveValue('1.250.000');
  });
});
