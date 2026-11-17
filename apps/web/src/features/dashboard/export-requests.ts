import type { DateRangeValue } from './date-range';
import type { DemoRequest, DemoSnapshot } from '../demo/model';
import { requestTotal, statusLabels, submissionStatusLabels } from '../demo/model';
import { currentUser } from '../demo/store';
import { wibDay } from './date-range';

export type ExportContext = {
  range?: DateRangeValue | null;
  filters?: string;
  researchName?: string;
  ownerName?: string;
};

export function resolveRequestOwnerName(row: DemoRequest, data: DemoSnapshot): string {
  if (row.ownerId) {
    const directOwner = data.users.find((user) => user.id === row.ownerId);
    if (directOwner) return directOwner.name;
  }
  const researchApplicant = data.users.find(
    (user) => user.role === 'pengaju' && user.researchIds.includes(row.researchId),
  );
  if (researchApplicant) return researchApplicant.name;
  return row.ownerId ? '' : 'Data impor';
}

export function resolveRequestResearchName(row: DemoRequest, data: DemoSnapshot): string {
  return data.research.find((item) => item.id === row.researchId)?.name ?? '';
}

export async function buildRequestWorkbook(
  rows: DemoRequest[],
  data: DemoSnapshot,
  context?: ExportContext,
) {
  if (currentUser()?.role !== 'admin') throw new Error('Ekspor hanya tersedia untuk Admin.');
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'STAS-RG Demo';
  const sheet = workbook.addWorksheet('Pembelian Barang');
  sheet.columns = [
    { header: 'Barang', key: 'item', width: 32 },
    { header: 'Pengaju', key: 'owner', width: 28 },
    { header: 'Jenis Riset', key: 'research', width: 28 },
    { header: 'Jumlah', key: 'quantity', width: 12 },
    { header: 'Harga Satuan (Rp)', key: 'unitPrice', width: 22 },
    { header: 'Total (Rp)', key: 'total', width: 22 },
    { header: 'Status', key: 'status', width: 26 },
    { header: 'Tanggal Kebutuhan', key: 'requiredDate', width: 22 },
    { header: 'Satuan', key: 'unit', width: 14 },
    { header: 'File invoice', key: 'invoice', width: 28 },
    { header: 'Tautan invoice', key: 'invoiceUrl', width: 42 },
    { header: 'Tanggal Pengajuan (WIB)', key: 'submittedDate', width: 24 },
    { header: 'Total invoice (Rp)', key: 'invoiceAmount', width: 22 },
    { header: 'Tanggal invoice', key: 'invoiceDate', width: 22 },
    { header: 'Status pengajuan', key: 'submissionStatus', width: 22 },
    { header: 'No. invoice', key: 'invoiceNumber', width: 26 },
    { header: 'Tautan barang', key: 'url', width: 42 },
  ];
  rows.forEach((row) =>
    sheet.addRow({
      item: row.item,
      owner: resolveRequestOwnerName(row, data),
      research: resolveRequestResearchName(row, data),
      quantity: row.quantity,
      unitPrice: Number(row.unitPrice),
      total: requestTotal(row).toNumber(),
      status: statusLabels[row.status],
      requiredDate: row.requiredDate,
      unit: row.unit,
      invoice: row.invoice?.file?.name ?? '',
      invoiceUrl: row.invoice?.url ?? '',
      submittedDate: wibDay(row.createdAt),
      invoiceAmount: row.invoice?.amount ? Number(row.invoice.amount) : null,
      invoiceDate: row.invoice?.invoiceDate ?? '',
      submissionStatus: submissionStatusLabels[row.submissionStatus],
      invoiceNumber: row.invoice?.number ?? '',
      url: row.url ?? '',
    }),
  );
  sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF176B43' } };
  sheet.getColumn('unitPrice').numFmt = '#,##0.00';
  sheet.getColumn('invoiceAmount').numFmt = '#,##0.00';
  sheet.getColumn('total').numFmt = '#,##0.00';
  sheet.autoFilter = { from: 'A1', to: 'Q1' };
  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  // Sheet kedua: Format Impor STAS-RG (10+2 kolom siap di-import ulang)
  const importSheet = workbook.addWorksheet('Format Impor STAS-RG');
  importSheet.columns = [
    { header: 'NO', key: 'no', width: 8 },
    { header: 'TANGGAL', key: 'date', width: 16 },
    { header: 'NAMA BARANG', key: 'item', width: 34 },
    { header: 'JUMLAH BARANG', key: 'quantity', width: 16 },
    { header: 'HARGA SATUAN', key: 'unitPrice', width: 20 },
    { header: 'HARGA TOTAL', key: 'total', width: 20 },
    { header: 'HARGA TOTAL INVOICE', key: 'invoiceAmount', width: 22 },
    { header: 'LINK BARANG', key: 'url', width: 40 },
    { header: 'PEMBELIAN (DONE)', key: 'done', width: 18 },
    { header: 'LINK INVOICE', key: 'invoiceUrl', width: 40 },
    { header: 'PENGAJU', key: 'owner', width: 28 },
    { header: 'JENIS RISET', key: 'research', width: 28 },
  ];
  rows.forEach((row, index) => {
    const totalNum = requestTotal(row).toNumber();
    const isDone = row.status === 'completed';
    const invAmount = row.invoice?.amount
      ? Number(row.invoice.amount)
      : isDone
        ? totalNum
        : 0;
    importSheet.addRow({
      no: index + 1,
      date: row.requiredDate || wibDay(row.createdAt),
      item: row.item,
      quantity: row.quantity,
      unitPrice: Number(row.unitPrice),
      total: totalNum,
      invoiceAmount: invAmount,
      url: row.url ?? '',
      done: isDone ? 'TRUE' : 'FALSE',
      invoiceUrl: row.invoice?.url ?? '',
      owner: resolveRequestOwnerName(row, data),
      research: resolveRequestResearchName(row, data),
    });
  });
  importSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  importSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF176B43' } };
  importSheet.getColumn('unitPrice').numFmt = '#,##0.00';
  importSheet.getColumn('total').numFmt = '#,##0.00';
  importSheet.getColumn('invoiceAmount').numFmt = '#,##0.00';
  importSheet.autoFilter = { from: 'A1', to: 'L1' };
  importSheet.views = [{ state: 'frozen', ySplit: 1 }];

  const info = workbook.addWorksheet('Informasi ekspor');
  info.addRows([
    ['STAS-RG Pembelian Barang'],
    ['Jenis Riset', context?.researchName ?? 'Semua Jenis Riset'],
    ['Pengaju', context?.ownerName ?? 'Sesuai masing-masing riset'],
    ['Tanggal awal (WIB)', context?.range?.from ?? 'Semua tanggal'],
    ['Tanggal akhir (WIB)', context?.range?.to ?? 'Semua tanggal'],
    ['Filter dan urutan', context?.filters ?? ''],
    ['Jumlah request', rows.length],
    [
      'Catatan',
      'File ini dapat langsung diimpor kembali melalui menu Impor Data.',
    ],
  ]);
  return new Uint8Array(await workbook.xlsx.writeBuffer());
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(';') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function buildRequestCsv(rows: DemoRequest[], data: DemoSnapshot): string {
  if (currentUser()?.role !== 'admin') throw new Error('Ekspor hanya tersedia untuk Admin.');
  const headers = [
    'NO',
    'TANGGAL',
    'NAMA BARANG',
    'JUMLAH BARANG',
    'HARGA SATUAN',
    'HARGA TOTAL',
    'HARGA TOTAL INVOICE',
    'LINK BARANG',
    'PEMBELIAN (DONE)',
    'LINK INVOICE',
    'PENGAJU',
    'JENIS RISET',
  ];
  const lines = [headers.join(';')];
  rows.forEach((row, index) => {
    const totalNum = requestTotal(row).toNumber();
    const isDone = row.status === 'completed';
    const invAmount = row.invoice?.amount
      ? Number(row.invoice.amount)
      : isDone
        ? totalNum
        : 0;
    const cells = [
      index + 1,
      row.requiredDate || wibDay(row.createdAt),
      row.item,
      row.quantity,
      Number(row.unitPrice),
      totalNum,
      invAmount,
      row.url ?? '',
      isDone ? 'TRUE' : 'FALSE',
      row.invoice?.url ?? '',
      resolveRequestOwnerName(row, data),
      resolveRequestResearchName(row, data),
    ];
    lines.push(cells.map(escapeCsvCell).join(';'));
  });
  return lines.join('\r\n');
}

export async function downloadRequests(
  rows: DemoRequest[],
  data: DemoSnapshot,
  context?: ExportContext,
  filenamePrefix?: string,
) {
  const bytes = await buildRequestWorkbook(rows, data, context);
  const url = URL.createObjectURL(
    new Blob([bytes], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
  );
  const prefix = filenamePrefix ? filenamePrefix : 'pembelian-barang';
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${prefix}-${wibDay()}.xlsx`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadRequestsCsv(
  rows: DemoRequest[],
  data: DemoSnapshot,
  filenamePrefix?: string,
) {
  const csvContent = buildRequestCsv(rows, data);
  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const prefix = filenamePrefix ? filenamePrefix : 'pembelian-barang';
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${prefix}-${wibDay()}.csv`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
