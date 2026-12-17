import { XMarkIcon } from '@heroicons/react/24/outline';
import { Badge } from '@/components/ui/badge';
import dashboard from '../dashboard/dashboard.module.css';
import { foodStatusLabel } from './labels';
import type { FoodStatus } from './schema';

// StatusBadge bawaan terikat tipe Pembelian Barang, jadi fitur ini memakai kelas dan warna yang sama.
export function FoodStatusBadge({ status }: { status: FoodStatus }) {
  return (
    <Badge className={dashboard.statusBadge} data-status={status}>
      {status === 'cancelled' && <XMarkIcon aria-hidden="true" />}
      {foodStatusLabel(status)}
    </Badge>
  );
}
