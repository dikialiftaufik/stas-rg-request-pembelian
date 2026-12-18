import type { FoodPaymentMethod, FoodPurchaseSummary, FoodStatus } from './schema';

export const foodStatusLabels: Record<FoodStatus, string> = {
  pending_review: 'Menunggu persetujuan',
  approved: 'Disetujui',
  rejected: 'Ditolak',
  cancelled: 'Dibatalkan',
  completed: 'Selesai',
};

const statusLabelMap = new Map(Object.entries(foodStatusLabels));
export const foodStatusLabel = (status: FoodStatus) => statusLabelMap.get(status) ?? status;

export const foodCategoryLabels = {
  overtime: 'Lembur',
  meeting: 'Rapat',
  testing_reporting: 'Pengujian/Pelaporan',
  other: 'Lainnya',
} as const;

const categoryLabelMap = new Map<string, string>(Object.entries(foodCategoryLabels));
export const foodCategoryLabel = (category: string) => categoryLabelMap.get(category) ?? category;

export const foodPaymentLabels: Record<FoodPaymentMethod, string> = {
  reimburse: 'Reimburse',
  admin_purchase: 'Lewat admin',
};

export function categoryLabel(item: Pick<FoodPurchaseSummary, 'category' | 'categoryOther'>) {
  return item.category === 'other' && item.categoryOther
    ? item.categoryOther
    : foodCategoryLabels[item.category];
}

export function projectNames(
  item: Pick<FoodPurchaseSummary, 'projects' | 'otherProjectName'>,
): string {
  return [...item.projects.map((project) => project.name), item.otherProjectName ?? '']
    .filter(Boolean)
    .join(', ');
}

export const canCancelFood = (status: FoodStatus) => status === 'pending_review';
export const cancelFoodHint = 'Hanya pengajuan yang menunggu persetujuan yang dapat dibatalkan';

export const formatDateTime = (value: string) =>
  `${new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value))} WIB`;

export const formatFileSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
    : `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
