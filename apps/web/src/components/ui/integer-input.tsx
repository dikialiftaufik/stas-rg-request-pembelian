import { forwardRef } from 'react';
import type { InputHTMLAttributes } from 'react';
import { parseIntegerInput } from '@/lib/numeric-input';
import { NumericTextInput } from './numeric-text-input';

export interface IntegerInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode'
  > {
  /** null berarti kosong (bukan 0). */
  value: number | null;
  onValueChange: (value: number | null) => void;
  maxDigits?: number;
}

export const IntegerInput = forwardRef<HTMLInputElement, IntegerInputProps>(function IntegerInput(
  { value, onValueChange, maxDigits = 9, ...rest },
  ref,
) {
  const text = value === null || Number.isNaN(value) ? '' : String(value);
  return (
    <NumericTextInput
      {...rest}
      ref={ref}
      inputMode="numeric"
      formattedValue={text}
      canonicalValue={text}
      parse={(raw) => {
        const parsed = parseIntegerInput(raw, maxDigits);
        return { canonical: parsed.display, display: parsed.display };
      }}
      onCanonicalChange={(canonical) => onValueChange(canonical === '' ? null : Number(canonical))}
    />
  );
});
