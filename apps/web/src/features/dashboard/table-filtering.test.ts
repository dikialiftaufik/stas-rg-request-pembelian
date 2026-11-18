import { describe, expect, it } from 'vitest';
import { attribute } from './table-filter-definitions';
import {
  matchesFilters,
  parseTableFilters,
  serializeTableFilters,
  validRule,
} from './table-filtering';
import type { FilterColumn, FilterRule } from './table-filtering';

type Row = {
  name: string;
  amount: string | null;
  count: number;
  createdAt: string;
  tags: string[];
  active: boolean;
};
const columns: FilterColumn<Row>[] = [
  attribute('name', 'Nama', 'text', (row) => row.name),
  attribute('amount', 'Nominal', 'money', (row) => row.amount),
  attribute('count', 'Jumlah', 'number', (row) => row.count),
  attribute('date', 'Tanggal', 'date', (row) => row.createdAt),
  attribute('tags', 'Riset', 'enum', (row) => row.tags, [
    { value: 'a', label: 'A' },
    { value: 'b', label: 'B' },
    { value: 'c', label: 'C' },
  ]),
  attribute('active', 'Aktif', 'boolean', (row) => row.active),
];
const row: Row = {
  name: '  Sensor Tekanan  ',
  amount: '10000.10',
  count: 2,
  createdAt: '2026-11-17T18:00:00.000Z',
  tags: ['a', 'b'],
  active: true,
};
describe('typed attribute filters', () => {
  it.each<[FilterRule, boolean]>([
    [{ field: 'name', op: 'contains', value: 'TEKANAN' }, true],
    [{ field: 'name', op: 'equals', value: 'sensor tekanan' }, true],
    [{ field: 'name', op: 'contains', value: 'lain' }, false],
    [{ field: 'name', op: 'is_empty' }, false],
    [{ field: 'amount', op: 'between', value: ['10000.10', '10000.10'] }, true],
    [{ field: 'amount', op: 'gte', value: '900' }, true],
    [{ field: 'amount', op: 'lte', value: '10000.09' }, false],
    [{ field: 'amount', op: 'eq', value: '10000.1' }, true],
    [{ field: 'count', op: 'eq', value: '2' }, true],
    [{ field: 'tags', op: 'in', value: ['c', 'b'] }, true],
    [{ field: 'tags', op: 'in', value: ['c'] }, false],
    [{ field: 'active', op: 'is_true' }, true],
    [{ field: 'active', op: 'is_false' }, false],
    [{ field: 'date', op: 'on', value: '2026-11-18' }, true],
    [{ field: 'date', op: 'before', value: '2026-11-18' }, false],
    [{ field: 'date', op: 'after', value: '2026-11-17' }, true],
    [{ field: 'date', op: 'between', value: ['2026-11-18', '2026-11-18'] }, true],
  ])('%j → %s', (rule, expected) => {
    expect(matchesFilters(row, [rule], columns)).toBe(expected);
  });
  it('uses AND across attributes, OR within enum selections, without mutating data', () => {
    const before = JSON.stringify(row);
    expect(
      matchesFilters(
        row,
        [
          { field: 'tags', op: 'in', value: ['b', 'c'] },
          { field: 'amount', op: 'gte', value: '10000.11' },
        ],
        columns,
      ),
    ).toBe(false);
    expect(JSON.stringify(row)).toBe(before);
  });
  it('distinguishes missing values from numeric zero', () => {
    expect(
      matchesFilters({ ...row, amount: null }, [{ field: 'amount', op: 'is_empty' }], columns),
    ).toBe(true);
    expect(
      matchesFilters({ ...row, amount: '0' }, [{ field: 'amount', op: 'is_not_empty' }], columns),
    ).toBe(true);
    expect(
      matchesFilters(
        { ...row, amount: null },
        [{ field: 'amount', op: 'lte', value: '10' }],
        columns,
      ),
    ).toBe(false);
  });
  it('rejects malformed or excessive payloads and unknown attributes/operators', () => {
    for (const raw of ['{', 'x'.repeat(8193), JSON.stringify({ version: 2, rules: [] })])
      expect(parseTableFilters(raw, columns).error).not.toBe('');
    const raw = serializeTableFilters([
      { field: 'amount', op: 'contains', value: '1' },
      { field: 'missing', op: 'eq', value: '1' },
    ]);
    expect(parseTableFilters(raw, columns).rules).toEqual([]);
    expect(parseTableFilters(raw, columns).error).not.toBe('');
  });
  it('roundtrips valid rules, removes duplicate attributes and validates ranges', () => {
    const rule: FilterRule = { field: 'amount', op: 'between', value: ['0.10', '10000.10'] };
    expect(parseTableFilters(serializeTableFilters([rule]), columns).rules).toEqual([rule]);
    expect(parseTableFilters(serializeTableFilters([rule, rule]), columns).rules).toHaveLength(1);
    expect(validRule({ ...rule, value: ['2', '1'] }, columns[1]!)).toBe(false);
    expect(validRule({ field: 'count', op: 'eq', value: '1.5' }, columns[2]!)).toBe(false);
    expect(validRule({ field: 'date', op: 'on', value: '2026-02-30' }, columns[3]!)).toBe(false);
  });
});
