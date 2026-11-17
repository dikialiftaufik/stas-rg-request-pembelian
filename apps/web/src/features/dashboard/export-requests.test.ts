import { beforeEach, describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { buildRequestCsv, buildRequestWorkbook } from './export-requests';
import { parseCsvText, parseRawTableRows } from './request-import-parser';
import {
  currentUser,
  getSnapshot,
  importRequestsToStore,
  loginDemo,
  saveResearch,
  saveUser,
  scopedRequests,
} from '../demo/store';

describe('ekspor workbook & csv', () => {
  beforeEach(() => {
    loginDemo('admin@gmail.com', 'admin123');
    const researchId = saveResearch({
      name: 'Riset IoT Pertanian',
      description: 'Sensor kelembaban tanah otomatis',
      allocated: '50000000',
    });
    saveUser({
      name: 'Budi Santoso',
      identifier: '1202220011',
      email: 'budi@stas-rg.ac.id',
      role: 'pengaju',
      researchIds: [researchId],
    });
    importRequestsToStore({
      researchId,
      sourceName: 'Data Uji Ekspor',
      rows: [
        {
          item: 'Oscilloscope Digital',
          quantity: 1,
          unitPrice: '12500000',
          date: '2026-09-10',
          url: 'https://tokopedia.com/oscilloscope',
          completed: false,
          notes: '',
        },
        {
          item: 'Modul Sensor LoRa',
          quantity: 2,
          unitPrice: '750000',
          date: '2026-09-11',
          url: 'https://tokopedia.com/lora',
          completed: false,
          notes: '',
        },
        {
          item: 'Power Supply Terprogram',
          quantity: 1,
          unitPrice: '3200000',
          date: '2026-09-12',
          url: 'https://tokopedia.com/psu',
          completed: true,
          invoiceAmount: '3200000',
          invoiceUrl: 'https://drive.google.com/invoice-psu',
          notes: 'Sudah lunas',
        },
      ],
    });
  });

  it('menghasilkan XLSX yang dapat dibaca dengan urutan dan isi sesuai daftar serta memiliki sheet Format Impor STAS-RG', async () => {
    loginDemo('admin@gmail.com', 'admin123');
    const data = getSnapshot();
    const user = currentUser();
    if (!user) throw new Error('Akun tidak tersedia');
    const rows = scopedRequests(data, user)
      .filter((item) => item.status === 'pending_review')
      .slice(0, 2);
    const bytes = await buildRequestWorkbook(rows, data);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes.buffer);
    const sheet = workbook.getWorksheet('Pembelian Barang');
    expect(sheet?.rowCount).toBe(3);
    expect(sheet?.getCell('A2').value).toBe(rows[0]?.item);
    expect(sheet?.getCell('A3').value).toBe(rows[1]?.item);
    expect(sheet?.getCell('B2').value).toBe('Budi Santoso');
    expect(sheet?.getCell('C2').value).toBe('Riset IoT Pertanian');
    expect(sheet?.getCell('G2').value).toBe('Menunggu Persetujuan');

    const importSheet = workbook.getWorksheet('Format Impor STAS-RG');
    expect(importSheet?.rowCount).toBe(3);
    expect(importSheet?.getCell('C2').value).toBe(rows[0]?.item);
    expect(importSheet?.getCell('K2').value).toBe('Budi Santoso');
    expect(importSheet?.getCell('L2').value).toBe('Riset IoT Pertanian');

    // Pastikan sheet pertama ('Pembelian Barang') dapat di-import kembali oleh parser
    const matrix: unknown[][] = [];
    sheet?.eachRow({ includeEmpty: true }, (row) => {
      const vals: unknown[] = [];
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        vals[colNumber - 1] = cell.value;
      });
      matrix.push(vals);
    });
    const parsedFromExcel = parseRawTableRows(matrix);
    expect(parsedFromExcel.validRows.length).toBe(2);
    expect(parsedFromExcel.validRows[0]?.item).toBe(rows[0]?.item);
  });

  it('menghasilkan CSV yang menyertakan Pengaju & Jenis Riset dan dapat langsung di-import kembali', async () => {
    loginDemo('admin@gmail.com', 'admin123');
    const data = getSnapshot();
    const user = currentUser();
    if (!user) throw new Error('Akun tidak tersedia');
    const rows = scopedRequests(data, user).slice(0, 3);
    const csv = buildRequestCsv(rows, data);
    expect(csv).toContain('NAMA BARANG');
    expect(csv).toContain('PENGAJU');
    expect(csv).toContain('JENIS RISET');
    expect(csv).toContain('Budi Santoso');
    expect(csv).toContain('Riset IoT Pertanian');

    const parsed = await parseCsvText(csv);
    expect(parsed.validRows.length).toBe(3);
    expect(parsed.validRows[0]?.item).toBe(rows[0]?.item);
    expect(parsed.validRows[0]?.quantity).toBe(rows[0]?.quantity);
  });

  it('menolak ekspor dari Pengaju', async () => {
    loginDemo('pengaju@gmail.com', 'pengaju123');
    let workbookError = '';
    try {
      await buildRequestWorkbook([], getSnapshot());
    } catch (err) {
      workbookError = err instanceof Error ? err.message : String(err);
    }
    expect(workbookError).toMatch(/Admin/);
    expect(() => buildRequestCsv([], getSnapshot())).toThrow(/Admin/);
  });
});
