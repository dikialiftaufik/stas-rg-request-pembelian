import Decimal from 'decimal.js';
import { z } from 'zod';
import type { RabItemInput } from './model';
import { fileBytes } from './attachment-db';

export type RawCell = string | number | null;
/** `headerRow` adalah nomor baris (1-based) tempat judul kolom ditemukan pada file sumber. */
export type RawSheet = {
  name: string;
  headers: string[];
  rows: RawCell[][];
  headerRow?: number | undefined;
};
export const fields = ['name', 'quantity', 'frequency', 'unit', 'unitPrice', 'notes'] as const;
export type RabField = (typeof fields)[number];
export type ColumnMapping = Map<RabField, number | null>;
/** Alias diurutkan berdasarkan prioritas; alias lebih awal menang bila beberapa kolom cocok. */
const aliases = new Map<RabField, string[]>([
  [
    'name',
    [
      'nama barang',
      'barang',
      'item',
      'nama',
      'uraian',
      'rincian',
      'komponen biaya',
      'komponen',
      'deskripsi',
    ],
  ],
  ['quantity', ['volume', 'qty', 'quantity', 'kuantitas', 'jumlah barang', 'jumlah']],
  ['frequency', ['frekuensi', 'frequency', 'freq']],
  ['unit', ['satuan', 'unit', 'uom']],
  ['unitPrice', ['harga satuan', 'harga', 'unit price', 'price']],
  ['notes', ['keterangan', 'catatan', 'notes', 'spesifikasi', 'indikator kinerja', 'luaran']],
]);
const normalizeHeader = (header: string) =>
  ` ${header
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;
function headerScore(field: RabField, header: string): number | null {
  const normalized = normalizeHeader(header);
  if (field === 'unitPrice' && /\b(total|jumlah)\b/.test(normalized)) return null;
  const list = aliases.get(field) ?? [];
  for (const [index, alias] of list.entries()) {
    if (normalized.trim() === alias) return index;
  }
  for (const [index, alias] of list.entries()) {
    if (normalized.includes(` ${alias} `)) return 100 + index;
  }
  return null;
}
const isText = (cell: RawCell) => typeof cell === 'string' && cell.trim() !== '';
const isEmpty = (cell: RawCell) => cell === null || (typeof cell === 'string' && !cell.trim());
const sectionCode = /^[A-Z][.\d]*$/;
const totalLabel = {
  test: (text: string) => /^total\b/i.test(text) || /^sub[\s-]*total\b/i.test(text),
};
/** Banyak sel teks deskriptif (bukan kode/subtotal) pada kolom, untuk memilih kolom nama barang. */
function textRichness(rows: RawCell[][], column: number) {
  return rows.filter((row) => {
    const cell = row.at(column) ?? null;
    return (
      isText(cell) &&
      !sectionCode.test(String(cell).trim()) &&
      !totalLabel.test(String(cell).trim())
    );
  }).length;
}
export function inferMapping(headers: string[], rows: RawCell[][] = []): ColumnMapping {
  const candidates: { field: RabField; column: number; score: number; richness: number }[] = [];
  for (const field of fields)
    headers.forEach((header, column) => {
      const score = headerScore(field, header);
      if (score !== null)
        candidates.push({
          field,
          column,
          score,
          richness: field === 'name' ? textRichness(rows, column) : 0,
        });
    });
  candidates.sort((a, b) => a.score - b.score || b.richness - a.richness || a.column - b.column);
  const mapping: ColumnMapping = new Map(fields.map((field) => [field, null]));
  const used = new Set<number>();
  for (const candidate of candidates) {
    if (mapping.get(candidate.field) !== null || used.has(candidate.column)) continue;
    mapping.set(candidate.field, candidate.column);
    used.add(candidate.column);
  }
  return mapping;
}
export function parseAmount(value: RawCell, locale: 'id' | 'standard'): string {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Angka tidak valid.');
    return new Decimal(value).toFixed();
  }
  const raw = String(value ?? '')
    .trim()
    .replace(/^Rp\s*/i, '');
  const decimalSeparator = locale === 'id' ? ',' : '.';
  const groupingSeparator = locale === 'id' ? '.' : ',';
  const parts = raw.split(decimalSeparator);
  const whole = parts[0] ?? '';
  const decimals = parts[1];
  const groups = whole.split(groupingSeparator);
  const digits = (text: string) => /^\d+$/.test(text);
  const wholeValid =
    groups.length === 1
      ? digits(whole)
      : groups.every(
          (group, index) =>
            digits(group) &&
            (index === 0 ? group.length >= 1 && group.length <= 3 : group.length === 3),
        );
  if (
    raw.length > 100 ||
    parts.length > 2 ||
    !wholeValid ||
    (decimals !== undefined && (!digits(decimals) || decimals.length > 2))
  )
    throw new Error('Format angka tidak sesuai.');
  return locale === 'id' ? raw.replaceAll('.', '').replace(',', '.') : raw.replaceAll(',', '');
}
export type MappedRab = { items: RabItemInput[]; skipped: number };
/**
 * Memetakan baris worksheet menjadi barang RAB. Baris kosong, judul kelompok (mis. "A.1 Pembelian
 * Bahan"), subtotal, dan total dilewati. Judul kelompok terakhir dicatat ke keterangan barang.
 * Bila kolom frekuensi dipetakan, jumlah = volume × frekuensi (format RAB RIIM/LPDP).
 */
export function mapRabRows(
  sheet: RawSheet,
  mapping: ColumnMapping,
  locale: 'id' | 'standard',
): MappedRab {
  for (const field of ['name', 'quantity', 'unitPrice'] as const)
    if (mapping.get(field) === null || mapping.get(field) === undefined)
      throw new Error('Petakan nama barang, jumlah, dan harga satuan terlebih dahulu.');
  const nameIndex = mapping.get('name') ?? 0;
  const nameHeader = sheet.headers.at(nameIndex)?.trim() ?? '';
  const items: RabItemInput[] = [];
  let skipped = 0;
  let section = '';
  for (const row of sheet.rows) {
    const cell = (field: RabField): RawCell => {
      const index = mapping.get(field);
      return index === null || index === undefined ? null : (row.at(index) ?? null);
    };
    const name = String(cell('name') ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    const rawQuantity = cell('quantity');
    const rawPrice = cell('unitPrice');
    if (
      row.every(isEmpty) ||
      totalLabel.test(name) ||
      (name !== '' && name === nameHeader.replace(/\s+/g, ' '))
    ) {
      skipped++;
      continue;
    }
    if (isEmpty(rawQuantity) && isEmpty(rawPrice)) {
      if (name) {
        const code = row
          .slice(0, nameIndex)
          .map((value) => String(value ?? '').trim())
          .find((value) => sectionCode.test(value));
        section = code ? `${code} ${name}` : name;
      }
      skipped++;
      continue;
    }
    let price: string;
    let quantity: number;
    try {
      price = parseAmount(rawPrice, locale);
      if (typeof rawPrice === 'number') price = new Decimal(price).toDecimalPlaces(2).toFixed();
    } catch {
      const raw = String(rawPrice ?? '');
      price = raw ? `${raw} (format tidak sesuai)` : '';
    }
    let detail = '';
    try {
      const volume = new Decimal(parseAmount(rawQuantity, locale));
      const rawFrequency = cell('frequency');
      const frequency = isEmpty(rawFrequency)
        ? new Decimal(1)
        : new Decimal(parseAmount(rawFrequency, locale));
      quantity = volume.times(frequency).toNumber();
      if (!frequency.eq(1))
        detail = `Volume ${volume.toFixed()} × frekuensi ${frequency.toFixed()}`;
    } catch {
      quantity = Number.NaN;
    }
    const notes = String(cell('notes') ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    items.push({
      name,
      quantity,
      unit: String(cell('unit') ?? 'unit').trim() || 'unit',
      unitPrice: price,
      notes: [section, notes, detail].filter(Boolean).join(' · '),
    });
  }
  return { items, skipped };
}
export function mappedItems(
  sheet: RawSheet,
  mapping: ColumnMapping,
  locale: 'id' | 'standard',
): RabItemInput[] {
  return mapRabRows(sheet, mapping, locale).items;
}
function asCell(value: unknown): RawCell {
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (value && typeof value === 'object' && 'result' in value) return asCell(value.result);
  if (value && typeof value === 'object' && 'richText' in value && Array.isArray(value.richText))
    return value.richText
      .map((part: unknown) =>
        part && typeof part === 'object' && 'text' in part ? String(part.text) : '',
      )
      .join('');
  if (value && typeof value === 'object' && 'text' in value && typeof value.text === 'string')
    return value.text;
  return null;
}
/**
 * Mencari baris judul kolom pada 30 baris pertama (RAB resmi sering diawali informasi riset), lalu
 * menggabungkan judul bertingkat hasil merge cell (mis. "Proporsi Pendanaan / LPDP / Tahun I").
 */
function buildSheet(name: string, rows: RawCell[][], rowNumbers: number[]): RawSheet {
  let start = 0;
  let best = 0;
  for (const [index, row] of rows.slice(0, 30).entries()) {
    const headers = row.map((cell) => String(cell ?? ''));
    const matched = fields.filter((field) =>
      headers.some((header) => headerScore(field, header) !== null),
    );
    const usable = matched.includes('quantity') || matched.includes('unitPrice');
    if (usable && matched.length > best) {
      best = matched.length;
      start = index;
    }
  }
  if (best < 2) start = 0;
  const first = rows.at(start) ?? [];
  let end = start;
  while (end + 1 < rows.length) {
    const next = rows.at(end + 1) ?? [];
    const continues =
      !next.some((cell) => typeof cell === 'number') &&
      next.some((cell, column) => isText(cell) && cell === first.at(column));
    if (!continues) break;
    end++;
  }
  const headerRows = rows.slice(start, end + 1);
  const width = Math.max(0, ...headerRows.map((row) => row.length));
  const headers = Array.from({ length: width }, (_, column) => {
    const parts = headerRows
      .map((row) =>
        String(row.at(column) ?? '')
          .replace(/\s+/g, ' ')
          .trim(),
      )
      .filter(Boolean);
    return [...new Set(parts)].join(' / ') || `Kolom ${column + 1}`;
  });
  return { name, headers, rows: rows.slice(end + 1), headerRow: rowNumbers.at(start) ?? 1 };
}
export async function parseRabSource(file: File): Promise<RawSheet[]> {
  const bytes = await fileBytes(file);
  if (file.name.toLowerCase().endsWith('.csv')) {
    const { default: Papa } = await import('papaparse');
    const result = Papa.parse<string[]>(new TextDecoder().decode(bytes), {
      skipEmptyLines: 'greedy',
      preview: 1002,
    });
    if (result.errors.length)
      throw new Error('CSV tidak dapat dibaca. Periksa tanda kutip dan pemisah kolom.');
    const [header, ...rows] = result.data;
    if (!header || !rows.length) throw new Error('CSV belum berisi judul kolom dan barang.');
    if (rows.length > 1000)
      throw new Error('Maksimal 1.000 barang per impor. Pisahkan file menjadi beberapa bagian.');
    return [
      buildSheet(
        'CSV',
        result.data,
        result.data.map((_, index) => index + 1),
      ),
    ];
  }
  const { default: ExcelJS } = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(bytes);
  return workbook.worksheets
    .map((sheet) => {
      const rows: RawCell[][] = [];
      const rowNumbers: number[] = [];
      sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
        if (rows.length > 1000) throw new Error('Maksimal 1.000 barang per worksheet.');
        const cells: RawCell[] = [];
        if (row.cellCount > 100)
          throw new Error('Maksimal 100 kolom per worksheet. Gunakan template RAB.');
        for (let column = 1; column <= row.cellCount; column++)
          cells.push(asCell(row.getCell(column).value));
        rows.push(cells);
        rowNumbers.push(rowNumber);
      });
      return buildSheet(sheet.name, rows, rowNumbers);
    })
    .filter((sheet) => sheet.rows.length > 0);
}
const resultSchema = z.array(
  z.object({
    name: z.string(),
    headers: z.array(z.string()),
    rows: z.array(z.array(z.union([z.string(), z.number(), z.null()]))),
    headerRow: z.number().int().positive().optional(),
  }),
);
export async function parseRabInWorker(file: File, signal: AbortSignal): Promise<RawSheet[]> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./rab-worker.ts', import.meta.url), { type: 'module' });
    const stop = () => {
      worker.terminate();
      signal.removeEventListener('abort', abort);
    };
    const abort = () => {
      stop();
      reject(new DOMException('Impor dibatalkan', 'AbortError'));
    };
    signal.addEventListener('abort', abort, { once: true });
    worker.onmessage = (event: MessageEvent<unknown>) => {
      stop();
      const data = event.data;
      if (data && typeof data === 'object' && 'sheets' in data) {
        const parsed = resultSchema.safeParse(data.sheets);
        if (parsed.success) {
          resolve(parsed.data);
          return;
        }
      }
      reject(
        new Error(
          data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
            ? data.error
            : 'File tidak dapat dibaca. Gunakan template CSV/XLSX.',
        ),
      );
    };
    worker.onerror = () => {
      stop();
      reject(new Error('File tidak dapat diproses. Coba gunakan template CSV/XLSX.'));
    };
    worker.postMessage(file);
  });
}
