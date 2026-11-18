import type { DemoRequest, DemoSnapshot, DemoUser, RabItem } from '../demo/model';
import { statusLabels, submissionStatusLabels, requestTotal } from '../demo/model';
import type { FilterColumn, FilterType } from './table-filtering';

export function attribute<Row>(
  id: string,
  label: string,
  type: FilterType,
  getValue: (row: Row) => unknown,
  options?: ReadonlyArray<{ value: string; label: string }>,
): FilterColumn<Row> {
  return { id, label, type, getValue, ...(options ? { options } : {}) };
}
export function requestFilterColumns(data: DemoSnapshot): FilterColumn<DemoRequest>[] {
  return [
    attribute('item', 'Barang', 'text', (row) => row.item),
    attribute(
      'owner',
      'Pengaju',
      'enum',
      (row) => row.ownerId,
      data.users.map((user) => ({ value: user.id, label: user.name })),
    ),
    attribute(
      'research',
      'Riset',
      'enum',
      (row) => row.researchId,
      data.research.map((item) => ({ value: item.id, label: item.name })),
    ),
    attribute('kind', 'Jenis', 'enum', (row) => row.purchaseKind, [
      { value: 'rab', label: 'RAB' },
      { value: 'non_rab', label: 'Luar RAB' },
    ]),
    attribute('quantity', 'Jumlah', 'number', (row) => row.quantity),
    attribute('unit', 'Satuan', 'text', (row) => row.unit),
    attribute('total', 'Total', 'money', (row) => requestTotal(row).toString()),
    attribute(
      'status',
      'Status pembelian',
      'enum',
      (row) => row.status,
      Object.entries(statusLabels).map(([value, label]) => ({ value, label })),
    ),
    attribute('createdAt', 'Diajukan', 'date', (row) => row.createdAt),
    attribute('hasInvoice', 'Invoice tersedia', 'boolean', (row) => !!row.invoice),
    attribute(
      'invoice',
      'File / tautan invoice',
      'text',
      (row) => row.invoice?.file?.name ?? row.invoice?.url,
    ),
    attribute('invoiceNumber', 'No. invoice', 'text', (row) => row.invoice?.number),
    attribute('invoiceAmount', 'Total invoice', 'money', (row) => row.invoice?.amount),
    attribute('invoiceDate', 'Tanggal invoice', 'date', (row) => row.invoice?.invoiceDate),
    attribute(
      'submissionStatus',
      'Status pelaporan',
      'enum',
      (row) => row.submissionStatus,
      Object.entries(submissionStatusLabels).map(([value, label]) => ({ value, label })),
    ),
    attribute(
      'replacement',
      'Tahap penggantian',
      'enum',
      (row) => row.replacementCases?.at(-1)?.status,
      [
        { value: 'awaiting_link', label: 'Menunggu link Pengaju' },
        { value: 'awaiting_review', label: 'Menunggu review' },
        { value: 'resolved', label: 'Selesai' },
        { value: 'cancelled', label: 'Dibatalkan' },
      ],
    ),
  ];
}
export function userFilterColumns(
  data: DemoSnapshot,
  accounts: ReadonlyArray<DemoUser & { isActive?: boolean }>,
): FilterColumn<DemoUser>[] {
  return [
    attribute('name', 'Nama lengkap', 'text', (row) => row.name),
    attribute('identifier', 'NIP/NIM', 'text', (row) => row.identifier),
    attribute('email', 'Email', 'text', (row) => row.email),
    attribute('role', 'Peran', 'enum', (row) => row.role, [
      { value: 'admin', label: 'Admin' },
      { value: 'pengaju', label: 'Pengaju' },
    ]),
    attribute(
      'research',
      'Perwakilan riset',
      'enum',
      (row) => row.researchIds,
      data.research.map((item) => ({ value: item.id, label: item.name })),
    ),
    attribute('createdAt', 'Tanggal dibuat', 'date', (row) => row.createdAt),
    attribute(
      'active',
      'Status aktif',
      'boolean',
      (row) => accounts.find((account) => account.id === row.id)?.isActive !== false,
    ),
  ];
}
export const rabItemFilterColumns: FilterColumn<RabItem>[] = [
  attribute('name', 'Barang', 'text', (row) => row.name),
  attribute('quantity', 'Jumlah', 'number', (row) => row.quantity),
  attribute('unit', 'Satuan', 'text', (row) => row.unit),
  attribute('unitPrice', 'Harga satuan', 'money', (row) => row.unitPrice),
  attribute('total', 'Total', 'money', (row) => requestTotal(row).toString()),
  attribute('notes', 'Keterangan', 'text', (row) => row.notes),
];
