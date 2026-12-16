import { TableFilters } from './table-filters';
import { useTableFilters } from './use-table-filters';
import { attribute } from './table-filter-definitions';
import { requestFilterColumns } from './table-filter-definitions';
import type { DemoRequest } from '../demo/model';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import Decimal from 'decimal.js';
import { DocumentTextIcon, TableCellsIcon } from '@heroicons/react/24/outline';
import { ThemedSelect } from '@/components/ui/themed-select';
import { FieldGroup } from '@/components/ui/field';
import { useDemo } from '../demo/use-demo';
import {
  formatDate,
  formatMoney,
  requestTotal,
  researchUsed,
  statusLabels,
  statusSchema,
} from '../demo/model';
import {
  scopedRequests,
  syncRequestsFromServer,
  syncResearchTypesFromServer,
  syncUsersFromServer,
} from '../demo/store';
import { fetchRequestsApi } from '../requests/api';
import { fetchResearchTypesApi } from '../research-types/api';
import { fetchUsersApi } from '../users/api';
import { Field, Pagination, StatusBadge } from './shared';
import { RecordPage, RecordCard } from './record-page';
import { useRecordNavigation } from './record-navigation';
import {
  downloadRequests,
  downloadRequestsCsv,
  resolveRequestOwnerName,
  resolveRequestResearchName,
} from './export-requests';
import styles from './dashboard.module.css';

