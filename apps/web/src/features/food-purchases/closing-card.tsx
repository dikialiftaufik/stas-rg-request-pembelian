import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { DocumentArrowUpIcon } from '@heroicons/react/24/outline';
import { ApiError } from '@/lib/api-client';
import dashboard from '../dashboard/dashboard.module.css';
import { fieldAttributes } from '../dashboard/form-utils';
import { RecordCard } from '../dashboard/record-page';
import { Field } from '../dashboard/shared';
import { fetchFoodDocumentationApi } from './api';
import styles from './food-purchases.module.css';
import { formatDateTime, formatFileSize } from './labels';
import { foodClosingSchema, validatePdfFile } from './schema';
import type { FoodPurchaseDetail } from './schema';
import { useFoodPurchaseMutations } from './use-food-purchases';

const messageOf = (error: unknown) =>
  error instanceof ApiError && error.status === 409
    ? 'Data sudah berubah. Muat ulang halaman untuk melihat versi terbaru.'
    : error instanceof Error
      ? error.message
      : 'Tindakan gagal. Silakan coba lagi.';

export function ClosingCard({ detail, canEdit }: { detail: FoodPurchaseDetail; canEdit: boolean }) {
  const { saveInvoiceLink, uploadDocumentation } = useFoodPurchaseMutations();
  const [saved, setSaved] = useState(false);
  const [fileError, setFileError] = useState('');
  const [openError, setOpenError] = useState('');
  const editable = canEdit && ['pending_review', 'approved'].includes(detail.status);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<{ invoiceUrl: string }>({
    resolver: zodResolver(foodClosingSchema),
    defaultValues: { invoiceUrl: detail.invoiceUrl },
  });

  const submit = handleSubmit(async ({ invoiceUrl }) => {
    setSaved(false);
    try {
      await saveInvoiceLink.mutateAsync({ id: detail.id, invoiceUrl, revision: detail.revision });
      setSaved(true);
    } catch (error) {
      setError('root', { message: messageOf(error) });
    }
  });

  async function upload(file: File | undefined) {
    if (!file) return;
    const problem = validatePdfFile(file);
    setFileError(problem ?? '');
    if (problem) return;
    try {
      await uploadDocumentation.mutateAsync({ id: detail.id, file });
      toast.success('Dokumentasi berhasil diunggah.');
    } catch (error) {
      setFileError(messageOf(error));
    }
  }

  async function openDocumentation() {
    setOpenError('');
    try {
      const blob = await fetchFoodDocumentationApi(detail.id);
      window.open(URL.createObjectURL(blob), '_blank', 'noopener');
    } catch (error) {
      setOpenError(messageOf(error));
    }
  }

  return (
    <RecordCard
      title="Penutupan"
      description="Link invoice dan dokumentasi (PDF dengan minimal 4 foto) dilampirkan saat mengajukan; ubah di sini bila perlu."
    >
      <div className={styles.formStack}>
        {editable ? (
          <form noValidate autoComplete="off" onSubmit={(event) => void submit(event)}>
            <div className={styles.inlineRow}>
              <Field
                id="food-invoice"
                label="Link invoice"
                error={errors.invoiceUrl?.message}
                hint="Tempel link folder OneDrive atau Google Drive yang berisi invoice."
              >
                <input
                  {...register('invoiceUrl')}
                  {...fieldAttributes('food-invoice', errors.invoiceUrl?.message)}
                  type="url"
                  placeholder="https://"
                />
              </Field>
              <button
                type="submit"
                className={dashboard.secondaryButton}
                disabled={isSubmitting}
                aria-busy={isSubmitting}
              >
                {isSubmitting ? 'Menyimpan…' : 'Simpan link'}
              </button>
            </div>
            {errors.root?.message && (
              <p className={dashboard.formError} role="alert">
                {errors.root.message}
              </p>
            )}
            {saved && (
              <p className={styles.success} role="status">
                Link invoice tersimpan.
              </p>
            )}
          </form>
        ) : (
          <dl className={styles.definitions}>
            <dt>Link invoice</dt>
            <dd>
              {detail.invoiceUrl ? (
                <a
                  className={dashboard.textLink}
                  href={detail.invoiceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {detail.invoiceUrl}
                </a>
              ) : (
                'Belum dilengkapi'
              )}
            </dd>
          </dl>
        )}

        <div>
          {editable && (
            <Field
              id="food-documentation"
              label="Dokumentasi (PDF, maks. 10 MB)"
              error={fileError || undefined}
            >
              <input
                {...fieldAttributes('food-documentation', fileError || undefined)}
                type="file"
                accept="application/pdf"
                disabled={uploadDocumentation.isPending}
                onInput={(event) => {
                  void upload(event.currentTarget.files?.[0]);
                  event.currentTarget.value = '';
                }}
              />
            </Field>
          )}
          <div className={styles.fileRow}>
            {detail.documentation ? (
              <>
                <DocumentArrowUpIcon width={20} height={20} aria-hidden="true" />
                <span>{detail.documentation.fileName}</span>
                <small className={styles.subline}>
                  {formatFileSize(detail.documentation.size)} · diunggah{' '}
                  {formatDateTime(detail.documentation.uploadedAt)}
                </small>
                <button
                  type="button"
                  className={dashboard.textLink}
                  onClick={() => void openDocumentation()}
                >
                  Buka dokumentasi
                </button>
              </>
            ) : (
              !editable && <span>Dokumentasi belum dilengkapi</span>
            )}
          </div>
          {openError && (
            <p className={dashboard.formError} role="alert">
              {openError}
            </p>
          )}
        </div>
      </div>
    </RecordCard>
  );
}
