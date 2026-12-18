import type { Ref } from 'react';
import { cn } from '@/lib/utils';
import { completeTime, formatTimeTyping, VALID_TIME } from './time-format';

/** Input jam ketik langsung (HH:mm) tanpa dropdown; nilai disimpan sebagai teks `HH:mm`. */
export function TimeInput({
  id,
  value,
  onValueChange,
  onBlur,
  invalid,
  describedBy,
  inputRef,
  ariaLabel,
  className,
  onComplete,
  onBackspaceEmpty,
}: {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  onBlur?: () => void;
  invalid?: boolean;
  describedBy?: string | undefined;
  inputRef?: Ref<HTMLInputElement>;
  ariaLabel: string;
  className?: string | undefined;
  /** Dipanggil saat pengguna selesai mengetik jam yang valid (mis. untuk pindah ke kolom berikutnya). */
  onComplete?: () => void;
  /** Dipanggil saat Backspace ditekan pada kolom kosong (mis. kembali ke kolom sebelumnya). */
  onBackspaceEmpty?: () => void;
}) {
  return (
    <input
      id={id}
      ref={inputRef}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder="00:00"
      maxLength={5}
      aria-label={ariaLabel}
      aria-invalid={invalid}
      aria-describedby={describedBy}
      value={value}
      className={cn('tabular-nums', className)}
      onFocus={(event) => event.currentTarget.select()}
      onKeyDown={(event) => {
        if (event.key === 'Backspace' && value === '') {
          event.preventDefault();
          onBackspaceEmpty?.();
        }
      }}
      onInput={(event) => {
        const next = formatTimeTyping(event.currentTarget.value);
        onValueChange(next);
        // Pindah hanya saat mengetik (bukan menghapus) dan jam sudah lengkap serta valid.
        const { inputType } = event.nativeEvent as Partial<InputEvent>;
        const typing = inputType?.startsWith('insert') ?? false;
        if (typing && VALID_TIME.test(next)) onComplete?.();
      }}
      onBlur={(event) => {
        // Baca isi input, bukan prop `value`: onComplete memindahkan fokus di dalam onInput,
        // sebelum render ulang, sehingga prop masih nilai sebelum ketikan terakhir.
        onValueChange(completeTime(formatTimeTyping(event.currentTarget.value)));
        onBlur?.();
      }}
    />
  );
}
