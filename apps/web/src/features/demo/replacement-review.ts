import { replacementTaskForActor, openReplacementCase } from './purchase-policy';
import type { DemoRequest, DemoUser, DemoSnapshot } from './model';

export function pendingReplacement(request: DemoRequest, user: DemoUser | null | undefined) {
  const latest = request.replacements.at(-1);
  return replacementTaskForActor(request, user) === 'review' && latest?.status === 'pending'
    ? latest
    : undefined;
}

export function replacementNoticeTarget(
  notice: DemoSnapshot['notifications'][number],
  requests: DemoRequest[],
  user: DemoUser | null | undefined,
) {
  const request = requests.find((row) => row.id === notice.requestId && !row.deleted);
  const accessible = request && (user?.role === 'admin' || request.ownerId === user?.id);
  if (notice.kind === 'replacement' && accessible) {
    const pending = pendingReplacement(request, user);
    const task = replacementTaskForActor(request, user);
    const active = openReplacementCase(request);
    if (
      (task === 'propose' && active?.id === notice.replacementCaseId) ||
      (pending && pending.id === notice.proposalId)
    )
      return { to: `/requests/${request.id}/replacement`, label: 'Tinjau penawaran' };
    return { to: `/requests/${request.id}`, label: 'Lihat hasil penawaran' };
  }
  return { to: `/requests/${notice.requestId}`, label: 'Buka request' };
}
