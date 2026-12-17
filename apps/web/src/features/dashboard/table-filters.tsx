import { useId, useState } from 'react';
import {
  AdjustmentsHorizontalIcon,
  CalendarIcon,
  CurrencyDollarIcon,
  HashtagIcon,
  MagnifyingGlassIcon,
  TagIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { MoneyInput } from '@/components/ui/money-input';
import { filterOperators, validRule } from './table-filtering';
import type { FilterColumn, FilterRule, FilterType } from './table-filtering';
import styles from './table-filters.module.css';

const labels = new Map<FilterRule['op'], string>(
  Object.entries({
    contains: 'Mengandung',
    equals: 'Sama dengan',
    in: 'Salah satu',
    eq: 'Sama dengan',
    gte: 'Minimal',
    lte: 'Maksimal',
    between: 'Di antara',
    on: 'Pada tanggal',
    before: 'Sebelum',
    after: 'Setelah',
    is_empty: 'Kosong',
    is_not_empty: 'Tidak kosong',
    is_true: 'Ya',
    is_false: 'Tidak',
  }) as Array<[FilterRule['op'], string]>,
);
type Props<Row> = {
  columns: ReadonlyArray<FilterColumn<Row>>;
  rules: FilterRule[];
  error?: string;
  apply: (rule: FilterRule) => void;
  remove: (field: string) => void;
  clear: () => void;
  disabled?: boolean;
  onApplied?: () => void;
};
function ColumnIcon({ type }: { type: FilterColumn<unknown>['type'] }) {
  const Icon =
    type === 'date'
      ? CalendarIcon
      : type === 'money'
        ? CurrencyDollarIcon
        : type === 'number'
          ? HashtagIcon
          : type === 'enum' || type === 'boolean'
            ? TagIcon
            : MagnifyingGlassIcon;
  return <Icon aria-hidden="true" />;
}
export function TableFilters<Row>({
  columns,
  rules,
  error,
  apply,
  remove,
  clear,
  disabled = false,
  onApplied,
}: Props<Row>) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [field, setField] = useState('');
  const [op, setOp] = useState<FilterRule['op']>('contains');
  const [value, setValue] = useState('');
  const [upper, setUpper] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [validation, setValidation] = useState('');
  const column = columns.find((item) => item.id === field);
  const list = columns.filter((item) =>
    item.label.toLocaleLowerCase('id').includes(search.toLocaleLowerCase('id').trim()),
  );
  function choose(next: FilterColumn<Row>) {
    const existing = rules.find((rule) => rule.field === next.id);
    setField(next.id);
    setOp(existing?.op ?? filterOperators(next.type)[0]!);
    setValue(
      typeof existing?.value === 'string'
        ? existing.value
        : Array.isArray(existing?.value)
          ? (existing.value[0] ?? '')
          : '',
    );
    setUpper(Array.isArray(existing?.value) ? (existing.value[1] ?? '') : '');
    setSelected(Array.isArray(existing?.value) ? existing.value : []);
    setValidation('');
  }
  function submit() {
    if (!column) return;
    const rule: FilterRule = {
      field,
      op,
      ...(['is_empty', 'is_not_empty', 'is_true', 'is_false'].includes(op)
        ? {}
        : { value: op === 'in' ? selected : op === 'between' ? [value, upper] : value }),
    };
    if (!validRule(rule, column)) {
      setValidation('Lengkapi nilai yang valid. Pastikan rentang awal tidak melebihi akhir.');
      return;
    }
    apply(rule);
    onApplied?.();
    setOpen(false);
  }
  return (
    <div className={styles.root}>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) {
            setField('');
            setSearch('');
            setValidation('');
          }
        }}
        modal={false}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            className={styles.trigger}
            disabled={disabled}
            aria-label="Filter tabel"
          >
            <AdjustmentsHorizontalIcon aria-hidden="true" />
            Filter{rules.length > 0 && <span className={styles.count}>{rules.length}</span>}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className={styles.content} aria-label="Filter atribut tabel">
          {!column ? (
            <>
              <div className={styles.search}>
                <MagnifyingGlassIcon aria-hidden="true" />
                <input
                  id={id + '-search'}
                  aria-label="Cari atribut"
                  type="search"
                  value={search}
                  onInput={(event) => setSearch(event.currentTarget.value)}
                  placeholder="Cari atribut…"
                />
              </div>
              <div className={styles.attributes}>
                {list.map((item) => (
                  <button key={item.id} type="button" onClick={() => choose(item)}>
                    <ColumnIcon type={item.type} />
                    <span>{item.label}</span>
                    {rules.some((rule) => rule.field === item.id) && (
                      <span className={styles.activeMark} aria-label="Filter aktif">
                        ●
                      </span>
                    )}
                  </button>
                ))}
                {!list.length && <p role="status">Atribut tidak ditemukan.</p>}
              </div>
            </>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
              className={styles.editor}
            >
              <button type="button" className={styles.back} onClick={() => setField('')}>
                ← Semua atribut
              </button>
              <strong>{column.label}</strong>
              <label htmlFor={id + '-operator'}>Kondisi</label>
              <select
                id={id + '-operator'}
                value={op}
                onInput={(event) => {
                  setOp(event.currentTarget.value as FilterRule['op']);
                  setValidation('');
                }}
              >
                {filterOperators(column.type).map((operator) => (
                  <option key={operator} value={operator}>
                    {labels.get(operator)}
                  </option>
                ))}
              </select>
              {!['is_empty', 'is_not_empty', 'is_true', 'is_false'].includes(op) &&
                (op === 'in' ? (
                  <>
                    <label htmlFor={id + '-choices'}>Pilih satu atau beberapa nilai</label>
                    <select
                      id={id + '-choices'}
                      multiple
                      value={selected}
                      onInput={(event) =>
                        setSelected(
                          Array.from(event.currentTarget.selectedOptions, (option) => option.value),
                        )
                      }
                    >
                      {column.options?.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </>
                ) : (
                  <>
                    <label htmlFor={id + '-value'}>{op === 'between' ? 'Dari' : 'Nilai'}</label>
                    <FilterValueInput
                      id={id + '-value'}
                      type={column.type}
                      value={value}
                      onValueChange={setValue}
                      invalid={!!validation}
                      describedBy={validation ? id + '-error' : undefined}
                    />
                    {op === 'between' && (
                      <>
                        <label htmlFor={id + '-upper'}>Sampai</label>
                        <FilterValueInput
                          id={id + '-upper'}
                          type={column.type}
                          value={upper}
                          onValueChange={setUpper}
                          invalid={!!validation}
                          describedBy={validation ? id + '-error' : undefined}
                        />
                      </>
                    )}
                  </>
                ))}
              {validation && (
                <p role="alert" id={id + '-error'} className={styles.error}>
                  {validation}
                </p>
              )}
              <button type="submit" className={styles.apply}>
                Terapkan
              </button>
            </form>
          )}
        </PopoverContent>
      </Popover>
      <div className={styles.chips} aria-label="Filter aktif">
        {rules.map((rule) => {
          const definition = columns.find((item) => item.id === rule.field);
          if (!definition) return null;
          const values = Array.isArray(rule.value) ? rule.value : [rule.value];
          const text = values
            .filter(Boolean)
            .map(
              (item) => definition.options?.find((option) => option.value === item)?.label ?? item,
            )
            .join(rule.op === 'between' ? ' – ' : ', ');
          return (
            <span className={styles.chip} key={rule.field}>
              <button
                type="button"
                onClick={() => {
                  choose(definition);
                  setOpen(true);
                }}
              >
                {definition.label}: {labels.get(rule.op)} {text}
              </button>
              <button
                type="button"
                aria-label={'Hapus filter ' + definition.label}
                onClick={() => {
                  remove(rule.field);
                  onApplied?.();
                }}
              >
                <XMarkIcon aria-hidden="true" />
              </button>
            </span>
          );
        })}
        {rules.length > 0 && (
          <button
            type="button"
            className={styles.clear}
            onClick={() => {
              clear();
              onApplied?.();
            }}
          >
            Hapus semua
          </button>
        )}
      </div>
      {error && (
        <p role="status" className={styles.error}>
          {error}
        </p>
      )}
      <span className="sr-only" aria-live="polite">
        {rules.length} filter aktif
      </span>
    </div>
  );
}

// Kolom nominal/jumlah memakai input berformat; nilai yang disimpan di filter tetap string kanonik.
function FilterValueInput({
  id,
  type,
  value,
  onValueChange,
  invalid,
  describedBy,
}: {
  id: string;
  type: FilterType;
  value: string;
  onValueChange: (value: string) => void;
  invalid: boolean;
  describedBy: string | undefined;
}) {
  if (type === 'money' || type === 'number') {
    return (
      <MoneyInput
        id={id}
        maxFractionDigits={type === 'money' ? 2 : 0}
        value={value}
        onValueChange={onValueChange}
        aria-invalid={invalid ? 'true' : 'false'}
        aria-describedby={describedBy}
      />
    );
  }
  return (
    <input
      id={id}
      type={type === 'date' ? 'date' : 'text'}
      value={value}
      onInput={(event) => onValueChange(event.currentTarget.value)}
      aria-invalid={invalid ? 'true' : 'false'}
      aria-describedby={describedBy}
    />
  );
}
