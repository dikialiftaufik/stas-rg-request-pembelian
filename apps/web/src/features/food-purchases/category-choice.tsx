import { useId } from 'react';
import dashboard from '../dashboard/dashboard.module.css';
import styles from './food-purchases.module.css';
import { categoryLabel, foodCategoryLabel, foodCategoryLabels } from './labels';
import type { FoodPurchaseSummary } from './schema';

type Category = FoodPurchaseSummary['category'];
const categories = Object.keys(foodCategoryLabels) as Category[];

// Setiap jenis punya warna sendiri (lihat [data-category] di food-purchases.module.css),
// dipakai sama di form dan daftar agar mudah dikenali.
export function CategoryBadge({
  item,
}: {
  item: Pick<FoodPurchaseSummary, 'category' | 'categoryOther'>;
}) {
  return (
    <span className={styles.categoryBadge} data-category={item.category}>
      {categoryLabel(item)}
    </span>
  );
}

export function CategoryPicker({
  value,
  onValueChange,
  error,
}: {
  value: Category;
  onValueChange: (next: Category) => void;
  error?: string | undefined;
}) {
  const groupId = useId();
  const errorId = useId();
  return (
    <fieldset
      className={dashboard.fieldset}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? errorId : undefined}
    >
      <legend>Jenis pengajuan</legend>
      <div className={styles.categoryList}>
        {categories.map((category) => (
          <label
            key={category}
            htmlFor={`${groupId}-${category}`}
            className={styles.categoryChoice}
            data-category={category}
          >
            <input
              id={`${groupId}-${category}`}
              type="radio"
              name={groupId}
              checked={value === category}
              onClick={() => onValueChange(category)}
              readOnly
            />
            {foodCategoryLabel(category)}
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
