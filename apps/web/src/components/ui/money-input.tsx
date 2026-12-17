import { forwardRef } from 'react';
import type { InputHTMLAttributes } from 'react';
import { formatMoneyValue, parseMoneyInput } from '@/lib/numeric-input';
import { NumericTextInput } from './numeric-text-input';

export interface MoneyInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode'
  > {
  /** Nilai kanonik: '1250000' atau '1250000.5'; string kosong berarti belum diisi. */
  value: string;
  onValueChange: (canonical: string) => void;
  maxFractionDigits?: 0 | 2;
}

export const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(function MoneyInput(
  { value, onValueChange, maxFractionDigits = 2, ...rest },
  ref,
) {
  return (
    <NumericTextInput
      {...rest}
      ref={ref}
      inputMode={maxFractionDigits === 0 ? 'numeric' : 'decimal'}
      formattedValue={formatMoneyValue(value)}
      canonicalValue={value}
      parse={(raw) => parseMoneyInput(raw, { maxFractionDigits })}
      onCanonicalChange={onValueChange}
    />
  );
});
