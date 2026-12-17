import { useFormContext, useWatch } from 'react-hook-form';
import dashboard from '../dashboard/dashboard.module.css';
import { fieldAttributes } from '../dashboard/form-utils';
import { Field } from '../dashboard/shared';
import type { FoodFormValues } from './schema';
import styles from './food-purchases.module.css';

export function PaymentFields() {
  const { register, control, formState } = useFormContext<FoodFormValues>();
  const method = useWatch({ control, name: 'paymentMethod' });
  const { errors } = formState;
  return (
    <div>
      <fieldset className={dashboard.fieldset}>
        <legend>Sistem pembayaran</legend>
        <div className={styles.radioCards}>
          <label htmlFor="food-payment-reimburse" className={styles.radioCard}>
            <input
              id="food-payment-reimburse"
              type="radio"
              value="reimburse"
              {...register('paymentMethod')}
            />
            <span>Reimburse</span>
            <small>Dibayar sendiri dulu, diganti setelah disetujui.</small>
          </label>
          <label htmlFor="food-payment-admin" className={styles.radioCard}>
            <input
              id="food-payment-admin"
              type="radio"
              value="admin_purchase"
              {...register('paymentMethod')}
            />
            <span>Pembelian lewat admin</span>
            <small>Admin yang membelikan menu dan tempat pilihan Anda.</small>
          </label>
        </div>
      </fieldset>
      {method === 'reimburse' ? (
        <div className={styles.threeColumns}>
          <Field id="food-bank" label="Nama bank atau e-wallet" error={errors.bankName?.message}>
            <input
              {...register('bankName')}
              {...fieldAttributes('food-bank', errors.bankName?.message)}
              placeholder="Contoh: BCA, GoPay"
              autoComplete="off"
            />
          </Field>
          <Field id="food-account" label="Nomor rekening" error={errors.accountNumber?.message}>
            <input
              {...register('accountNumber')}
              {...fieldAttributes('food-account', errors.accountNumber?.message)}
              inputMode="numeric"
              autoComplete="off"
              placeholder="Hanya angka"
            />
          </Field>
          <Field
            id="food-holder"
            label="Nama pemilik rekening"
            error={errors.accountHolder?.message}
          >
            <input
              {...register('accountHolder')}
              {...fieldAttributes('food-holder', errors.accountHolder?.message)}
              autoComplete="off"
            />
          </Field>
        </div>
      ) : (
        <div className={styles.conditional}>
          <Field
            id="food-menu"
            label="Pilihan menu dan tempat"
            error={errors.menuDetail?.message}
            hint="Tulis tempat makan dan menu yang diinginkan, termasuk jumlah porsi bila berbeda."
          >
            <textarea
              {...register('menuDetail')}
              {...fieldAttributes('food-menu', errors.menuDetail?.message)}
            />
          </Field>
        </div>
      )}
    </div>
  );
}
