import { useRef } from 'react';
import { Controller } from 'react-hook-form';
import type { Control, FieldErrors } from 'react-hook-form';
import { DatePicker } from '@/components/ui/date-picker';
import { TimeInput } from '@/components/ui/time-input';
import dashboard from '../dashboard/dashboard.module.css';
import styles from './food-purchases.module.css';
import type { FoodFormValues } from './schema';

// Tanggal dan rentang jam dalam satu kolom input: [tanggal | mulai – selesai].
export function ScheduleField({
  control,
  errors,
}: {
  control: Control<FoodFormValues>;
  errors: FieldErrors<FoodFormValues>;
}) {
  const startRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLInputElement | null>(null);
  const problems = [
    { id: 'food-date', message: errors.eventDate?.message },
    { id: 'food-start', message: errors.startTime?.message },
    { id: 'food-end', message: errors.endTime?.message },
  ].filter((item) => item.message);
  const describedBy = (id: string) =>
    problems.some((item) => item.id === id) ? `${id}-error` : undefined;
  return (
    <fieldset className={dashboard.fieldset}>
      <legend>Waktu kegiatan</legend>
      <div className={styles.scheduleGroup} data-invalid={problems.length > 0}>
        <Controller
          control={control}
          name="eventDate"
          render={({ field }) => (
            <DatePicker
              id="food-date"
              ariaLabel="Tanggal kegiatan"
              controlLabel="Pilih tanggal kegiatan"
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              triggerRef={field.ref}
              invalid={Boolean(errors.eventDate)}
              describedBy={describedBy('food-date')}
              className={styles.scheduleDate}
            />
          )}
        />
        <Controller
          control={control}
          name="startTime"
          render={({ field }) => (
            <TimeInput
              id="food-start"
              ariaLabel="Jam mulai"
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              inputRef={(element) => {
                field.ref(element);
                startRef.current = element;
              }}
              onComplete={() => endRef.current?.focus()}
              invalid={Boolean(errors.startTime)}
              describedBy={describedBy('food-start')}
              className={styles.scheduleTime}
            />
          )}
        />
        <span aria-hidden="true" className={styles.scheduleDash}>
          –
        </span>
        <Controller
          control={control}
          name="endTime"
          render={({ field }) => (
            <TimeInput
              id="food-end"
              ariaLabel="Jam selesai"
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              inputRef={(element) => {
                field.ref(element);
                endRef.current = element;
              }}
              onBackspaceEmpty={() => startRef.current?.focus()}
              invalid={Boolean(errors.endTime)}
              describedBy={describedBy('food-end')}
              className={styles.scheduleTime}
            />
          )}
        />
      </div>
      {problems.map((item) => (
        <p key={item.id} id={`${item.id}-error`} className={dashboard.formError} role="alert">
          {item.message}
        </p>
      ))}
    </fieldset>
  );
}
