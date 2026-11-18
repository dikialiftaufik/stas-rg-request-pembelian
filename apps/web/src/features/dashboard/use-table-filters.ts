import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { matchesFilters, parseTableFilters, serializeTableFilters } from './table-filtering';
import type { FilterColumn, FilterRule } from './table-filtering';

export function useTableFilters<Row>(
  tableId: string,
  columns: ReadonlyArray<FilterColumn<Row>>,
  options: {
    local?: boolean;
    pageKey?: string;
    legacy?: Record<string, string>;
  } = {},
) {
  const [params, setParams] = useSearchParams();
  const [localRules, setLocalRules] = useState<FilterRule[]>([]);
  const key = `filters.${tableId}`;
  const parsed = parseTableFilters(params.get(key), columns);
  const legacy: FilterRule[] = [];
  if (!params.has(key))
    for (const [parameter, field] of Object.entries(options.legacy ?? {})) {
      const value = params.get(parameter);
      const column = columns.find((item) => item.id === field);
      if (value && column)
        legacy.push({
          field,
          op: column.type === 'enum' ? 'in' : 'contains',
          value: column.type === 'enum' ? [value] : value,
        });
    }
  if (!params.has(key) && tableId === 'requests' && params.get('from') && params.get('to'))
    legacy.push({
      field: 'createdAt',
      op: 'between',
      value: [params.get('from')!, params.get('to')!],
    });
  const legacyParsed = parseTableFilters(serializeTableFilters(legacy), columns);
  const rules = options.local ? localRules : params.has(key) ? parsed.rules : legacyParsed.rules;
  function change(next: FilterRule[]) {
    if (options.local) {
      setLocalRules(next);
      return;
    }
    const updated = new URLSearchParams(params);
    updated.set(key, serializeTableFilters(next));
    if (tableId === 'requests') {
      updated.delete('from');
      updated.delete('to');
    }
    updated.delete(options.pageKey ?? 'page');
    for (const old of Object.keys(options.legacy ?? {})) updated.delete(old);
    setParams(updated, { replace: true });
  }
  return {
    rules,
    error: options.local ? '' : params.has(key) ? parsed.error : legacyParsed.error,
    columns,
    apply: (rule: FilterRule) =>
      change([...rules.filter((item) => item.field !== rule.field), rule]),
    remove: (field: string) => change(rules.filter((rule) => rule.field !== field)),
    clear: () => change([]),
    filter: (rows: Row[]) => rows.filter((row) => matchesFilters(row, rules, columns)),
  };
}
