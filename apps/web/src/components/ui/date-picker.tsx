import { useState } from 'react';
import type { Ref } from 'react';
import { CalendarDaysIcon } from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

const toDate = (value: string) => new Date(`${value}T12:00:00`);

/**
 * Pemilih satu tanggal dengan Calendar + Popover yang sama dengan pemilih rentang tanggal
 * di dashboard. Popover hanya selebar kalender (tidak memenuhi layar) di semua ukuran layar. Nilai berformat `yyyy-MM-dd`, kosong bila belum dipilih.
 */
export function DatePicker({
  id,
  value,
  onValueChange,
  invalid,
  describedBy,
  triggerRef,
  onBlur,
  placeholder = 'Pilih tanggal',
  controlLabel = 'Pilih tanggal',
  ariaLabel,
  className,
}: {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string | undefined;
  triggerRef?: Ref<HTMLButtonElement>;
  onBlur?: () => void;
  placeholder?: string;
  controlLabel?: string;
  ariaLabel?: string;
  className?: string | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => (value ? toDate(value) : new Date()));
  const selected = value ? toDate(value) : undefined;
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setMonth(value ? toDate(value) : new Date());
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          ref={triggerRef}
          onBlur={onBlur}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          aria-label={ariaLabel}
          className={cn(
            'flex min-h-10 w-full items-center justify-between gap-2 rounded-md border border-[#b8c7b3] bg-white px-2.5 py-2 text-left text-[var(--ui-text-body)] text-[var(--ui-ink)]',
            'aria-invalid:border-[var(--ui-danger)]',
            !selected && 'text-[var(--ui-muted)]',
            className,
          )}
        >
          <span>
            {selected ? format(selected, 'd MMM yyyy', { locale: localeId }) : placeholder}
          </span>
          <CalendarDaysIcon aria-hidden="true" className="size-5 shrink-0 text-[var(--ui-muted)]" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        collisionPadding={8}
        aria-label={controlLabel}
        className="w-auto max-w-[calc(100vw-16px)] p-0"
      >
        <Calendar
          mode="single"
          month={month}
          onMonthChange={setMonth}
          locale={localeId}
          weekStartsOn={1}
          selected={selected}
          onSelect={(day) => {
            if (!day) return;
            onValueChange(format(day, 'yyyy-MM-dd'));
            setOpen(false);
          }}
          labels={{
            labelNext: () => 'Bulan berikutnya',
            labelPrevious: () => 'Bulan sebelumnya',
            labelDayButton: (date, modifiers) =>
              `${modifiers.today ? 'Hari ini, ' : ''}${format(date, 'EEEE, d MMMM yyyy', { locale: localeId })}${modifiers.selected ? ', dipilih' : ''}`,
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
