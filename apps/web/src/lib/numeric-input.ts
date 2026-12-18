// Pemformatan input angka berkonvensi id-ID: titik = ribuan, koma = desimal.
// Nilai kanonik (`canonical`) memakai titik desimal dan tanpa pemisah ribuan, sehingga lolos `moneySchema`.

export interface ParsedNumeric {
  canonical: string;
  display: string;
}

// BigInt menjaga presisi bilangan besar (tanpa konversi ke float); id-ID memakai titik sebagai pemisah ribuan.
const groupThousands = (digits: string) =>
  digits === '' ? '' : new Intl.NumberFormat('id-ID').format(BigInt(digits));

// Membuang nol di depan, tetapi menyisakan satu nol bila seluruhnya nol.
const stripLeadingZeros = (digits: string) => digits.replace(/^0+(?=\d)/, '');

export function parseMoneyInput(
  raw: string,
  options: { maxFractionDigits?: 0 | 2; maxIntegerDigits?: number } = {},
): ParsedNumeric {
  const maxFractionDigits = options.maxFractionDigits ?? 2;
  const maxIntegerDigits = options.maxIntegerDigits ?? 16;
  const cleaned = raw.replace(/[^\d,]/g, '');
  const commaIndex = cleaned.indexOf(',');
  const hasComma = maxFractionDigits > 0 && commaIndex >= 0;
  const integerSource = commaIndex >= 0 ? cleaned.slice(0, commaIndex) : cleaned;
  const fractionSource = commaIndex >= 0 ? cleaned.slice(commaIndex + 1).replace(/,/g, '') : '';

  // Tanpa desimal, digit setelah koma dianggap bagian bilangan bulat ("12,5" → 125).
  const integerDigits = maxFractionDigits === 0 ? cleaned.replace(/,/g, '') : integerSource;
  let integer = stripLeadingZeros(integerDigits).slice(0, maxIntegerDigits);
  if (integer === '' && !hasComma) return { canonical: '', display: '' };
  if (integer === '') integer = '0';

  const fraction = hasComma ? fractionSource.slice(0, maxFractionDigits) : '';
  return {
    canonical: fraction ? `${integer}.${fraction}` : integer,
    display: groupThousands(integer) + (hasComma ? `,${fraction}` : ''),
  };
}

// Menampilkan nilai kanonik dari server/form; ".00" yang seluruhnya nol disembunyikan.
export function formatMoneyValue(canonical: string): string {
  if (canonical === '') return '';
  // Teks yang bukan angka kanonik (mis. sel CSV tidak valid) ditampilkan apa adanya agar tidak crash.
  const [integer = '', fraction = '', ...extra] = canonical.split('.');
  if (extra.length > 0 || !/^\d+$/.test(integer) || !/^\d*$/.test(fraction)) return canonical;
  const trimmed = fraction.replace(/0+$/, '');
  return groupThousands(integer) + (trimmed ? `,${trimmed}` : '');
}

export function parseIntegerInput(
  raw: string,
  maxDigits = 9,
): { value: number | null; display: string } {
  const digits = stripLeadingZeros(raw.replace(/\D/g, '')).slice(0, maxDigits);
  return digits === '' ? { value: null, display: '' } : { value: Number(digits), display: digits };
}

// Menghitung posisi kursor baru: kursor tetap berada setelah jumlah digit/koma yang sama
// dengan sebelum pemformatan.
export function caretAfterFormat(
  rawBefore: string,
  caretBefore: number,
  displayAfter: string,
): number {
  const significant = (rawBefore.slice(0, caretBefore).match(/[\d,]/g) ?? []).length;
  if (significant === 0) return 0;
  let seen = 0;
  for (let index = 0; index < displayAfter.length; index += 1) {
    if (/[\d,]/.test(displayAfter.charAt(index))) seen += 1;
    if (seen === significant) return index + 1;
  }
  return displayAfter.length;
}
