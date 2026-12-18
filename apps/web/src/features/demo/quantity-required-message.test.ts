import { describe, expect, it } from 'vitest';
import { rabItemInputSchema, requestInputSchema } from './model';

describe('pesan jumlah kosong', () => {
  it('request: jumlah kosong (NaN) memberi pesan berbahasa Indonesia', () => {
    const result = requestInputSchema.shape.quantity.safeParse(Number.NaN);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Jumlah wajib diisi.');
  });

  it('baris RAB: jumlah kosong (NaN) memberi pesan berbahasa Indonesia', () => {
    const result = rabItemInputSchema.shape.quantity.safeParse(Number.NaN);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe('Jumlah wajib diisi.');
  });
});
