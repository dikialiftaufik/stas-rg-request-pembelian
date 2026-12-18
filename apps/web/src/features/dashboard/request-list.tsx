import { TableFilters } from './table-filters';
import { useTableFilters } from './use-table-filters';
import { requestFilterColumns } from './table-filter-definitions';
import {
  canCancelPurchase,
  purchaseKindLabel,
  replacementTaskForActor,
} from '../demo/purchase-policy';
import { readDateRange } from './date-range';
import { PartyHeader } from './party-header';
import { InvoiceCell } from './invoice';
import { SubmissionStatusCell } from './submission-status';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import {
  ArrowDownTrayIcon,
  ArrowRightIcon,
  ArrowUpTrayIcon,
  EyeIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useDemo } from '../demo/use-demo';
import { scopedRequests, removeRequestFromStore, syncSingleRequestFromServer } from '../demo/store';
import { cancelRequestApi, deleteRequestApi, fetchRequestByIdApi } from '../requests/api';
import { requestTotal, formatMoney, formatDate } from '../demo/model';
import { allowedNextStatuses } from '../demo/request-workflow';
import { ConfirmDialog, Pagination, StatusBadge } from './shared';
import { ActionMenu } from './action-menu';
import { SortHeader } from './sort-header';
import { readSort, requestColumns, sortParams, sortRequests } from './table-sorting';
import { downloadRequests } from './export-requests';
import { useRecordNavigation, rememberScroll } from './record-navigation';
import styles from './dashboard.module.css';

type Action = { kind: 'delete' | 'cancel'; id: string };
const columns = [
  ['item', 'Barang'],
  ['kind', 'Jenis'],
  ['quantity', 'Jumlah'],
  ['total', 'Total'],
  ['status', 'Status'],
  ['createdAt', 'Diajukan'],
  ['invoice', 'Invoice'],
  ['invoiceNumber', 'No. invoice'],
  ['invoiceAmount', 'Total invoice'],
  ['invoiceDate', 'Tanggal invoice'],
  ['submissionStatus', 'Status pelaporan'],
] as const;

