import { forwardRef, useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { FocusEvent, InputHTMLAttributes, KeyboardEvent, MouseEvent, FormEvent } from 'react';
import { caretAfterFormat } from '@/lib/numeric-input';

// Inti bersama untuk MoneyInput dan IntegerInput: input teks (bukan type=number) yang
// memformat tampilannya sendiri, menjaga kursor, dan hanya melaporkan nilai kanonik.
export interface NumericTextInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode'
> {
  inputMode: 'numeric' | 'decimal';
  /** Tampilan untuk nilai saat ini, dipakai ketika nilai berubah dari luar. */
  formattedValue: string;
  /** Nilai kanonik saat ini milik pemanggil. */
  canonicalValue: string;
  parse: (raw: string) => { canonical: string; display: string };
  onCanonicalChange: (canonical: string) => void;
}

export const NumericTextInput = forwardRef<HTMLInputElement, NumericTextInputProps>(
  function NumericTextInput(
    {
      inputMode,
      formattedValue,
      canonicalValue,
      parse,
      onCanonicalChange,
      onFocus,
      onMouseUp,
      onKeyDown,
      ...rest
    },
    forwardedRef,
  ) {
    const [display, setDisplay] = useState(formattedValue);
    const [synced, setSynced] = useState(canonicalValue);
    const [caret, setCaret] = useState<{ position: number } | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const selectOnMouseUp = useRef(false);

    // Nilai berubah dari luar (reset, muat data): tampilan ikut, kecuali perubahan itu berasal dari ketikan.
    if (synced !== canonicalValue) {
      setSynced(canonicalValue);
      if (parse(display).canonical !== canonicalValue) setDisplay(formattedValue);
    }

    useLayoutEffect(() => {
      if (caret && inputRef.current) {
        inputRef.current.setSelectionRange(caret.position, caret.position);
      }
    }, [caret]);

    const setRefs = useCallback(
      (node: HTMLInputElement | null) => {
        inputRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );

    function apply(raw: string, caretBefore: number) {
      const parsed = parse(raw);
      setDisplay(parsed.display);
      setCaret({ position: caretAfterFormat(raw, caretBefore, parsed.display) });
      if (parsed.canonical !== canonicalValue) onCanonicalChange(parsed.canonical);
    }

    function handleChange(event: FormEvent<HTMLInputElement>) {
      const target = event.currentTarget;
      apply(target.value, target.selectionStart ?? target.value.length);
    }

    function handleFocus(event: FocusEvent<HTMLInputElement>) {
      onFocus?.(event);
      // Nilai bawaan 0 terpilih seluruhnya supaya ketikan pertama menggantikannya ("0555" tidak terjadi).
      if (parse(display).canonical === '0') {
        event.currentTarget.select();
        selectOnMouseUp.current = true;
      }
    }

    function handleMouseUp(event: MouseEvent<HTMLInputElement>) {
      onMouseUp?.(event);
      if (selectOnMouseUp.current) {
        event.preventDefault();
        selectOnMouseUp.current = false;
      }
    }

    // Backspace/Delete tepat di titik pemisah menghapus digit di sebelahnya, bukan titiknya (yang muncul lagi).
    function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      const { selectionStart: start, selectionEnd: end } = event.currentTarget;
      if (start === null || start !== end) return;
      if (event.key === 'Backspace' && start > 0 && display.charAt(start - 1) === '.') {
        event.preventDefault();
        apply(
          display.slice(0, Math.max(start - 2, 0)) + display.slice(start),
          Math.max(start - 2, 0),
        );
      } else if (event.key === 'Delete' && display.charAt(start) === '.') {
        event.preventDefault();
        apply(display.slice(0, start) + display.slice(start + 2), start);
      }
    }

    return (
      <input
        {...rest}
        ref={setRefs}
        type="text"
        inputMode={inputMode}
        autoComplete="off"
        value={display}
        onInput={handleChange}
        onFocus={handleFocus}
        onMouseUp={handleMouseUp}
        onKeyDown={handleKeyDown}
      />
    );
  },
);
