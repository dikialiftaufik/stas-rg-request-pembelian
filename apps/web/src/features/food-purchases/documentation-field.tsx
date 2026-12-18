import type { Ref } from 'react';
import { DocumentArrowUpIcon, XMarkIcon } from '@heroicons/react/24/outline';
import dashboard from '../dashboard/dashboard.module.css';
import { formatFileSize } from './labels';
import styles from './food-purchases.module.css';

// Pilihan berkas PDF dokumentasi: input file asli (aksesibel lewat keyboard) + ringkasan berkas terpilih.
export function DocumentationField({
  file,
  existingName,
  error,
  onFile,
  inputRef,
}: {
  file: File | null;
  existingName?: string | undefined;
  error?: string | undefined;
  onFile: (file: File | null) => void;
  inputRef?: Ref<HTMLInputElement>;
}) {
  return (
    <div>
      <label htmlFor="food-documentation" className={styles.fieldLabel}>
        Dokumentasi (PDF)
      </label>
      <input
        id="food-documentation"
        ref={inputRef}
        type="file"
        accept="application/pdf"
        aria-invalid={Boolean(error)}
        aria-describedby={`food-documentation-hint${error ? ' food-documentation-error' : ''}`}
        className={styles.fileInput}
        onInput={(event) => {
          onFile(event.currentTarget.files?.[0] ?? null);
        }}
      />
      <p id="food-documentation-hint" className={dashboard.hint}>
        PDF berisi minimal 4 foto kegiatan, maksimal 10 MB.
        {existingName && !file
          ? ` Berkas saat ini: ${existingName}. Pilih berkas baru untuk menggantinya.`
          : ''}
      </p>
      {file && (
        <p className={styles.selectedFile}>
          <DocumentArrowUpIcon width={20} height={20} aria-hidden="true" />
          <span>{file.name}</span>
          <small className={styles.subline}>{formatFileSize(file.size)}</small>
          <button
            type="button"
            className={dashboard.iconButton}
            aria-label="Hapus berkas dokumentasi"
            onClick={() => {
              onFile(null);
              const input = document.getElementById(
                'food-documentation',
              ) as HTMLInputElement | null;
              if (input) input.value = '';
            }}
          >
            <XMarkIcon aria-hidden="true" />
          </button>
        </p>
      )}
      {error && (
        <p id="food-documentation-error" className={dashboard.formError} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
