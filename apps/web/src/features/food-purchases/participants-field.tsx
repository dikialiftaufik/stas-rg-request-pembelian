import { useEffect, useRef } from 'react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import { PlusIcon, XMarkIcon } from '@heroicons/react/24/outline';
import dashboard from '../dashboard/dashboard.module.css';
import { fieldAttributes } from '../dashboard/form-utils';
import { splitPastedNames } from './paste-names';
import { MAX_PARTICIPANTS } from './schema';
import type { FoodFormValues } from './schema';
import styles from './food-purchases.module.css';

export function ParticipantsField() {
  const { control, register, setFocus, formState } = useFormContext<FoodFormValues>();
  const { fields, append, remove, update, insert } = useFieldArray({
    control,
    name: 'participants',
  });
  const pendingFocus = useRef<number | 'add' | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const rootError =
    formState.errors.participants?.root?.message ?? formState.errors.participants?.message;

  useEffect(() => {
    const target = pendingFocus.current;
    if (target === null) return;
    pendingFocus.current = null;
    if (target === 'add') addButton.current?.focus();
    else setFocus(`participants.${target}.name`);
  }, [fields.length, setFocus]);

  function paste(index: number, text: string) {
    const names = splitPastedNames(text);
    if (names.length < 2) return false;
    const room = MAX_PARTICIPANTS - fields.length + 1;
    const [first = '', ...rest] = names.slice(0, room);
    update(index, { name: first });
    if (rest.length)
      insert(
        index + 1,
        rest.map((name) => ({ name })),
      );
    pendingFocus.current = index + rest.length;
    return true;
  }

  return (
    <div>
      <ol className={styles.participantList}>
        {fields.map((field, index) => {
          const rowErrors = formState.errors.participants as unknown as
            Array<{ name?: { message?: string } } | undefined> | undefined;
          const message = rowErrors?.at(index)?.name?.message;
          const id = `participant-${field.id}`;
          return (
            <li key={field.id} className={styles.participantRow}>
              <span aria-hidden="true">{index + 1}.</span>
              <div>
                <input
                  {...register(`participants.${index}.name`)}
                  {...fieldAttributes(id, message)}
                  aria-label={`Nama peserta ${index + 1}`}
                  autoComplete="off"
                  placeholder="Nama lengkap"
                  onPaste={(event) => {
                    if (paste(index, event.clipboardData.getData('text'))) event.preventDefault();
                  }}
                />
                {message && (
                  <p id={`${id}-error`} className={dashboard.formError} role="alert">
                    {message}
                  </p>
                )}
              </div>
              <button
                type="button"
                className={dashboard.iconButton}
                aria-label={`Hapus peserta ${index + 1}`}
                disabled={fields.length === 1}
                onClick={() => {
                  remove(index);
                  pendingFocus.current = index > 0 ? index - 1 : fields.length > 1 ? 0 : 'add';
                }}
              >
                <XMarkIcon aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>
      {rootError && (
        <p className={dashboard.formError} role="alert">
          {rootError}
        </p>
      )}
      <div className={styles.participantTools}>
        <button
          ref={addButton}
          type="button"
          className={dashboard.secondaryButton}
          disabled={fields.length >= MAX_PARTICIPANTS}
          onClick={() => {
            pendingFocus.current = fields.length;
            append({ name: '' });
          }}
        >
          <PlusIcon aria-hidden="true" />
          Tambah peserta
        </button>
        <span className={dashboard.hint} aria-live="polite">
          {fields.length} peserta · tempel daftar bernomor untuk mengisi sekaligus
        </span>
      </div>
    </div>
  );
}
