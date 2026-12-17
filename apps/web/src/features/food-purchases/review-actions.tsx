import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api-client';
import dashboard from '../dashboard/dashboard.module.css';
import { Field, Modal } from '../dashboard/shared';
import { fieldAttributes } from '../dashboard/form-utils';
import styles from './food-purchases.module.css';
import { foodStatusInputSchema } from './schema';
import type { FoodPurchaseDetail } from './schema';
import { useFoodPurchaseMutations } from './use-food-purchases';

type Action = 'approved' | 'rejected' | 'completed';
const copy: Record<
  Action,
  {
    button: string;
    title: string;
    confirm: string;
    description: (agenda: string) => string;
    success: string;
  }
> = {
  approved: {
    button: 'Setujui',
    title: 'Setujui pengajuan',
    confirm: 'Setujui pengajuan',
    description: (agenda) =>
      `Setujui pengajuan ${agenda}? Pengaju dapat melanjutkan ke tahap penutupan.`,
    success: 'Pengajuan disetujui.',
  },
  rejected: {
    button: 'Tolak',
    title: 'Tolak pengajuan',
    confirm: 'Tolak pengajuan',
    description: (agenda) =>
      `Tolak pengajuan ${agenda}? Tuliskan alasan agar Pengaju dapat memperbaikinya.`,
    success: 'Pengajuan ditolak.',
  },
  completed: {
    button: 'Selesaikan',
    title: 'Selesaikan pengajuan',
    confirm: 'Selesaikan pengajuan',
    description: (agenda) =>
      `Tandai pengajuan ${agenda} selesai? Tindakan ini tidak dapat diurungkan.`,
    success: 'Pengajuan diselesaikan.',
  },
};

function ReviewDialog({
  action,
  detail,
  onClose,
}: {
  action: Action;
  detail: FoodPurchaseDetail;
  onClose: () => void;
}) {
  const { changeStatus } = useFoodPurchaseMutations();
  const text =
    action === 'approved' ? copy.approved : action === 'rejected' ? copy.rejected : copy.completed;
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  async function confirm() {
    if (lock.current) return;
    const parsed = foodStatusInputSchema.safeParse({
      status: action,
      reason,
      revision: detail.revision,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Data tidak valid.');
      return;
    }
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await changeStatus.mutateAsync({ id: detail.id, change: parsed.data });
      toast.success(text.success);
      onClose();
    } catch (cause) {
      setError(
        cause instanceof ApiError && cause.status === 409
          ? 'Data sudah berubah. Tutup dialog ini, muat ulang halaman, lalu coba lagi.'
          : cause instanceof Error
            ? cause.message
            : 'Tindakan gagal. Silakan coba lagi.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <Modal
      title={text.title}
      onClose={() => {
        if (!lock.current) onClose();
      }}
    >
      <p className={dashboard.dialogDescription}>{text.description(detail.agenda)}</p>
      {action === 'rejected' && (
        <Field id="food-reject-reason" label="Alasan penolakan">
          <textarea
            {...fieldAttributes('food-reject-reason', error || undefined)}
            value={reason}
            maxLength={500}
            onInput={(event) => {
              setReason(event.currentTarget.value);
              setError('');
            }}
          />
        </Field>
      )}
      {error && (
        <p className={dashboard.formError} role="alert">
          {error}
        </p>
      )}
      <div className={dashboard.dialogActions}>
        <button
          type="button"
          className={dashboard.secondaryButton}
          data-initial-focus
          disabled={busy}
          onClick={onClose}
        >
          Kembali
        </button>
        <button
          type="button"
          className={action === 'rejected' ? dashboard.dangerButton : dashboard.primaryButton}
          disabled={busy}
          aria-busy={busy}
          onClick={() => void confirm()}
        >
          {busy ? 'Memproses…' : text.confirm}
        </button>
      </div>
    </Modal>
  );
}

export function ReviewActions({ detail }: { detail: FoodPurchaseDetail }) {
  const [action, setAction] = useState<Action | null>(null);
  const closingReady = Boolean(detail.invoiceUrl) && detail.documentation !== null;
  const incompleteId = 'food-complete-blocked';
  if (detail.status !== 'pending_review' && detail.status !== 'approved') return null;
  return (
    <>
      {detail.status === 'pending_review' ? (
        <>
          <button
            type="button"
            className={dashboard.primaryButton}
            onClick={() => setAction('approved')}
          >
            {copy.approved.button}
          </button>
          <button
            type="button"
            className={dashboard.secondaryButton}
            onClick={() => setAction('rejected')}
          >
            {copy.rejected.button}
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            className={dashboard.primaryButton}
            disabled={!closingReady}
            aria-describedby={closingReady ? undefined : incompleteId}
            onClick={() => setAction('completed')}
          >
            {copy.completed.button}
          </button>
          {!closingReady && (
            <p id={incompleteId} className={styles.reviewReason}>
              Link invoice dan dokumentasi belum lengkap.
            </p>
          )}
        </>
      )}
      {action && <ReviewDialog action={action} detail={detail} onClose={() => setAction(null)} />}
    </>
  );
}
