import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { TableFilters } from './table-filters';
import { attribute } from './table-filter-definitions';
import type { FilterRule } from './table-filtering';

function Harness() {
  const [rules, setRules] = useState<FilterRule[]>([]);
  return (
    <TableFilters
      columns={[attribute<{ name: string }>('name', 'Barang', 'text', (row) => row.name)]}
      rules={rules}
      apply={(rule) => setRules([rule])}
      remove={() => setRules([])}
      clear={() => setRules([])}
    />
  );
}
it('searches attributes, applies a filter, reopens its chip and clears it with keyboard-accessible controls', async () => {
  const user = userEvent.setup();
  render(<Harness />);
  await user.click(screen.getByRole('button', { name: 'Filter tabel' }));
  await user.type(screen.getByLabelText('Cari atribut'), 'barang');
  await user.click(screen.getByRole('button', { name: /^Barang$/ }));
  await user.type(screen.getByLabelText('Nilai'), 'Sensor');
  await user.click(screen.getByRole('button', { name: /^Terapkan$/ }));
  expect(screen.getByRole('button', { name: 'Barang: Mengandung Sensor' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Barang: Mengandung Sensor' }));
  expect(screen.getByLabelText('Nilai')).toHaveValue('Sensor');
  await user.keyboard('{Escape}');
  expect(screen.getByRole('button', { name: 'Filter tabel' })).toHaveFocus();
  await user.click(screen.getByRole('button', { name: 'Hapus filter Barang' }));
  expect(screen.queryByRole('button', { name: 'Hapus semua' })).not.toBeInTheDocument();
});
