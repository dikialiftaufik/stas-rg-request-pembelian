import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { toast } from 'sonner';
import { useDemo } from '../demo/use-demo';
import { canCancelPurchase } from '../demo/purchase-policy';
import type { DemoRequest } from '../demo/model';
import { syncSingleRequestFromServer } from '../demo/store';
import { cancelRequestApi, fetchRequestByIdApi } from '../requests/api';
import { ConfirmDialog } from './shared';
import styles from './dashboard.module.css';

export function PurchaseCancelButton({ request }: { request: DemoRequest }) {
  const { user } = useDemo();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  if (user?.role !== 'pengaju') return null;
  return (
    <>
      <button
        type="button"
        className={styles.secondaryButton}
        disabled={!canCancelPurchase(request, user)}
        title={
          canCancelPurchase(request, user)
            ? 'Batalkan pembelian'
            : 'Hanya request menunggu persetujuan yang dapat dibatalkan'
        }
        onClick={() => setOpen(true)}
      >
        <XMarkIcon aria-hidden="true" />
        Batalkan pembelian
      </button>
      {open && (
        <ConfirmDialog
          title="Batalkan pembelian"
          description={
            'Batalkan ' +
            request.item +
            '? Record tetap tersimpan dengan status Dibatalkan. Tindakan ini tidak dapat diurungkan.'
          }
          confirmLabel="Batalkan pembelian"
          onClose={() => setOpen(false)}
          onConfirm={async () => {
            try {
              syncSingleRequestFromServer(await cancelRequestApi(request.id, request.revision));
            } catch (error) {
              await fetchRequestByIdApi(request.id)
                .then(syncSingleRequestFromServer)
                .catch(() => undefined);
              throw error;
            }
            await Promise.all([
              client.invalidateQueries({ queryKey: ['requests'] }),
              client.invalidateQueries({ queryKey: ['research-types'] }),
              client.invalidateQueries({ queryKey: ['purchase-summary'] }),
            ]);
            toast.success('Pembelian dibatalkan.');
          }}
        />
      )}
    </>
  );
}
