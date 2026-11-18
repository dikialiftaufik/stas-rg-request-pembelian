import Decimal from 'decimal.js';
import { z } from 'zod';
import { wibDay } from './date-range';

export type FilterType = 'text' | 'enum' | 'number' | 'money' | 'date' | 'boolean';
export type FilterColumn<Row> = {
  id: string;
  label: string;
  type: FilterType;
  getValue: (row: Row) => unknown;
  options?: ReadonlyArray<{ value: string; label: string }>;
};
export const filterRuleSchema = z.object({
  field: z.string().min(1),
  op: z.enum([
    'contains',
    'equals',
    'in',
    'eq',
    'gte',
    'lte',
    'between',
    'on',
    'before',
    'after',
    'is_empty',
    'is_not_empty',
    'is_true',
    'is_false',
  ]),
  value: z.union([z.string().max(2000), z.array(z.string().max(2000)).max(100)]).optional(),
});
export type FilterRule = z.infer<typeof filterRuleSchema>;
const payloadSchema = z.object({ version: z.literal(1), rules: z.array(filterRuleSchema).max(32) });
const emptyOperators = ['is_empty', 'is_not_empty'] as const;
export function filterOperators(type: FilterType): FilterRule['op'][] {
  if (type === 'boolean') return ['is_true', 'is_false'];
  if (type === 'text') return ['contains', 'equals', ...emptyOperators];
  if (type === 'enum') return ['in', ...emptyOperators];
  if (type === 'date') return ['on', 'before', 'after', 'between', ...emptyOperators];
  return ['eq', 'gte', 'lte', 'between', ...emptyOperators];
}
function blank(value: unknown) {
  return (
    value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length)
  );
}
function numeric(value: unknown) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  try {
    const result = new Decimal(value);
    return result.isFinite() ? result : null;
  } catch {
    return null;
  }
}
export function validRule<Row>(rule: FilterRule, column: FilterColumn<Row>) {
  if (!filterOperators(column.type).includes(rule.op)) return false;
  if (['is_empty', 'is_not_empty', 'is_true', 'is_false'].includes(rule.op)) return true;
  const values = Array.isArray(rule.value) ? rule.value : [rule.value ?? ''];
  if (!values.length || values.some((value) => !value.trim())) return false;
  if (rule.op === 'between' && values.length !== 2) return false;
  if (column.type === 'date') {
    if (!values.every((value) => z.iso.date().safeParse(value).success)) return false;
    return rule.op !== 'between' || values[0]! <= values[1]!;
  }
  if (column.type === 'number' || column.type === 'money') {
    const numbers = values.map(numeric);
    if (numbers.some((value) => value === null)) return false;
    if (column.type === 'number' && numbers.some((value) => !value?.isInteger())) return false;
    return rule.op !== 'between' || numbers[0]!.lte(numbers[1]!);
  }
  if (column.type === 'enum' && column.options)
    return values.every((value) => column.options!.some((option) => option.value === value));
  return true;
}
export function parseTableFilters<Row>(
  raw: string | null,
  columns: ReadonlyArray<FilterColumn<Row>>,
) {
  if (!raw) return { rules: [] as FilterRule[], error: '' };
  try {
    if (raw.length > 8192) throw new Error('size');
    const parsed = payloadSchema.parse(JSON.parse(raw) as unknown);
    const used = new Set<string>();
    const rules = parsed.rules.filter((rule) => {
      const column = columns.find((item) => item.id === rule.field);
      if (!column || used.has(rule.field) || !validRule(rule, column)) return false;
      used.add(rule.field);
      return true;
    });
    return {
      rules,
      error: rules.length === parsed.rules.length ? '' : 'Sebagian filter tidak valid diabaikan.',
    };
  } catch {
    return {
      rules: [] as FilterRule[],
      error: 'Filter tidak valid diabaikan. Silakan pilih ulang.',
    };
  }
}
export function serializeTableFilters(rules: FilterRule[]) {
  return JSON.stringify({ version: 1, rules });
}
export function matchesFilters<Row>(
  row: Row,
  rules: ReadonlyArray<FilterRule>,
  columns: ReadonlyArray<FilterColumn<Row>>,
) {
  return rules.every((rule) => {
    const column = columns.find((item) => item.id === rule.field);
    if (!column) return true;
    const actual = column.getValue(row);
    if (rule.op === 'is_empty') return blank(actual);
    if (rule.op === 'is_not_empty') return !blank(actual);
    if (rule.op === 'is_true') return actual === true;
    if (rule.op === 'is_false') return actual === false;
    if (blank(actual)) return false;
    const expected = Array.isArray(rule.value) ? rule.value : [rule.value ?? ''];
    if (rule.op === 'in') {
      const values = Array.isArray(actual) ? actual : [actual];
      return values.some((value) => expected.includes(String(value)));
    }
    if (column.type === 'text') {
      const value = String(actual).toLocaleLowerCase('id').trim();
      const query = expected[0]!.toLocaleLowerCase('id').trim();
      return rule.op === 'equals' ? value === query : value.includes(query);
    }
    if (column.type === 'date') {
      const raw = String(actual);
      const value = raw.includes('T') ? wibDay(raw) : raw;
      if (!z.iso.date().safeParse(value).success) return false;
      if (rule.op === 'between') return value >= expected[0]! && value <= expected[1]!;
      if (rule.op === 'before') return value < expected[0]!;
      if (rule.op === 'after') return value > expected[0]!;
      return value === expected[0];
    }
    const value = numeric(actual);
    const lower = numeric(expected[0]);
    if (!value || !lower) return false;
    if (rule.op === 'between') {
      const upper = numeric(expected[1]);
      return !!upper && value.gte(lower) && value.lte(upper);
    }
    if (rule.op === 'gte') return value.gte(lower);
    if (rule.op === 'lte') return value.lte(lower);
    return value.eq(lower);
  });
}
