import type { FoodPolicy } from './rules';
import type { FoodPurchaseDetail, FoodPurchaseSummary } from './schema';

// Data contoh bersama untuk tes dan server tiruan (MSW). Bukan data produksi.
export const foodPolicy: FoodPolicy = {
  mealRate: '30000.00',
  snackRate: '15000.00',
  workStart: '08:00',
  workEnd: '16:00',
  overtimeStart: '18:00',
  overtimeEnd: '22:00',
  testingMinMinutes: 180,
};

export function makeFoodDetail(overrides: Partial<FoodPurchaseDetail> = {}): FoodPurchaseDetail {
  return {
    id: 'food-1',
    owner: { id: 'demo-pengaju', name: 'Pengaju Demo' },
    projects: [{ id: 'research-1', name: 'Smart Vest' }],
    otherProjectName: null,
    picName: 'Pengaju Demo',
    picPhone: '6281234567890',
    category: 'meeting',
    categoryOther: null,
    agenda: 'Rapat koordinasi mingguan',
    eventDate: '2026-12-17',
    startTime: '09:00',
    endTime: '11:00',
    participants: ['Ani', 'Budi', 'Citra'],
    mealCount: 3,
    snackCount: 3,
    mealRate: '30000.00',
    snackRate: '15000.00',
    mealTotal: '90000.00',
    snackTotal: '45000.00',
    grandTotal: '135000.00',
    paymentMethod: 'admin_purchase',
    bankName: null,
    accountNumber: null,
    accountHolder: null,
    menuDetail: '3x Nasi Box Ayam Bakar, 3x Snack Box',
    notes: '',
    invoiceUrl: '',
    documentation: null,
    status: 'pending_review',
    rejectionReason: null,
    revision: 0,
    createdAt: '2026-12-16T03:00:00.000Z',
    history: [
      {
        status: 'pending_review',
        actorName: 'Pengaju Demo',
        at: '2026-12-16T03:00:00.000Z',
        reason: null,
      },
    ],
    ...overrides,
  };
}

export function toFoodSummary(detail: FoodPurchaseDetail): FoodPurchaseSummary {
  return {
    id: detail.id,
    owner: detail.owner,
    projects: detail.projects,
    otherProjectName: detail.otherProjectName,
    category: detail.category,
    categoryOther: detail.categoryOther,
    agenda: detail.agenda,
    eventDate: detail.eventDate,
    startTime: detail.startTime,
    endTime: detail.endTime,
    participantCount: detail.participants.length,
    mealCount: detail.mealCount,
    snackCount: detail.snackCount,
    grandTotal: detail.grandTotal,
    paymentMethod: detail.paymentMethod,
    accountMasked: detail.accountNumber ? `****${detail.accountNumber.slice(-4)}` : null,
    status: detail.status,
    revision: detail.revision,
    createdAt: detail.createdAt,
  };
}