export function RequestExporter({ onClose }: { onClose: () => void }) {
  const { data, user } = useDemo();
  const [params] = useSearchParams();
  const { back } = useRecordNavigation('/requests');

  const researchQuery = useQuery({
    queryKey: ['research-types'],
    queryFn: () => fetchResearchTypesApi(),
  });
  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: () => fetchUsersApi(),
  });
  const requestsQuery = useQuery({
    queryKey: ['requests'],
    queryFn: () => fetchRequestsApi(),
  });

  useEffect(() => {
    if (researchQuery.data) {
      syncResearchTypesFromServer(researchQuery.data.data);
    }
  }, [researchQuery.data]);

  useEffect(() => {
    if (usersQuery.data) {
      syncUsersFromServer(usersQuery.data.data);
    }
  }, [usersQuery.data]);

  useEffect(() => {
    if (requestsQuery.data) {
      syncRequestsFromServer(requestsQuery.data);
    }
  }, [requestsQuery.data]);

  const initialResearch = params.get('research') ?? '';
  const [researchId, setResearchId] = useState<string>(initialResearch);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [exportFormat, setExportFormat] = useState<'xlsx' | 'csv'>('xlsx');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const sourcePositions = new Map(
    data.requests
      .filter((row) => !row.deleted)
      .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
      .map((row, index) => [row.id, index + 1]),
  );
  const tableFilters = useTableFilters('requestExport', [
    ...requestFilterColumns(data),
    attribute<DemoRequest>('sourceRow', 'No. sumber', 'number', (row) =>
      sourcePositions.get(row.id),
    ),
    attribute<DemoRequest>('date', 'Tanggal', 'date', (row) => row.requiredDate || row.createdAt),
    attribute<DemoRequest>('unitPrice', 'Harga satuan', 'money', (row) => row.unitPrice),
    attribute<DemoRequest>('done', 'Done', 'boolean', (row) => row.status === 'completed'),
  ]);
  if (!user) return null;

  const isAllResearch = researchId === 'all';
  const selectedResearch =
    researchId && !isAllResearch ? data.research.find((r) => r.id === researchId) : undefined;

  // Otomatis mendeteksi Pengaju berdasarkan riset yang dipilih
  const assignedApplicants =
    researchId && !isAllResearch
      ? data.users.filter((u) => u.role === 'pengaju' && u.researchIds.includes(researchId))
      : [];
  const autoOwner = assignedApplicants[0] ?? null;

  // Filter daftar request sesuai Jenis Riset dan Status yang dipilih
  const allScoped = scopedRequests(data, user).toSorted((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const exportableRows = researchId
    ? tableFilters.filter(allScoped).filter((req) => {
        const matchResearch = isAllResearch || req.researchId === researchId;
        const matchStatus = !statusFilter || req.status === statusFilter;
        return matchResearch && matchStatus;
      })
    : [];

  const completedCount = exportableRows.filter((r) => r.status === 'completed').length;
  const pendingCount = exportableRows.length - completedCount;
  const totalAmount = exportableRows.reduce((sum, r) => sum.plus(requestTotal(r)), new Decimal(0));
  const currentUsed = selectedResearch ? researchUsed(data, selectedResearch.id) : new Decimal(0);

  const maxPage = Math.max(1, Math.ceil(exportableRows.length / pageSize));
  const safePage = Math.min(page, maxPage);
  const displayRows = exportableRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  function buildSlugPrefix(): string {
    if (selectedResearch) {
      const slug = selectedResearch.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      return `pembelian-barang-${slug || 'riset'}`;
    }
    return 'pembelian-barang-semua-riset';
  }

  async function handleExport(formatOverride?: 'xlsx' | 'csv') {
    const targetFormat = formatOverride ?? exportFormat;
    if (!researchId) {
      setError('Silakan pilih Jenis Riset terlebih dahulu.');
      return;
    }
    if (exportableRows.length === 0) {
      setError('Tidak ada data barang yang sesuai untuk diekspor.');
      return;
    }

    setExporting(true);
    setError('');
    try {
      const prefix = buildSlugPrefix();
      if (targetFormat === 'csv') {
        downloadRequestsCsv(exportableRows, data, prefix);
        toast.success(
          `Berhasil mengekspor ${exportableRows.length} data barang ke format CSV (.csv).`,
        );
      } else {
        await downloadRequests(
          exportableRows,
          data,
          {
            researchName: selectedResearch?.name ?? 'Semua Jenis Riset',
            ownerName: autoOwner
              ? `${autoOwner.name} (${autoOwner.email})`
              : isAllResearch
                ? 'Sesuai masing-masing Jenis Riset'
                : 'Belum ada Pengaju ditugaskan',
            filters: statusFilter
              ? `Status: ${statusLabels[statusFilter as keyof typeof statusLabels]}`
              : 'Semua status',
          },
          prefix,
        );
        toast.success(
          `Berhasil mengekspor ${exportableRows.length} data barang ke format Excel (.xlsx).`,
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengekspor data.';
      setError(msg);
      toast.error(msg);
    } finally {
      setExporting(false);
    }
  }

  return (
    <RecordPage title="Ekspor Data Pengadaan Barang" back={back}>
      <p className={styles.dialogDescription}>
        Unduh daftar pengajuan dan realisasi pembelian barang berdasarkan Jenis Riset beserta
        Pengaju dalam format Excel (.xlsx) atau CSV (.csv) yang siap diimpor kembali.
      </p>
      <RecordCard
        title="1. Pilih Jenis Riset & Format Ekspor"
        description="Pilih Jenis Riset untuk menampilkan Pengaju secara otomatis dan menyaring data barang yang akan diekspor."
      >
        <FieldGroup className={styles.formGrid}>
          <Field
            id="export-research"
            label="Jenis Riset Target"
            hint="Pilih riset spesifik atau ekspor seluruh jenis riset sekaligus."
          >
            <ThemedSelect
              id="export-research"
              label="Jenis Riset Target"
              value={researchId}
              onValueChange={(v) => {
                setResearchId(v);
                setPage(1);
                setError('');
              }}
              options={[
                { value: '', label: '-- Pilih Jenis Riset Terlebih Dahulu --' },
                { value: 'all', label: 'Semua Jenis Riset (Seluruh Pengadaan)' },
                ...data.research.map((item) => ({
                  value: item.id,
                  label: item.name,
                })),
              ]}
            />
          </Field>

          <Field
            id="export-owner"
            label="Pengaju (Otomatis)"
            hint="Dihasilkan otomatis berdasarkan perwakilan pada Jenis Riset yang dipilih."
          >
            <input
              id="export-owner"
              type="text"
              readOnly
              aria-label="Pengaju (Otomatis)"
              className="bg-slate-50 font-medium text-slate-700 cursor-not-allowed"
              value={
                !researchId
                  ? 'Pilih Jenis Riset terlebih dahulu…'
                  : isAllResearch
                    ? 'Otomatis sesuai Pengaju masing-masing Jenis Riset'
                    : autoOwner
                      ? `${autoOwner.name} (${autoOwner.email})`
                      : 'Belum ada Pengaju yang ditugaskan pada riset ini'
              }
            />
          </Field>

          <Field
            id="export-status"
            label="Filter Status Pengadaan (Opsional)"
            hint="Saring berdasarkan status pengajuan barang."
          >
            <ThemedSelect
              id="export-status"
              label="Filter Status Pengadaan"
              value={statusFilter}
              onValueChange={(v) => {
                const valid = statusSchema.safeParse(v).success ? v : '';
                setStatusFilter(valid);
                setPage(1);
              }}
              options={[
                { value: '', label: 'Semua Status Pengadaan' },
                ...Object.entries(statusLabels).map(([value, label]) => ({
                  value,
                  label,
                })),
              ]}
            />
          </Field>

          <Field
            id="export-format"
            label="Format Berkas Ekspor"
            hint="Kedua format (.xlsx maupun .csv) mendukung impor ulang langsung di menu Impor Data."
          >
            <ThemedSelect
              id="export-format"
              label="Format Berkas Ekspor"
              value={exportFormat}
              onValueChange={(v) => setExportFormat(v === 'csv' ? 'csv' : 'xlsx')}
              options={[
                {
                  value: 'xlsx',
                  label: 'Excel (.xlsx) — Laporan Lengkap & Format Impor STAS-RG',
                },
                {
                  value: 'csv',
                  label: 'CSV (.csv) — Tabel Standar Pengadaan STAS-RG',
                },
              ]}
            />
          </Field>
        </FieldGroup>

        {selectedResearch && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <span className="text-slate-500 block">Jenis Riset Terpilih</span>
                <strong className="text-slate-900">{selectedResearch.name}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Pengaju Terdaftar</span>
                <strong className="text-emerald-800">
                  {autoOwner ? autoOwner.name : 'Belum ditugaskan'}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Alokasi Dana Riset</span>
                <strong className="text-slate-900">
                  {formatMoney(selectedResearch.allocated)}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Dana Terpakai (DONE)</span>
                <strong className="text-emerald-700">{formatMoney(currentUsed)}</strong>
              </div>
            </div>
          </div>
        )}

        {error && (
          <p className={`${styles.formError} mt-4`} role="alert">
            {error}
          </p>
        )}
      </RecordCard>

      {researchId && (
        <RecordCard
          title="2. Ringkasan & Pratinjau Data yang Akan Diekspor"
          description={`Menampilkan ${exportableRows.length} barang yang siap diekspor beserta nama Pengaju dan Jenis Riset.`}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-6">
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <span className="text-xs text-slate-500 block">Total Barang Diekspor</span>
              <strong className="text-base font-bold text-slate-900">
                {exportableRows.length} baris
              </strong>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
              <span className="text-xs text-emerald-700 block">Pembelian Selesai (DONE)</span>
              <strong className="text-base font-bold text-emerald-800">
                {completedCount} barang
              </strong>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
              <span className="text-xs text-amber-700 block">Menunggu / Dalam Proses</span>
              <strong className="text-base font-bold text-amber-800">{pendingCount} barang</strong>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <span className="text-xs text-slate-500 block">Total Nilai Barang</span>
              <strong className="text-base font-bold text-slate-900">
                {formatMoney(totalAmount)}
              </strong>
            </div>
          </div>

          <TableFilters {...tableFilters} onApplied={() => setPage(1)} />
          <div
            className={styles.tableWrap}
            tabIndex={0}
            role="region"
            aria-label="Tabel Pratinjau Ekspor Data"
          >
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">No</th>
                  <th scope="col">Tanggal</th>
                  <th scope="col">Nama Barang</th>
                  <th scope="col">Pengaju & Riset</th>
                  <th scope="col" className="text-right">
                    Jumlah
                  </th>
                  <th scope="col" className="text-right">
                    Harga Satuan
                  </th>
                  <th scope="col" className="text-right">
                    Harga Total
                  </th>
                  <th scope="col">Status</th>
                  <th scope="col">Done</th>
                </tr>
              </thead>
              <tbody>
                {displayRows.map((row, idx) => {
                  const rowNo = sourcePositions.get(row.id) ?? idx + 1;
                  const ownerName = resolveRequestOwnerName(row, data);
                  const researchName = resolveRequestResearchName(row, data);
                  return (
                    <tr key={row.id}>
                      <td>{rowNo}</td>
                      <td className="whitespace-nowrap">
                        {formatDate(row.requiredDate || row.createdAt)}
                      </td>
                      <td className={styles.itemCell}>
                        <div className="font-medium text-slate-900">{row.item}</div>
                        {row.url && (
                          <a
                            href={row.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-emerald-700 underline break-all"
                          >
                            Link Barang
                          </a>
                        )}
                      </td>
                      <td>
                        <div className={styles.partyCell}>
                          <span>{ownerName}</span>
                          <small>{researchName}</small>
                        </div>
                      </td>
                      <td className={styles.money}>
                        {row.quantity} {row.unit}
                      </td>
                      <td className={styles.money}>{formatMoney(row.unitPrice)}</td>
                      <td className={styles.money}>{formatMoney(requestTotal(row))}</td>
                      <td>
                        <StatusBadge status={row.status} />
                      </td>
                      <td>
                        <span
                          className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold ${
                            row.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {row.status === 'completed' ? 'TRUE' : 'FALSE'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {displayRows.length === 0 && (
              <div className={styles.empty}>
                <strong>Tidak ada barang untuk diekspor pada filter ini.</strong>
                <p>Coba pilih Jenis Riset atau filter status yang berbeda.</p>
              </div>
            )}
          </div>

          <Pagination
            count={exportableRows.length}
            page={safePage}
            pageSize={pageSize}
            onPage={setPage}
            onPageSize={(v) => {
              setPageSize(v);
              setPage(1);
            }}
          />

          <div className={`${styles.dialogActions} mt-6 flex flex-wrap gap-3 justify-between`}>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={styles.secondaryButton}
                disabled={exporting}
                onClick={onClose}
              >
                Kembali
              </button>
              <Link className={styles.secondaryButton} to="/requests/import">
                Ke Halaman Impor Data
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={styles.secondaryButton}
                disabled={exporting || exportableRows.length === 0}
                onClick={() => void handleExport('csv')}
              >
                <DocumentTextIcon aria-hidden="true" />
                Unduh CSV (.csv)
              </button>
              <button
                type="button"
                className={styles.primaryButton}
                disabled={exporting || exportableRows.length === 0}
                onClick={() => void handleExport('xlsx')}
              >
                <TableCellsIcon aria-hidden="true" />
                {exporting ? 'Mengekspor…' : 'Unduh Excel (.xlsx)'}
              </button>
            </div>
          </div>
        </RecordCard>
      )}
    </RecordPage>
  );
}

export function RequestExportPage() {
  const navigate = useNavigate();
  const { back } = useRecordNavigation('/requests');

  return <RequestExporter onClose={() => void navigate(back)} />;
}
