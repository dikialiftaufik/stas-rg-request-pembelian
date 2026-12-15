import type { DemoRequest, DemoUser } from './model';

export const purchaseKindLabels = { rab: 'RAB', non_rab: 'Luar RAB' } as const;
export function purchaseKindLabel(request: Pick<DemoRequest, 'purchaseKind'>) {
  return request.purchaseKind ? purchaseKindLabels[request.purchaseKind] : 'Belum diklasifikasi';
}
export function canCancelPurchase(request: DemoRequest, actor: DemoUser | null | undefined) {
  return (
    actor?.role === 'pengaju' &&
    request.ownerId === actor.id &&
    !request.deleted &&
    request.status === 'pending_review'
  );
}
export function openReplacementCase(request: Pick<DemoRequest, 'replacementCases'>) {
  return request.replacementCases?.findLast(
    (entry) => entry.status === 'awaiting_link' || entry.status === 'awaiting_review',
  );
}
export function isPurchaseBlocked(request: Pick<DemoRequest, 'replacementCases' | 'replacements'>) {
  if (openReplacementCase(request)) return true;
  const latest = request.replacements.at(-1);
  return Boolean(latest && latest.status !== 'accepted');
}
export function replacementTaskForActor(request: DemoRequest, actor: DemoUser | null | undefined) {
  if (!actor || request.deleted || !['approved', 'ordered', 'rejected'].includes(request.status))
    return null;
  if (actor.role !== 'admin' && request.ownerId !== actor.id) return null;
  const current = openReplacementCase(request);
  const latest = request.replacements.at(-1);
  if (current?.status === 'awaiting_link') return actor.role === 'pengaju' ? 'propose' : null;
  if (latest?.status === 'pending') {
    return latest.proposedByRole === 'pengaju'
      ? actor.role === 'admin'
        ? 'review'
        : null
      : actor.role === 'pengaju'
        ? 'review'
        : null;
  }
  return actor.role === 'admin' && !current && request.ownerId ? 'request' : null;
}
