import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { inferMapping, mapRabRows, mappedItems, parseAmount, parseRabSource } from './rab-parser';
import { rabItemInputSchema } from './model';
describe('parser RAB', () => {
  it('membaca CSV berpetik, delimiter titik koma dan angka Indonesia', async () => {
    const sheets = await parseRabSource(
      new File(
        [
          'Nama barang;Jumlah;Satuan;Harga satuan;Keterangan\n"Sensor; presisi";2;set;"1.250.000,50";"Dua, sensor"',
        ],
        'contoh.csv',
      ),
    );
    const sheet = sheets[0];
    if (!sheet) throw new Error('CSV kosong');
    expect(mappedItems(sheet, inferMapping(sheet.headers), 'id')[0]).toMatchObject({
      name: 'Sensor; presisi',
      quantity: 2,
      unitPrice: '1250000.50',
      notes: 'Dua, sensor',
    });
  });
  it('mempertahankan nilai numerik XLSX dan hasil formula tersimpan tanpa menjalankannya', async () => {
    const book = new ExcelJS.Workbook();
    for (const name of ['Utama', 'Tambahan']) {
      const sheet = book.addWorksheet(name);
      sheet.addRow(['Barang', 'Jumlah', 'Harga']);
      sheet.addRow(['Sensor', 2, 1250.5]);
      sheet.addRow(['Tanpa cache', 1, { formula: '1+2' }]);
    }
    const bytes = new Uint8Array(await book.xlsx.writeBuffer());
    const sheets = await parseRabSource(new File([bytes], 'contoh.xlsx'));
    expect(sheets.map((item) => item.name)).toEqual(['Utama', 'Tambahan']);
    const sheet = sheets[0];
    if (!sheet) throw new Error('XLSX kosong');
    const rows = mappedItems(sheet, inferMapping(sheet.headers), 'id');
    expect(rows[0]?.unitPrice).toBe('1250.5');
    expect(rabItemInputSchema.safeParse(rows[1]).success).toBe(false);
  });
  it('menolak pemetaan wajib yang hilang dan lebih dari 1.000 baris', async () => {
    expect(() => mappedItems({ name: 'CSV', headers: [], rows: [] }, new Map(), 'id')).toThrow(
      /Petakan/,
    );
    await expect(
      parseRabSource(
        new File(['Barang,Jumlah,Harga\n' + 'Sensor,1,100\n'.repeat(1001)], 'besar.csv'),
      ),
    ).rejects.toHaveProperty('message', expect.stringMatching(/1.000/));
    expect(parseAmount(1250.5, 'id')).toBe('1250.5');
    expect(() => parseAmount('1.23.456', 'id')).toThrow(/Format/);
    expect(() => parseAmount('1,250.50', 'id')).toThrow(/Format/);
    const invalid = mappedItems(
      { name: 'CSV', headers: ['Barang', 'Jumlah', 'Harga'], rows: [['Sensor', 1, '1.50']] },
      inferMapping(['Barang', 'Jumlah', 'Harga']),
      'id',
    );
    expect(rabItemInputSchema.safeParse(invalid[0]).success).toBe(false);
  });
  it('membaca format RAB RIIM: judul bertingkat, kelompok, subtotal, volume × frekuensi', async () => {
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet('RAB Tahun #1');
    sheet.getCell('J1').value = 'TAHUN 2025';
    sheet.getCell('A3').value = 'Judul Riset';
    sheet.getCell('C3').value = ': Smart Skin';
    const header = 'Komponen Biaya Riset/ Aktivitas Riset/\nJustifikasi Kebutuhan';
    const titles = [header, header, header, 'Indikator Kinerja Riset/ LUARAN', 'Volume'];
    const rest = ['Frekuensi', 'Harga Satuan (Rp)', 'Satuan', 'Jumlah'];
    sheet.getRow(10).values = [...titles, ...rest, 'Proporsi Pendanaan', 'Proporsi Pendanaan'];
    sheet.getRow(11).values = [...titles, ...rest, 'LPDP', 'Mitra'];
    sheet.getRow(12).values = [...titles, ...rest, 'Tahun I', 'Tahun I'];
    sheet.getRow(13).values = ['A.', 'Pengadaan Bahan', 'Pengadaan Bahan'];
    sheet.getRow(14).values = [
      'A.1',
      'Pembelian Bahan',
      'Pembelian Bahan',
      { richText: [{ text: 'Tuliskan luaran' }] },
    ];
    sheet.getRow(15).values = [
      null,
      1,
      'Flex Sensor',
      'Prototype',
      75,
      1,
      450000,
      'buah',
      { formula: 'E15*F15*G15', result: 33750000 },
    ];
    sheet.getRow(16).values = [null, 2, 'Snack', 'Rapat', 20, 8, 22000, 'orang'];
    sheet.getRow(18).values = [null, 'Sub Total A.1', null, null, null, null, null, null, 1];
    sheet.getRow(19).values = ['TOTAL BIAYA', 'TOTAL BIAYA', 'TOTAL BIAYA', 'TOTAL BIAYA'];
    const bytes = new Uint8Array(await book.xlsx.writeBuffer());
    const [parsed] = await parseRabSource(new File([bytes], 'riim.xlsx'));
    if (!parsed) throw new Error('XLSX kosong');
    expect(parsed.headerRow).toBe(10);
    const mapping = inferMapping(parsed.headers, parsed.rows);
    expect(mapping.get('name')).toBe(2);
    expect(mapping.get('quantity')).toBe(4);
    expect(mapping.get('frequency')).toBe(5);
    expect(mapping.get('unitPrice')).toBe(6);
    expect(mapping.get('unit')).toBe(7);
    expect(mapping.get('notes')).toBe(3);
    const { items, skipped } = mapRabRows(parsed, mapping, 'standard');
    expect(skipped).toBe(4);
    expect(items).toEqual([
      {
        name: 'Flex Sensor',
        quantity: 75,
        unit: 'buah',
        unitPrice: '450000',
        notes: 'A.1 Pembelian Bahan · Prototype',
      },
      {
        name: 'Snack',
        quantity: 160,
        unit: 'orang',
        unitPrice: '22000',
        notes: 'A.1 Pembelian Bahan · Rapat · Volume 20 × frekuensi 8',
      },
    ]);
    expect(items.every((item) => rabItemInputSchema.safeParse(item).success)).toBe(true);
  });
});
