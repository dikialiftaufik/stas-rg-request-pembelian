import { useId } from 'react';
import dashboard from '../dashboard/dashboard.module.css';
import styles from './food-purchases.module.css';

export function ProjectSelect({
  options,
  value,
  onValueChange,
  error,
}: {
  options: ReadonlyArray<{ id: string; name: string }>;
  value: string[];
  onValueChange: (next: string[]) => void;
  error?: string | undefined;
}) {
  const errorId = useId();
  const groupId = useId();
  return (
    <fieldset
      className={dashboard.fieldset}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? errorId : undefined}
    >
      <legend>Project</legend>
      <div className={styles.checkList}>
        {options.map((option) => (
          <label key={option.id} htmlFor={`${groupId}-${option.id}`} className={styles.checkItem}>
            <input
              id={`${groupId}-${option.id}`}
              type="checkbox"
              checked={value.includes(option.id)}
              onClick={(event) =>
                onValueChange(
                  event.currentTarget.checked
                    ? [...value, option.id]
                    : value.filter((id) => id !== option.id),
                )
              }
            />
            {option.name}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className={dashboard.formError} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
