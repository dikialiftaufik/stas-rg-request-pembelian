import { describe, expect, it } from 'vitest';
import { createDemoFixture } from '@/test/demo-fixture';
import {
  canCancelPurchase,
  isPurchaseBlocked,
  purchaseKindLabel,
  replacementTaskForActor,
} from './purchase-policy';
import type { DemoRequest } from './model';

const data = createDemoFixture();
const owner = data.users.find((user) => user.id === 'demo-pengaju')!;
const admin = data.users.find((user) => user.role === 'admin')!;
const row: DemoRequest = {
  ...data.requests[0]!,
  ownerId: owner.id,
  status: 'pending_review',
  deleted: false,
  replacements: [],
};
describe('purchase policy', () => {
  it('allows cancellation only by the owner before approval', () => {
    expect(canCancelPurchase(row, owner)).toBe(true);
    expect(canCancelPurchase(row, admin)).toBe(false);
    for (const status of [
      'approved',
      'ordered',
      'in_transit',
      'delivered',
      'completed',
      'rejected',
      'cancelled',
    ] as const)
      expect(canCancelPurchase({ ...row, status }, owner)).toBe(false);
    expect(canCancelPurchase({ ...row, deleted: true }, owner)).toBe(false);
    expect(canCancelPurchase({ ...row, ownerId: 'other' }, owner)).toBe(false);
  });
  it('does not infer non-RAB from missing browser sources', () => {
    const withoutBrowserSource = { ...row, purchaseKind: 'rab' as const, rabDocumentId: null };
    expect(purchaseKindLabel(withoutBrowserSource)).toBe('RAB');
    expect(purchaseKindLabel({ ...row, purchaseKind: null })).toBe('Belum diklasifikasi');
  });
  it('assigns the new case to the requester and new review to Admin while preserving legacy review', () => {
    const current: DemoRequest = {
      ...row,
      status: 'approved',
      replacementCases: [
        {
          id: 'case',
          requestId: row.id,
          originStatus: 'approved',
          reason: 'Unavailable',
          requestedBy: admin.id,
          requestedAt: new Date().toISOString(),
          status: 'awaiting_link',
          closedAt: null,
        },
      ],
    };
    expect(isPurchaseBlocked(current)).toBe(true);
    expect(replacementTaskForActor(current, owner)).toBe('propose');
    expect(replacementTaskForActor(current, admin)).toBeNull();
    const proposal = {
      ...data.requests.find((request) => request.replacements.length)!.replacements[0]!,
      proposedByRole: 'pengaju' as const,
      status: 'pending' as const,
    };
    const reviewing = {
      ...current,
      replacementCases: current.replacementCases!.map((entry) => ({
        ...entry,
        status: 'awaiting_review' as const,
      })),
      replacements: [proposal],
    };
    expect(replacementTaskForActor(reviewing, owner)).toBeNull();
    expect(replacementTaskForActor(reviewing, admin)).toBe('review');
    expect(
      replacementTaskForActor(
        { ...reviewing, replacements: [{ ...proposal, proposedByRole: 'admin' }] },
        owner,
      ),
    ).toBe('review');
  });
});
