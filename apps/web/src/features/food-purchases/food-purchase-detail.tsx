import { Fragment, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api-client';
import dashboard from '../dashboard/dashboard.module.css';
import { useRecordNavigation } from '../dashboard/record-navigation';
import { RecordCard, RecordPage } from '../dashboard/record-page';
import { ConfirmDialog } from '../dashboard/shared';
import { formatMoney, formatDate } from '../demo/model';
import { useDemo } from '../demo/use-demo';
import { ClosingCard } from './closing-card';
import styles from './food-purchases.module.css';
import { FoodStatusBadge } from './food-status-badge';
import {
  canCancelFood,
  categoryLabel,
  formatDateTime,
  foodPaymentLabels,
  foodStatusLabel,
  projectNames,
} from './labels';
import { ReviewActions } from './review-actions';
import type { FoodPurchaseDetail } from './schema';
import { useFoodPurchase, useFoodPurchaseMutations } from './use-food-purchases';

const MISSING = 'Belum dilengkapi';

function Definitions({ rows }: { rows: ReadonlyArray<readonly [string, React.ReactNode]> }) {
  return (
    <dl className={styles.definitions}>
      {rows.map(([label, value]) => (
        <Fragment key={label}>
          <dt>{label}</dt>
          <dd>{value || MISSING}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <RecordPage title={title} back="/food-purchases" section="Pembelian Makanan">
      <RecordCard title={title}>{children}</RecordCard>
    </RecordPage>
  );
}

function DetailBody({ detail }: { detail: FoodPurchaseDetail }) {
  const { user } = useDemo();
  const { back, link } = useRecordNavigation('/food-purchases');
  const { cancel } = useFoodPurchaseMutations();
  const query = useFoodPurchase(detail.id);
  const [cancelling, setCancelling] = useState(false);
  const isAdmin = user?.role === 'admin';
  const pending = canCancelFood(detail.status);

  const actions = isAdmin ? undefined : pending ? (
    <div className={styles.headerActions}>
      <Link className={dashboard.secondaryButton} to={link(`/food-purchases/${detail.id}/edit`)}>
        Edit
      </Link>
      <button type="button" className={dashboard.dangerButton} onClick={() => setCancelling(true)}>
        Batalkan pengajuan
      </button>
    </div>
  ) : (
    <p className={styles.statusNote}>
      Pengajuan ini tidak dapat diedit atau dibatalkan karena sudah diproses.
    </p>
  );

  return (
    <RecordPage
      title={detail.agenda}
      section="Pembelian Makanan"
      back={back}
      actions={actions}
      aside={
        <>
          <RecordCard title="Status">
            <FoodStatusBadge status={detail.status} />
            {detail.rejectionReason && (
              <p className={styles.reviewReason}>Alasan penolakan: {detail.rejectionReason}</p>
            )}
            <details className={dashboard.history} open>
              <summary>Riwayat status</summary>
              <ol>
                {detail.history.toReversed().map((change, index) => (
                  <li key={`${change.at}-${String(index)}`}>
                    <strong>{foodStatusLabel(change.status)}</strong>
                    <span>
                      {change.actorName} · {formatDateTime(change.at)}
                    </span>
                    {change.reason && <p>{change.reason}</p>}
                  </li>
                ))}
              </ol>
            </details>
          </RecordCard>
          {isAdmin && (
            <RecordCard title="Tinjauan">
              <ReviewActions detail={detail} />
              {detail.status !== 'pending_review' && detail.status !== 'approved' && (
                <p className={styles.statusNote}>Tidak ada tindakan yang tersedia.</p>
              )}
            </RecordCard>
          )}
        </>
      }
    >
      <RecordCard title="Kegiatan">
        <Definitions
          rows={[
            ['Jenis pengajuan', categoryLabel(detail)],
            ['Agenda', detail.agenda],
            [
              'Waktu',
              `${formatDate(detail.eventDate)} · ${detail.startTime}–${detail.endTime} WIB`,
            ],
            ['Project', projectNames(detail)],
            ['Pengaju', detail.owner.name],
            ['PIC', detail.picName],
            ['Nomor WA', detail.picPhone],
          ]}
        />
      </RecordCard>
      <RecordCard title="Peserta" description={`${detail.participants.length} peserta`}>
        <ol className={styles.numbered}>
          {detail.participants.map((name, index) => (
            <li key={`${name}-${String(index)}`}>{name}</li>
          ))}
        </ol>
      </RecordCard>
      <RecordCard title="Rincian pagu dan pembayaran">
        <Definitions
          rows={[
            [
              `Pagu makan (${String(detail.mealCount)}×)`,
              `${formatMoney(detail.mealTotal)} · ${formatMoney(detail.mealRate)} per orang`,
            ],
            [
              `Snack/minum (${String(detail.snackCount)}×)`,
              `${formatMoney(detail.snackTotal)} · ${formatMoney(detail.snackRate)} per orang`,
            ],
            ['Total pagu', <strong key="total">{formatMoney(detail.grandTotal)}</strong>],
            ['Sistem pembayaran', foodPaymentLabels[detail.paymentMethod]],
            ...(detail.paymentMethod === 'reimburse'
              ? ([
                  ['Bank / e-wallet', detail.bankName],
                  ['Nomor rekening', detail.accountNumber],
                  ['Nama pemilik', detail.accountHolder],
                ] as const)
              : ([['Menu dan tempat', detail.menuDetail]] as const)),
            ['Catatan', detail.notes],
          ]}
        />
      </RecordCard>
      {(detail.status === 'approved' || detail.status === 'completed') && (
        <ClosingCard detail={detail} canEdit={!isAdmin} />
      )}
      {cancelling && (
        <ConfirmDialog
          title="Batalkan pengajuan"
          description={`Batalkan pengajuan ${detail.agenda}? Data tetap tersimpan dengan status Dibatalkan. Tindakan ini tidak dapat diurungkan.`}
          confirmLabel="Batalkan pengajuan"
          onConfirm={async () => {
            try {
              await cancel.mutateAsync({ id: detail.id, revision: detail.revision });
            } catch (error) {
              if (error instanceof ApiError && error.status === 409) await query.refetch();
              throw error;
            }
            toast.success('Pengajuan berhasil dibatalkan.');
          }}
          onClose={() => setCancelling(false)}
        />
      )}
    </RecordPage>
  );
}

export function FoodPurchaseDetailPage() {
  const { foodId } = useParams();
  const query = useFoodPurchase(foodId);
  if (query.isPending) {
    return (
      <Message title="Memuat pengajuan">
        <p role="status">Memuat pengajuan makanan…</p>
      </Message>
    );
  }
  if (query.isError) {
    const missing = query.error instanceof ApiError && query.error.status === 404;
    return (
      <Message title={missing ? 'Pengajuan tidak tersedia' : 'Pengajuan gagal dimuat'}>
        {missing ? (
          <p role="alert">
            Pengajuan tidak ditemukan atau tidak dapat diakses. Kembali ke daftar untuk memilih data
            yang tersedia.
          </p>
        ) : (
          <>
            <p className={dashboard.formError} role="alert">
              Pengajuan gagal dimuat.
            </p>
            <button
              type="button"
              className={dashboard.secondaryButton}
              onClick={() => void query.refetch()}
            >
              Coba lagi
            </button>
          </>
        )}
      </Message>
    );
  }
  return <DetailBody detail={query.data} />;
}
