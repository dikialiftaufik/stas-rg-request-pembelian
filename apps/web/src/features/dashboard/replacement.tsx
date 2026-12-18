import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { FieldGroup } from '@/components/ui/field';
import { MoneyInput } from '@/components/ui/money-input';
import { useDemo } from '../demo/use-demo';
import { scopedRequests, syncSingleRequestFromServer } from '../demo/store';
import {
  openReplacementCase,
  replacementTaskForActor,
  isPurchaseBlocked,
} from '../demo/purchase-policy';
import {
  fetchRequestByIdApi,
  proposeReplacementApi,
  respondReplacementApi,
  requestReplacementCaseApi,
} from '../requests/api';
import { replacementInputSchema, formatMoney, formatDate, requestTotal } from '../demo/model';
import type { DemoRequest } from '../demo/model';
import { RecordCard, RecordPage, UnavailablePage } from './record-page';
import { useRecordNavigation, useUnsavedChanges, recordDestination } from './record-navigation';
import { Field } from './shared';
import styles from './dashboard.module.css';

const taskLabels = new Map([
  ['request', 'Barang tidak tersedia / Minta link baru'],
  ['propose', 'Ajukan link baru'],
  ['review', 'Tinjau link pengganti'],
]);
export function ReplacementBranch({
  request,
  allowActions = true,
}: {
  request: DemoRequest;
  allowActions?: boolean;
}) {
  const { user } = useDemo();
  const { link } = useRecordNavigation('/requests');
  const current = openReplacementCase(request);
  const task = replacementTaskForActor(request, user);
  const blocked = isPurchaseBlocked(request);
  return (
    <section
      className={styles.replacementBranch}
      aria-label="Penawaran pengganti"
      data-pending={blocked}
    >
      <h3>Link pengganti</h3>
      <p>
        {current?.status === 'awaiting_link'
          ? 'Pengaju perlu mengirim link baru. Pembelian dijeda.'
          : current?.status === 'awaiting_review'
            ? 'Link pengganti menunggu tinjauan. Pembelian dijeda.'
            : blocked
              ? 'Tuntaskan penawaran sebelumnya untuk melanjutkan pembelian.'
              : 'Jika barang tidak tersedia, Admin meminta Pengaju mengajukan link baru.'}
      </p>
      {current && <p>Alasan: {current.reason}</p>}
      {allowActions && task && (
        <Link
          className={styles.secondaryButton}
          to={link('/requests/' + request.id + '/replacement')}
        >
          {taskLabels.get(task)!}
        </Link>
      )}
      {!!request.replacements.length && (
        <details className={styles.history}>
          <summary>Riwayat penawaran pengganti ({request.replacements.length})</summary>
          <ol>
            {request.replacements.toReversed().map((proposal) => (
              <li key={proposal.id}>
                <strong>
                  {proposal.status === 'pending'
                    ? 'Menunggu tinjauan'
                    : proposal.status === 'accepted'
                      ? 'Disetujui'
                      : 'Perlu perbaikan'}{' '}
                  · {formatDate(proposal.createdAt)}
                </strong>
                <span>
                  Diajukan {proposal.proposedByRole === 'pengaju' ? 'Pengaju' : 'Admin (alur lama)'}
                </span>
                <a className={styles.textLink} href={proposal.url} target="_blank" rel="noreferrer">
                  Buka link pengganti
                </a>
                <span>
                  {formatMoney(proposal.previousUnitPrice)} → {formatMoney(proposal.unitPrice)} per{' '}
                  {request.unit}
                </span>
                <p>{proposal.reason}</p>
                {proposal.response && <p>Tanggapan: {proposal.response}</p>}
              </li>
            ))}
          </ol>
        </details>
      )}
      {!!request.replacementCases?.length && (
        <details className={styles.history}>
          <summary>Riwayat permintaan link</summary>
          <ol>
            {request.replacementCases.toReversed().map((entry) => (
              <li key={entry.id}>
                <strong>{formatDate(entry.requestedAt)}</strong>
                <p>{entry.reason}</p>
                <span>
                  {entry.status === 'resolved'
                    ? 'Selesai'
                    : entry.status === 'cancelled'
                      ? 'Dibatalkan'
                      : entry.status === 'awaiting_link'
                        ? 'Menunggu link'
                        : 'Menunggu tinjauan'}
                </span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
export function ReplacementPage() {
  const { data, user } = useDemo();
  const { requestId } = useParams();
  const { back } = useRecordNavigation('/requests');
  const query = useQuery({
    queryKey: ['requests', 'detail', requestId],
    queryFn: () => fetchRequestByIdApi(requestId ?? ''),
    enabled: !!user && !!requestId,
  });
  useEffect(() => {
    if (query.data) syncSingleRequestFromServer(query.data);
  }, [query.data]);
  const request =
    query.data ??
    (user ? scopedRequests(data, user).find((row) => row.id === requestId) : undefined);
  if (query.isLoading && !request) return <p role="status">Memuat link pengganti…</p>;
  if (!request || !user) return <UnavailablePage back={back} />;
  return <ReplacementEditor key={request.id + ':' + request.revision} request={request} />;
}
function ReplacementEditor({ request }: { request: DemoRequest }) {
  const { user } = useDemo();
  const client = useQueryClient();
  const navigate = useNavigate();
  const { back } = useRecordNavigation('/requests/' + request.id);
  const task = replacementTaskForActor(request, user);
  const current = openReplacementCase(request);
  const proposal = request.replacements.at(-1);
  const [url, setUrl] = useState(request.url);
  const [price, setPrice] = useState(request.unitPrice);
  const [reason, setReason] = useState('');
  const [response, setResponse] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { guard, markSaved } = useUnsavedChanges(
    url !== request.url || price !== request.unitPrice || !!reason || !!response || confirmed,
    saving,
  );
  async function perform(decision?: 'accepted' | 'rejected') {
    if (saving) return;
    setError('');
    if ((task === 'request' && !reason.trim()) || (decision === 'rejected' && !response.trim())) {
      setError('Jelaskan alasan terlebih dahulu.');
      return;
    }
    if (task === 'request' && request.status === 'ordered' && !confirmed) {
      setError('Konfirmasi bahwa pesanan awal tidak dapat dipenuhi.');
      return;
    }
    const values = replacementInputSchema.safeParse({ url, unitPrice: price, reason });
    if (task === 'propose' && !values.success) {
      setError(values.error.issues[0]?.message ?? 'Periksa link dan harga.');
      return;
    }
    setSaving(true);
    try {
      let updated: DemoRequest;
      if (task === 'request')
        updated = await requestReplacementCaseApi(request.id, {
          reason: reason.trim(),
          expectedRevision: request.revision,
          confirmOriginalOrderUnavailable: confirmed,
        });
      else if (task === 'propose' && current && values.success)
        updated = await proposeReplacementApi(request.id, {
          ...values.data,
          caseId: current.id,
          expectedRevision: request.revision,
        });
      else if (task === 'review' && proposal && decision)
        updated = await respondReplacementApi(request.id, proposal.id, {
          decision,
          response,
          expectedRevision: request.revision,
        });
      else throw new Error('Tugas ini tidak lagi tersedia. Muat ulang halaman.');
      syncSingleRequestFromServer(updated);
      await Promise.all([
        client.invalidateQueries({ queryKey: ['requests'] }),
        client.invalidateQueries({ queryKey: ['research-types'] }),
        client.invalidateQueries({ queryKey: ['purchase-summary'] }),
      ]);
      markSaved();
      toast.success(
        task === 'propose'
          ? 'Link baru dikirim untuk ditinjau Admin.'
          : task === 'request'
            ? 'Permintaan link baru dikirim kepada Pengaju.'
            : decision === 'accepted'
              ? 'Link disetujui. Pembelian dapat dilanjutkan.'
              : 'Permintaan perbaikan dikirim.',
      );
      void navigate(recordDestination('/requests/' + request.id, back), { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Perubahan gagal disimpan. Coba lagi.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <RecordPage
      title="Link pengganti"
      back={back}
      aside={
        <RecordCard title="Barang tetap">
          <p>{request.item}</p>
          <p>
            {request.quantity} {request.unit}
          </p>
          <p>Nilai saat ini: {formatMoney(requestTotal(request))}</p>
          <p className={styles.hint}>
            Nama, jumlah, satuan, dan sumber RAB tetap. Link dan harga baru diterapkan setelah
            review.
          </p>
        </RecordCard>
      }
    >
      <RecordCard title={task ? taskLabels.get(task)! : 'Informasi link pengganti'}>
        {task === 'request' && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void perform();
            }}
          >
            <FieldGroup>
              <Field id="unavailable-reason" label="Alasan barang tidak tersedia">
                <textarea
                  id="unavailable-reason"
                  value={reason}
                  onInput={(e) => setReason(e.currentTarget.value)}
                  maxLength={2000}
                  required
                />
              </Field>
              {request.status === 'ordered' && (
                <label htmlFor="confirm-original-order">
                  <input
                    id="confirm-original-order"
                    type="checkbox"
                    checked={confirmed}
                    onInput={(e) => setConfirmed(e.currentTarget.checked)}
                    required
                  />{' '}
                  Pesanan awal tidak dapat dipenuhi dan tidak akan menimbulkan pemesanan ganda.
                </label>
              )}
              {error && (
                <p className={styles.formError} role="alert">
                  {error}
                </p>
              )}
              <button className={styles.primaryButton} disabled={saving} aria-busy={saving}>
                {saving ? 'Mengirim…' : 'Minta link baru dari Pengaju'}
              </button>
            </FieldGroup>
          </form>
        )}
        {task === 'propose' && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void perform();
            }}
          >
            <FieldGroup>
              <p>Alasan Admin: {current?.reason}</p>
              {proposal?.status === 'rejected' && (
                <p>Perbaikan yang diminta: {proposal.response}</p>
              )}
              <Field id="replacement-url" label="Tautan pengganti">
                <input
                  id="replacement-url"
                  type="url"
                  value={url}
                  onInput={(e) => setUrl(e.currentTarget.value)}
                  required
                />
              </Field>
              <Field id="replacement-price" label="Harga satuan pengganti (Rp)">
                <MoneyInput
                  id="replacement-price"
                  value={price}
                  onValueChange={setPrice}
                  placeholder="Contoh: 1.250.000"
                  required
                />
              </Field>
              <Field id="replacement-reason" label="Alasan penggantian">
                <textarea
                  id="replacement-reason"
                  value={reason}
                  onInput={(e) => setReason(e.currentTarget.value)}
                  maxLength={2000}
                  required
                />
              </Field>
              {error && (
                <p className={styles.formError} role="alert">
                  {error}
                </p>
              )}
              <button className={styles.primaryButton} disabled={saving} aria-busy={saving}>
                {saving ? 'Mengirim…' : 'Kirim link untuk ditinjau Admin'}
              </button>
            </FieldGroup>
          </form>
        )}
        {task === 'review' && proposal && (
          <FieldGroup>
            <p>
              {proposal.proposedByRole === 'pengaju'
                ? 'Link diajukan Pengaju.'
                : 'Penawaran Admin dari alur lama; ditinjau Pengaju pemilik.'}
            </p>
            <div className={styles.offerComparison}>
              <section>
                <h3>Penawaran sebelumnya</h3>
                <p>
                  {formatMoney(proposal.previousUnitPrice)} per {request.unit}
                </p>
                <p>
                  Total:{' '}
                  {formatMoney(
                    requestTotal({
                      quantity: request.quantity,
                      unitPrice: proposal.previousUnitPrice,
                    }),
                  )}
                </p>
                {proposal.previousUrl && (
                  <a
                    href={proposal.previousUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.textLink}
                  >
                    Buka link sebelumnya
                  </a>
                )}
              </section>
              <section>
                <h3>Link pengganti</h3>
                <p>
                  {formatMoney(proposal.unitPrice)} per {request.unit}
                </p>
                <p>
                  Total:{' '}
                  {formatMoney(
                    requestTotal({ quantity: request.quantity, unitPrice: proposal.unitPrice }),
                  )}
                </p>
                <a href={proposal.url} target="_blank" rel="noreferrer" className={styles.textLink}>
                  Buka link pengganti
                </a>
              </section>
            </div>
            <p>Alasan: {proposal.reason}</p>
            <p>
              Selisih total:{' '}
              {formatMoney(
                requestTotal({ quantity: request.quantity, unitPrice: proposal.unitPrice }).minus(
                  requestTotal({
                    quantity: request.quantity,
                    unitPrice: proposal.previousUnitPrice,
                  }),
                ),
              )}
            </p>
            <Field
              id="replacement-response"
              label="Alasan meminta perbaikan (wajib jika tidak setuju)"
            >
              <textarea
                id="replacement-response"
                value={response}
                onInput={(e) => setResponse(e.currentTarget.value)}
                maxLength={2000}
              />
            </Field>
            {error && (
              <p className={styles.formError} role="alert">
                {error}
              </p>
            )}
            <div className={styles.dialogActions}>
              <button
                className={styles.secondaryButton}
                disabled={saving}
                onClick={() => void perform('rejected')}
              >
                Minta perbaikan
              </button>
              <button
                className={styles.primaryButton}
                disabled={saving}
                onClick={() => void perform('accepted')}
              >
                {saving ? 'Menyimpan…' : 'Setujui link baru'}
              </button>
            </div>
          </FieldGroup>
        )}
        {!task && (
          <p>
            {isPurchaseBlocked(request)
              ? 'Pembelian dijeda; menunggu tindakan pihak terkait.'
              : 'Tidak ada tindakan penggantian yang diperlukan.'}
          </p>
        )}
      </RecordCard>
      <RecordCard title="Posisi proses">
        <ReplacementBranch request={request} allowActions={false} />
      </RecordCard>
      {guard}
    </RecordPage>
  );
}
