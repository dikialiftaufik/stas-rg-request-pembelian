import { attribute } from '../dashboard/table-filter-definitions';
import type { FilterColumn } from '../dashboard/table-filtering';
import {
  categoryLabel,
  foodCategoryLabels,
  foodPaymentLabels,
  foodStatusLabels,
  projectNames,
} from './labels';
import type { FoodPurchaseSummary } from './schema';

const options = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export function foodFilterColumns(
  projects: ReadonlyArray<{ id: string; name: string }>,
  owners: ReadonlyArray<{ id: string; name: string }>,
): FilterColumn<FoodPurchaseSummary>[] {
  return [
    attribute('agenda', 'Kegiatan', 'text', (row) => row.agenda),
    attribute(
      'project',
      'Project',
      'enum',
      (row) => row.projects.map((project) => project.id),
      projects.map((project) => ({ value: project.id, label: project.name })),
    ),
    attribute(
      'owner',
      'Pengaju',
      'enum',
      (row) => row.owner.id,
      owners.map((owner) => ({ value: owner.id, label: owner.name })),
    ),
    attribute('category', 'Jenis', 'enum', (row) => row.category, options(foodCategoryLabels)),
    attribute('eventDate', 'Tanggal kegiatan', 'date', (row) => row.eventDate),
    attribute('participants', 'Peserta', 'number', (row) => row.participantCount),
    attribute('grandTotal', 'Total pagu', 'money', (row) => row.grandTotal),
    attribute(
      'payment',
      'Pembayaran',
      'enum',
      (row) => row.paymentMethod,
      options(foodPaymentLabels),
    ),
    attribute('status', 'Status', 'enum', (row) => row.status, options(foodStatusLabels)),
  ];
}

export const foodSortKeys = [
  'agenda',
  'project',
  'owner',
  'category',
  'participants',
  'grandTotal',
  'payment',
  'status',
  'eventDate',
] as const;
export type FoodSortKey = (typeof foodSortKeys)[number];

export function foodSortText(row: FoodPurchaseSummary, key: FoodSortKey): string | number {
  switch (key) {
    case 'agenda':
      return row.agenda;
    case 'project':
      return projectNames(row);
    case 'owner':
      return row.owner.name;
    case 'category':
      return categoryLabel(row);
    case 'participants':
      return row.participantCount;
    case 'grandTotal':
      return Number(row.grandTotal);
    case 'payment':
      return foodPaymentLabels[row.paymentMethod];
    case 'status':
      return foodStatusLabels[row.status];
    default:
      return `${row.eventDate} ${row.startTime}`;
  }
}