export function RequestList({ recent = false }: { recent?: boolean }) {
  const { data, user } = useDemo();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const { link } = useRecordNavigation();
  const [action, setAction] = useState<Action | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const tableFilters = useTableFilters(
    recent ? 'recentRequests' : 'requests',
    requestFilterColumns(data),
    recent ? {} : { legacy: { status: 'status', research: 'research' } },
  );
  if (!user) return null;
  const all = scopedRequests(data, user).toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
  const base = tableFilters.filter(all);
  const query = recent ? '' : (params.get('q') ?? '');
  const research = params.get('research') ?? '';
  const sort = readSort(params, requestColumns, 'createdAt', 'desc', true);
  const range = recent ? null : readDateRange(params);
  const filtered = sortRequests(
    base.filter((request) => {
      const owner =
        data.users.find((item) => item.id === request.ownerId)?.name ??
        (request.ownerId ? '' : 'Data impor');
      const researchName = data.research.find((item) => item.id === request.researchId)?.name ?? '';
      return (
        (recent ||
          params.get('replacement') !== 'pending' ||
          ['propose', 'review'].includes(replacementTaskForActor(request, user) ?? '')) &&
        (params.get('needsReview') !== '1' ||
          request.status === 'pending_review' ||
          replacementTaskForActor(request, user) === 'review') &&
        `${request.item} ${owner} ${researchName}`
          .toLocaleLowerCase('id')
          .includes(query.toLocaleLowerCase('id').trim())
      );
    }),
    data,
    sort.key,
    sort.direction,
  );
  const pageSizeValue = Number(params.get('size'));
  const pageSize = [5, 10, 20].includes(pageSizeValue) ? pageSizeValue : 5;
  const pageValue = Number(params.get('page'));
  const page = Math.max(
    1,
    Math.min(
      Number.isInteger(pageValue) ? pageValue : 1,
      Math.max(1, Math.ceil(filtered.length / pageSize)),
    ),
  );
  const rows = recent
    ? filtered.slice(0, 5)
    : filtered.slice((page - 1) * pageSize, page * pageSize);
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  }
  function close() {
    setAction(null);
    const next = new URLSearchParams(params);
    next.delete('detail');
    next.delete('create');
    next.delete('sourceRab');
    next.delete('sourceItem');
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
  }
  function choose(next: Action) {
    setAction(next);
  }
  const activeAction = action;
  const selected = action && 'id' in action ? all.find((item) => item.id === action.id) : undefined;
  async function exportRows() {
    setExporting(true);
    setExportError('');
    try {
      await downloadRequests(filtered, data, { range, filters: params.toString() });
      toast.success('Daftar request berhasil diekspor.');
    } catch {
      setExportError('Ekspor gagal. Silakan coba lagi.');
      toast.error('Ekspor gagal. Silakan coba lagi.');
    } finally {
      setExporting(false);
    }
  }
  return (
    <section aria-label={recent ? 'Pembelian Barang Terbaru' : 'Daftar Pembelian Barang'}>
      {recent && (
        <div className={styles.sectionRow}>
          <div>
            <h2>Request terbaru</h2>
            <p>Lima pengajuan terakhir dalam lingkup Anda.</p>
          </div>
          <Link className={styles.textLink} to="/requests">
            Lihat semua request <ArrowRightIcon aria-hidden="true" />
          </Link>
        </div>
      )}
      <div className={styles.dataPanel}>
        {!recent && (
          <div className={styles.filters}>
            <div className={styles.search}>
              <MagnifyingGlassIcon aria-hidden="true" />
              <input
                aria-label="Cari request"
                type="search"
                placeholder="Cari barang, pengaju, atau riset…"
                value={query}
                onInput={(event) => update('q', event.currentTarget.value)}
              />
            </div>
            <TableFilters {...tableFilters} />
            {user.role === 'admin' ? (
              <>
                <Link
                  className={`${styles.secondaryButton} ${styles.buttonSm}`}
                  to={link('/requests/import')}
                  onClick={rememberScroll}
                >
                  <ArrowUpTrayIcon aria-hidden="true" />
                  Impor data
                </Link>
                <Link
                  className={`${styles.secondaryButton} ${styles.buttonSm}`}
                  to={link(`/requests/export${research ? `?research=${research}` : ''}`)}
                  onClick={rememberScroll}
                >
                  <ArrowDownTrayIcon aria-hidden="true" />
                  Ekspor data
                </Link>
                <button
                  type="button"
                  className={`${styles.primaryButton} ${styles.buttonSm}`}
                  disabled={exporting || filtered.length === 0}
                  aria-busy={exporting}
                  onClick={() => void exportRows()}
                >
                  <ArrowDownTrayIcon aria-hidden="true" />
                  {exporting ? 'Mengunduh…' : 'Unduh Excel'}
                </button>
              </>
            ) : (
              <Link
                className={`${styles.primaryButton} ${styles.buttonSm}`}
                to={link('/requests/new')}
                onClick={rememberScroll}
              >
                <PlusIcon aria-hidden="true" />
                Buat request
              </Link>
            )}
            {exportError && (
              <p className={styles.formError} role="alert">
                {exportError}
              </p>
            )}
          </div>
        )}
        {recent && (
          <div className={styles.filters}>
            <TableFilters {...tableFilters} />
          </div>
        )}
        {user.role === 'admin' && (
          <p className={styles.tableHint}>Klik status pelaporan untuk mengubahnya.</p>
        )}
        <div
          className={styles.tableWrap}
          tabIndex={0}
          role="region"
          aria-label="Tabel Pembelian Barang"
        >
          <table className={styles.table}>
            <caption className="sr-only">
              {recent ? 'Lima request terbaru' : 'Daftar request'} sesuai hak akses pengguna
            </caption>
            <thead>
              <tr>
                <SortHeader
                  label="Barang"
                  active={sort.key === 'item'}
                  direction={sort.direction}
                  onSort={() =>
                    setParams(sortParams(params, 'item', sort.key, sort.direction), {
                      replace: true,
                    })
                  }
                />
                <PartyHeader
                  active={sort.key}
                  direction={sort.direction}
                  onSort={(key, direction) => {
                    const next = new URLSearchParams(params);
                    next.set('sortBy', key);
                    next.set('sortDir', direction);
                    next.delete('sort');
                    next.delete('page');
                    setParams(next, { replace: true });
                  }}
                />
                {columns
                  .filter(([key]) => key !== 'item' && (key !== 'kind' || user.role === 'pengaju'))
                  .map(([key, label]) => (
                    <SortHeader
                      key={key}
                      label={label}
                      active={sort.key === key}
                      direction={sort.direction}
                      numeric={['quantity', 'total', 'invoiceAmount'].includes(key)}
                      onSort={() =>
                        setParams(sortParams(params, key, sort.key, sort.direction), {
                          replace: true,
                        })
                      }
                    />
                  ))}
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((request) => (
                <tr key={request.id}>
                  <td className={styles.itemCell}>{request.item}</td>
                  <td>
                    <div className={styles.partyCell}>
                      <span>
                        {data.users.find((owner) => owner.id === request.ownerId)?.name ??
                          (request.ownerId ? '' : 'Data impor')}
                      </span>
                      <small>
                        {data.research.find((item) => item.id === request.researchId)?.name}
                      </small>
                    </div>
                  </td>
                  {user.role === 'pengaju' && (
                    <td>
                      <Badge variant="secondary">{purchaseKindLabel(request)}</Badge>
                    </td>
                  )}
                  <td className={styles.money}>
                    {request.quantity} {request.unit}
                  </td>
                  <td className={styles.money}>{formatMoney(requestTotal(request))}</td>
                  <td className={styles.statusCell}>
                    <StatusBadge status={request.status} />
                    {['propose', 'review'].includes(
                      replacementTaskForActor(request, user) ?? '',
                    ) && (
                      <div className={styles.reviewMarker}>
                        <Badge variant="secondary">Perlu tanggapan Anda</Badge>
                      </div>
                    )}
                  </td>
                  <td className={styles.dateCell}>{formatDate(request.createdAt)}</td>
                  <td>
                    <InvoiceCell request={request} />
                  </td>
                  <td
                    className={`${styles.invoiceNumber} ${request.invoice?.number ? '' : styles.emptyValue}`}
                  >
                    {request.invoice?.number ??
                      (request.invoice ? 'Belum dilengkapi' : 'Belum ada')}
                  </td>
                  <td className={styles.money}>
                    {request.invoice?.amount ? (
                      formatMoney(request.invoice.amount)
                    ) : (
                      <span
                        className={styles.emptyValue}
                        aria-label={
                          request.invoice ? 'Total invoice belum dilengkapi' : 'Belum ada invoice'
                        }
                      >
                        {request.invoice ? 'Belum dilengkapi' : '—'}
                      </span>
                    )}
                  </td>
                  <td className={styles.dateCell}>
                    {request.invoice?.invoiceDate ? (
                      formatDate(request.invoice.invoiceDate)
                    ) : (
                      <span
                        aria-label={
                          request.invoice ? 'Tanggal invoice belum dilengkapi' : 'Belum ada invoice'
                        }
                      >
                        {request.invoice ? 'Belum dilengkapi' : '—'}
                      </span>
                    )}
                  </td>
                  <td className={styles.submissionCell}>
                    <SubmissionStatusCell request={request} />
                  </td>
                  <td>
                    <div className={styles.rowActions}>
                      {['propose', 'review'].includes(
                        replacementTaskForActor(request, user) ?? '',
                      ) && (
                        <Link
                          className={styles.secondaryButton}
                          aria-label={`Tinjau penawaran ${request.item}`}
                          to={link(`/requests/${request.id}/replacement`)}
                          onClick={rememberScroll}
                        >
                          {replacementTaskForActor(request, user) === 'propose'
                            ? 'Ajukan link baru'
                            : 'Tinjau penawaran'}
                        </Link>
                      )}
                      <Link
                        className={styles.iconButton}
                        aria-label={`Lihat ${request.item}`}
                        title="Lihat detail"
                        to={link(`/requests/${request.id}`)}
                        onClick={rememberScroll}
                      >
                        <EyeIcon aria-hidden="true" />
                      </Link>
                      {user.role === 'pengaju' && (
                        <button
                          type="button"
                          className={styles.iconButton}
                          aria-label={'Batalkan pembelian ' + request.item}
                          title={
                            canCancelPurchase(request, user)
                              ? 'Batalkan pembelian'
                              : 'Hanya request menunggu persetujuan yang dapat dibatalkan'
                          }
                          disabled={!canCancelPurchase(request, user)}
                          onClick={() => choose({ kind: 'cancel', id: request.id })}
                        >
                          <XMarkIcon aria-hidden="true" />
                        </button>
                      )}
                      <ActionMenu
                        label={`Aksi ${request.item}`}
                        items={
                          user.role === 'admin'
                            ? [
                                {
                                  label: 'Ubah status',
                                  to: link(`/requests/${request.id}/status`),
                                  disabled: !allowedNextStatuses(request.status).length,
                                  hint: 'Status akhir tidak dapat diubah',
                                },
                                {
                                  label: `Edit ${request.item}`,
                                  disabled: ['cancelled', 'rejected', 'completed'].includes(
                                    request.status,
                                  ),
                                  to: link(`/requests/${request.id}/edit`),
                                },
                                {
                                  label: `Hapus ${request.item}`,
                                  danger: true,
                                  onSelect: () => choose({ kind: 'delete', id: request.id }),
                                },
                              ]
                            : [
                                {
                                  label: `Batalkan ${request.item}`,
                                  danger: true,
                                  disabled: request.status !== 'pending_review',
                                  hint: 'Hanya request menunggu persetujuan yang dapat dibatalkan',
                                  onSelect: () => choose({ kind: 'cancel', id: request.id }),
                                },
                              ]
                        }
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className={styles.empty}>
              <strong>Tidak ada request yang sesuai.</strong>
              <p>Coba ubah pencarian atau filter untuk melihat pengajuan lain.</p>
            </div>
          )}
        </div>
        {recent ? (
          <p className={styles.resultCount} aria-live="polite">
            Menampilkan {rows.length} request terbaru
          </p>
        ) : (
          <Pagination
            count={filtered.length}
            page={page}
            pageSize={pageSize}
            onPage={(value) => update('page', String(value))}
            onPageSize={(value) => update('size', String(value))}
          />
        )}
      </div>
      {activeAction?.kind === 'delete' && selected && user.role === 'admin' && (
        <ConfirmDialog
          title="Hapus Request"
          description={`Hapus ${selected.item} dari daftar Pembelian Barang? Pengaju akan menerima pemberitahuan penghapusan.`}
          confirmLabel="Hapus Request"
          onConfirm={async () => {
            await deleteRequestApi(selected.id, selected.revision);
            removeRequestFromStore(selected.id);
            await Promise.all([
              Promise.all([
                queryClient.invalidateQueries({ queryKey: ['requests'] }),
                queryClient.invalidateQueries({ queryKey: ['purchase-summary'] }),
              ]),
              queryClient.invalidateQueries({ queryKey: ['research-types'] }),
            ]);
            toast.success('Request berhasil dihapus.');
          }}
          onClose={close}
        />
      )}
      {activeAction?.kind === 'cancel' && selected && user.role === 'pengaju' && (
        <ConfirmDialog
          title="Batalkan pembelian"
          description={`Batalkan pembelian ${selected.item}? Record tetap tersimpan dengan status Dibatalkan. Tindakan ini tidak dapat diurungkan.`}
          confirmLabel="Batalkan pembelian"
          onConfirm={async () => {
            const updated = await cancelRequestApi(selected.id, selected.revision).catch(
              async (error) => {
                await fetchRequestByIdApi(selected.id)
                  .then(syncSingleRequestFromServer)
                  .catch(() => undefined);
                throw error;
              },
            );
            syncSingleRequestFromServer(updated);
            await Promise.all([
              Promise.all([
                queryClient.invalidateQueries({ queryKey: ['requests'] }),
                queryClient.invalidateQueries({ queryKey: ['purchase-summary'] }),
              ]),
              queryClient.invalidateQueries({ queryKey: ['purchase-summary'] }),
              queryClient.invalidateQueries({ queryKey: ['research-types'] }),
            ]);
            toast.success('Request berhasil dibatalkan.');
          }}
          onClose={close}
        />
      )}
    </section>
  );
}
