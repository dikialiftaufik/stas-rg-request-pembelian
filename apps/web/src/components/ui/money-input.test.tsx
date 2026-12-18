import { useState } from 'react';
import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { IntegerInput } from './integer-input';
import { MoneyInput } from './money-input';

function MoneyHarness({
  initial = '',
  onValue = () => undefined,
  maxFractionDigits,
}: {
  initial?: string;
  onValue?: (value: string) => void;
  maxFractionDigits?: 0 | 2;
}) {
  const [value, setValue] = useState(initial);
  return (
    <MoneyInput
      aria-label="Harga"
      value={value}
      {...(maxFractionDigits === undefined ? {} : { maxFractionDigits })}
      onValueChange={(next) => {
        setValue(next);
        onValue(next);
      }}
    />
  );
}

function IntegerHarness({ onValue }: { onValue: (value: number | null) => void }) {
  const [value, setValue] = useState<number | null>(null);
  return (
    <IntegerInput
      aria-label="Jumlah"
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onValue(next);
      }}
    />
  );
}

describe('MoneyInput', () => {
  it('menampilkan pemisah ribuan saat mengetik dan mengirim nilai kanonik', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<MoneyHarness onValue={onChange} />);
    const input = screen.getByLabelText('Harga');
    await user.type(input, '1000000');
    expect(input).toHaveValue('1.000.000');
    expect(onChange).toHaveBeenLastCalledWith('1000000');
  });

  it('memilih seluruh isi saat fokus dengan nilai 0 sehingga ketikan pertama menggantikannya', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<MoneyHarness initial="0" onValue={onChange} />);
    const input = screen.getByLabelText<HTMLInputElement>('Harga');
    await user.tab();
    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe(1);
    await user.keyboard('5');
    expect(input).toHaveValue('5');
    expect(onChange).toHaveBeenLastCalledWith('5');
  });

  it('membersihkan tempelan berformat Rp', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<MoneyHarness onValue={onChange} />);
    await user.click(screen.getByLabelText('Harga'));
    await user.paste('Rp 1.250.000');
    expect(screen.getByLabelText('Harga')).toHaveValue('1.250.000');
    expect(onChange).toHaveBeenLastCalledWith('1250000');
  });

  it('menampilkan nilai server berformat tanpa memanggil onValueChange', () => {
    const onChange = vi.fn();
    render(<MoneyHarness initial="1250000.00" onValue={onChange} />);
    expect(screen.getByLabelText('Harga')).toHaveValue('1.250.000');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('menjaga kursor setelah digit yang sama saat menyisipkan di tengah angka', async () => {
    const user = userEvent.setup();
    render(<MoneyHarness initial="1250000" />);
    const input = screen.getByLabelText<HTMLInputElement>('Harga');
    await user.type(input, '9', { initialSelectionStart: 3, initialSelectionEnd: 3 });
    expect(input).toHaveValue('12.950.000');
    expect(input.selectionStart).toBe(4);
  });

  it('Backspace tepat setelah titik pemisah menghapus digit di kirinya', async () => {
    const user = userEvent.setup();
    render(<MoneyHarness initial="1250000" />);
    const input = screen.getByLabelText<HTMLInputElement>('Harga');
    input.focus();
    input.setSelectionRange(2, 2);
    await user.keyboard('{Backspace}');
    expect(input).toHaveValue('250.000');
  });

  it('meneruskan ref ke elemen input dan memakai type text', () => {
    const ref = createRef<HTMLInputElement>();
    render(<MoneyInput ref={ref} aria-label="Harga" value="" onValueChange={() => undefined} />);
    expect(ref.current).toBe(screen.getByLabelText('Harga'));
    expect(ref.current).toHaveAttribute('type', 'text');
  });

  it('memakai inputMode decimal secara default dan numeric tanpa desimal', () => {
    const { rerender } = render(<MoneyHarness />);
    expect(screen.getByLabelText('Harga')).toHaveAttribute('inputmode', 'decimal');
    rerender(<MoneyHarness maxFractionDigits={0} />);
    expect(screen.getByLabelText('Harga')).toHaveAttribute('inputmode', 'numeric');
  });
});

describe('IntegerInput', () => {
  it('menolak e, minus, dan plus', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<IntegerHarness onValue={onChange} />);
    const input = screen.getByLabelText('Jumlah');
    await user.type(input, '1e-+2');
    expect(input).toHaveValue('12');
    expect(onChange).toHaveBeenLastCalledWith(12);
  });

  it('mengirim null saat dikosongkan dan membuang nol di depan', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<IntegerHarness onValue={onChange} />);
    const input = screen.getByLabelText('Jumlah');
    await user.type(input, '007');
    expect(input).toHaveValue('7');
    await user.clear(input);
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('memakai type text dan inputMode numeric', () => {
    render(<IntegerHarness onValue={() => undefined} />);
    const input = screen.getByLabelText('Jumlah');
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveAttribute('inputmode', 'numeric');
  });
});
