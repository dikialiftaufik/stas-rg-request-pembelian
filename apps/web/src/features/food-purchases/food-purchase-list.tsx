import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { EyeIcon, MagnifyingGlassIcon, PlusIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { Badge } from '@/components/ui/badge';
import { ApiError } from '@/lib/api-client';
import { ActionMenu } from '../dashboard/action-menu';
import { rememberScroll, useRecordNavigation } from '../dashboard/record-navigation';
import { ConfirmDialog, Pagination } from '../dashboard/shared';
import { SortHeader } from '../dashboard/sort-header';
import { TableFilters } from '../dashboard/table-filters';
import { collator, readSort, sortParams } from '../dashboard/table-sorting';
import { useTableFilters } from '../dashboard/use-table-filters';
import { formatDate, formatMoney } from '../demo/model';
import { useDemo } from '../demo/use-demo';
import dashboard from '../dashboard/dashboard.module.css';
import styles from './food-purchases.module.css';
import { FoodStatusBadge } from './food-status-badge';
import {
  cancelFoodHint,
  canCancelFood,
  categoryLabel,
  foodPaymentLabels,
  projectNames,
} from './labels';
import type { FoodPurchaseSummary, FoodStatus } from './schema';
import { foodFilterColumns, foodSortKeys, foodSortText } from './table-filter-definitions';
import type { FoodSortKey } from './table-filter-definitions';
import { useFoodPurchaseMutations, useFoodPurchases } from './use-food-purchases';

type TabValue = 'all' | FoodStatus;
const tabDefinitions: ReadonlyArray<{ value: TabValue; requester: string; admin: string }> = [
  { value: 'all', requester: 'Semua', admin: 'Semua' },
  { value: 'pending_review', requester: 'Menunggu persetujuan', admin: 'Perlu ditinjau' },
  { value: 'approved', requester: 'Disetujui', admin: 'Disetujui' },
  { value: 'completed', requester: 'Selesai', admin: 'Selesai' },
  { value: 'rejected', requester: 'Ditolak', admin: 'Ditolak' },
  { value: 'cancelled', requester: 'Dibatalkan', admin: 'Dibatalkan' },
];
// Admin membuka antrean kerja lebih dulu; Pengaju melihat semua pengajuannya.
const requesterTabs = tabDefinitions.map((tab) => ({ value: tab.value, label: tab.requester }));
const adminTabs = [
  ...tabDefinitions.filter((tab) => tab.value === 'pending_review'),
  ...tabDefinitions.filter((tab) => tab.value !== 'pending_review'),
].map((tab) => ({ value: tab.value, label: tab.admin }));

const uniqueBy = (items: Array<{ id: string; name: string }>) => [
  ...new Map(items.map((item) => [item.id, item])).values(),
];

function sortRows(rows: FoodPurchaseSummary[], key: FoodSortKey, direction: 'asc' | 'desc') {
  const sign = direction === 'asc' ? 1 : -1;
  return rows.toSorted((a, b) => {
    const left = foodSortText(a, key);
    const right = foodSortText(b, key);
    const compared =
      typeof left === 'number' && typeof right === 'number'
        ? left - right
        : collator.compare(String(left), String(right));
    return compared * sign || collator.compare(a.id, b.id);
  });
}

export function FoodPurchaseList() {
  const { user } = useDemo();
  const [params, setParams] = useSearchParams();
  const { link } = useRecordNavigation();
  const query = useFoodPurchases();
  const { cancel } = useFoodPurchaseMutations();
  const [cancelling, setCancelling] = useState<FoodPurchaseSummary | null>(null);
  const all = query.data?.data ?? [];
  const tableFilters = useTableFilters(
    'foodPurchases',
    foodFilterColumns(
      uniqueBy(all.flatMap((item) => item.projects)),
      uniqueBy(all.map((item) => item.owner)),
    ),
  );
  if (!user) return null;
  const isAdmin = user.role === 'admin';

  const tabs = isAdmin ? adminTabs : requesterTabs;
  const requestedTab = params.get('tab');
  const activeTab = tabs.some((tab) => tab.value === requestedTab)
    ? (requestedTab as TabValue)
    : isAdmin
      ? 'pending_review'
      : 'all';
  const countFor = (value: TabValue) =>
    value === 'all' ? all.length : all.filter((item) => item.status === value).length;

  const search = (params.get('q') ?? '').toLocaleLowerCase('id').trim();
  const sort = readSort<FoodSortKey>(params, foodSortKeys, 'eventDate', 'desc');
  const filtered = sortRows(
    tableFilters
      .filter(all)
      .filter((item) => activeTab === 'all' || item.status === activeTab)
      .filter((item) =>
        `${item.agenda} ${item.owner.name} ${projectNames(item)}`
          .toLocaleLowerCase('id')
          .includes(search),
      ),
    sort.key,
    sort.direction,
  );
  const sizeValue = Number(params.get('size'));
  const pageSize = [5, 10, 20].includes(sizeValue) ? sizeValue : 5;
  const pageValue = Number(params.get('page'));
  const page = Math.max(
    1,
    Math.min(
      Number.isInteger(pageValue) ? pageValue : 1,
      Math.max(1, Math.ceil(filtered.length / pageSize)),
    ),
  );
  const rows = filtered.slice((page - 1) * pageSize, page * pageSize);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  }
  const header = (key: FoodSortKey, label: string, numeric = false) => (
    <SortHeader
      key={key}
      label={label}
      numeric={numeric}
      active={sort.key === key}
      direction={sort.direction}
      onSort={() => setParams(sortParams(params, key, sort.key, sort.direction), { replace: true })}
    />
  );

  return (
    <section aria-label="Daftar Pembelian Makanan">
      <div className={dashboard.dataPanel}>
        <div className={dashboard.filters}>
          <div className={dashboard.search}>
            <MagnifyingGlassIcon aria-hidden="true" />
            <input
              aria-label="Cari pengajuan"
              type="search"
              placeholder="Cari kegiatan, pengaju, atau project…"
              value={params.get('q') ?? ''}
              onInput={(event) => update('q', event.currentTarget.value)}
            />
          </div>
          <TableFilters {...tableFilters} />
          {!isAdmin && (
            <Link
              className={`${dashboard.primaryButton} ${dashboard.buttonSm}`}
              to={link('/food-purchases/new')}
              onClick={rememberScroll}
            >
              <PlusIcon aria-hidden="true" />
              Buat pengajuan
            </Link>
          )}
        </div>
        <div className={styles.tabs} role="group" aria-label="Filter status pengajuan">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              className={styles.tab}
              aria-pressed={activeTab === tab.value}
              onClick={() => update('tab', tab.value)}
            >
              {tab.label} ({countFor(tab.value)})
            </button>
          ))}
        </div>
        <div
          className={dashboard.tableWrap}
          tabIndex={0}
          role="region"
          aria-label="Tabel Pembelian Makanan"
        >
          {query.isPending ? (
            <p className={styles.stateBox} role="status">
              Memuat pengajuan makanan…
            </p>
          ) : query.isError ? (
            <div className={styles.stateBox}>
              <p className={dashboard.formError} role="alert">
                {query.error instanceof ApiError && query.error.status === 404
                  ? 'Fitur Pembelian Makanan belum tersedia di server.'
                  : 'Daftar pengajuan gagal dimuat.'}
              </p>
              <button
                type="button"
                className={dashboard.secondaryButton}
                onClick={() => void query.refetch()}
              >
                Coba lagi
              </button>
            </div>
          ) : (
            <>
              <table className={dashboard.table}>
                <caption className="sr-only">
                  Daftar pengajuan makanan sesuai hak akses pengguna
                </caption>
                <thead>
                  <tr>
                    {header('agenda', 'Kegiatan')}
                    {header('project', 'Project')}
                    {isAdmin && header('owner', 'Pengaju')}
                    {header('category', 'Jenis')}
                    {header('participants', 'Peserta', true)}
                    {header('grandTotal', 'Total pagu', true)}
                    {header('payment', 'Pembayaran')}
                    {header('status', 'Status')}
                    <th scope="col">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((item) => {
                    const cancellable = canCancelFood(item.status);
                    return (
                      <tr key={item.id}>
                        <td>
                          <div className={styles.activity}>
                            <strong>{item.agenda}</strong>
                            <small>
                              {formatDate(item.eventDate)} · {item.startTime}–{item.endTime}
                            </small>
                          </div>
                        </td>
                        <td>
                          <span className={styles.clamp}>{projectNames(item)}</span>
                        </td>
                        {isAdmin && <td>{item.owner.name}</td>}
                        <td>
                          <Badge variant="secondary">{categoryLabel(item)}</Badge>
                        </td>
                        <td className={dashboard.money}>{item.participantCount}</td>
                        <td className={dashboard.money}>{formatMoney(item.grandTotal)}</td>
                        <td>
                          <div className={styles.cell}>
                            <span>{foodPaymentLabels[item.paymentMethod]}</span>
                            {item.accountMasked && (
                              <small className={styles.subline}>{item.accountMasked}</small>
                            )}
                          </div>
                        </td>
                        <td>
                          <FoodStatusBadge status={item.status} />
                          {isAdmin && item.status === 'pending_review' && (
                            <div className={styles.reviewNote}>
                              <Badge variant="secondary">Perlu ditinjau</Badge>
                            </div>
                          )}
                        </td>
                        <td>
                          <div className={dashboard.rowActions}>
                            {isAdmin && item.status === 'pending_review' ? (
                              <Link
                                className={`${dashboard.primaryButton} ${dashboard.buttonSm}`}
                                aria-label={`Tinjau ${item.agenda}`}
                                to={link(`/food-purchases/${item.id}`)}
                                onClick={rememberScroll}
                              >
                                Tinjau
                              </Link>
                            ) : (
                              <Link
                                className={dashboard.iconButton}
                                aria-label={`Lihat ${item.agenda}`}
                                title="Lihat detail"
                                to={link(`/food-purchases/${item.id}`)}
                                onClick={rememberScroll}
                              >
                                <EyeIcon aria-hidden="true" />
                              </Link>
                            )}
                            {!isAdmin && (
                              <>
                                <button
                                  type="button"
                                  className={dashboard.iconButton}
                                  aria-label={`Batalkan pengajuan ${item.agenda}`}
                                  title={cancellable ? 'Batalkan pengajuan' : cancelFoodHint}
                                  disabled={!cancellable}
                                  onClick={() => setCancelling(item)}
                                >
                                  <XMarkIcon aria-hidden="true" />
                                </button>
                                <ActionMenu
                                  label={`Aksi ${item.agenda}`}
                                  items={[
                                    {
                                      label: `Edit ${item.agenda}`,
                                      to: link(`/food-purchases/${item.id}/edit`),
                                      disabled: !cancellable,
                                      hint: 'Hanya pengajuan yang menunggu persetujuan yang dapat diedit',
                                    },
                                    {
                                      label: `Batalkan ${item.agenda}`,
                                      danger: true,
                                      disabled: !cancellable,
                                      hint: cancelFoodHint,
                                      onSelect: () => setCancelling(item),
                                    },
                                  ]}
                                />
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {rows.length === 0 && (
                <div className={dashboard.empty}>
                  {all.length === 0 ? (
                    isAdmin ? (
                      <>
                        <strong>Belum ada pengajuan masuk.</strong>
                        <p>Pengajuan dari Pengaju akan muncul di sini untuk ditinjau.</p>
                      </>
                    ) : (
                      <>
                        <strong>Belum ada pengajuan.</strong>
                        <p>Ajukan pagu makan dan snack untuk kegiatan project Anda.</p>
                        <Link
                          className={`${dashboard.primaryButton} ${dashboard.buttonSm}`}
                          to={link('/food-purchases/new')}
                        >
                          <PlusIcon aria-hidden="true" />
                          Buat pengajuan pertama
                        </Link>
                      </>
                    )
                  ) : isAdmin && activeTab === 'pending_review' && !search ? (
                    <>
                      <strong>Tidak ada pengajuan yang menunggu tinjauan.</strong>
                      <p>Pilih tab lain untuk melihat pengajuan yang sudah diproses.</p>
                    </>
                  ) : (
                    <>
                      <strong>Belum ada pengajuan yang sesuai.</strong>
                      <p>Coba ubah pencarian, filter, atau tab status.</p>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
        <Pagination
          count={filtered.length}
          page={page}
          pageSize={pageSize}
          onPage={(value) => update('page', String(value))}
          onPageSize={(value) => update('size', String(value))}
        />
      </div>
      {cancelling && (
        <ConfirmDialog
          title="Batalkan pengajuan"
          description={`Batalkan pengajuan ${cancelling.agenda}? Data tetap tersimpan dengan status Dibatalkan. Tindakan ini tidak dapat diurungkan.`}
          confirmLabel="Batalkan pengajuan"
          onConfirm={async () => {
            try {
              await cancel.mutateAsync({ id: cancelling.id, revision: cancelling.revision });
            } catch (error) {
              if (error instanceof ApiError && error.status === 409) {
                await query.refetch();
              }
              throw error;
            }
            toast.success('Pengajuan berhasil dibatalkan.');
          }}
          onClose={() => setCancelling(null)}
        />
      )}
    </section>
  );
}
