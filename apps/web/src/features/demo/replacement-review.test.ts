import { describe, it, expect } from 'vitest';
import { createSeed } from './seed';
import { snapshotSchema } from './model';
import { upgradeDemo } from './upgrade-demo';
import { pendingReplacement, replacementNoticeTarget } from './replacement-review';
import { loginDemo, getSnapshot, respondReplacement, proposeReplacement } from './store';

function legacy() {
  const data = createSeed();
  data.demoRevision = 1;
  data.accountId = 'demo-pengaju';
  data.adminNoticeSeen = true;
  const row = data.requests.find((request) => request.id === 'request-23')!;
  row.replacements = [];
  row.revision = 0;
  data.notifications = data.notifications.filter((notice) => notice.kind !== 'replacement');
  return { data, row };
}
describe('requester replacement review', () => {
  it('seeds an actionable offer outside the five latest owned requests without changing purchase values', () => {
    const data = createSeed();
    const user = data.users.find((row) => row.id === 'demo-pengaju')!;
    const request = data.requests.find((row) => row.id === 'request-23')!;
    expect(pendingReplacement(request, user)?.unitPrice).toBe('4900000');
    expect(request.unitPrice).toBe('4500000');
    expect(request.url).toBe('');
    const recent = data.requests
      .filter((row) => row.ownerId === user.id)
      .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5);
    expect(recent.map((row) => row.id)).not.toContain(request.id);
    expect(pendingReplacement(request, data.users[0])).toBeUndefined();
    expect(pendingReplacement({ ...request, deleted: true }, user)).toBeUndefined();
    expect(pendingReplacement({ ...request, ownerId: 'other' }, user)).toBeUndefined();
    expect(pendingReplacement({ ...request, status: 'in_transit' }, user)).toBeUndefined();
    for (const status of ['rejected', 'accepted'] as const) {
      expect(
        pendingReplacement(
          { ...request, replacements: [{ ...request.replacements[0]!, status }] },
          user,
        ),
      ).toBeUndefined();
    }
  });
  it('upgrades untouched old snapshots exactly once and preserves the session', () => {
    const { data } = legacy();
    const result = snapshotSchema.parse(upgradeDemo(data));
    expect(result).toMatchObject({
      demoRevision: 2,
      accountId: 'demo-pengaju',
      adminNoticeSeen: true,
    });
    expect(result.requests.find((row) => row.id === 'request-23')?.replacements).toHaveLength(1);
    expect(result.notifications.filter((notice) => notice.kind === 'replacement')).toHaveLength(1);
    expect(upgradeDemo(result)).toBe(result);
    const oldNotices = data.notifications.map((notice) => ({
      id: notice.id,
      recipientId: notice.recipientId,
      requestId: notice.requestId,
      message: notice.message,
      read: notice.read,
      createdAt: notice.createdAt,
    }));
    expect(
      snapshotSchema.parse({ ...data, notifications: oldNotices }).notifications[0],
    ).toMatchObject({ kind: 'request', proposalId: null });
  });
  it.each(['revision', 'notes', 'requiredDate', 'deleted', 'replacements'] as const)(
    'does not replace a modified fixture: %s',
    (field) => {
      const { data, row } = legacy();
      if (field === 'revision') row.revision = 3;
      if (field === 'notes') row.notes = 'Edited by user';
      if (field === 'requiredDate') row.requiredDate = '2027-01-01';
      if (field === 'deleted') row.deleted = true;
      if (field === 'replacements')
        row.replacements = createSeed().requests.find(
          (request) => request.id === row.id,
        )!.replacements;
      const result = upgradeDemo(data);
      expect(result.requests.find((request) => request.id === row.id)).toEqual(row);
      expect(result.notifications.filter((notice) => notice.kind === 'replacement')).toHaveLength(
        0,
      );
    },
  );
  it('routes only actionable notifications to review and retains result navigation after responding', () => {
    loginDemo('pengaju@gmail.com', 'pengaju123');
    const data = getSnapshot();
    const user = data.users.find((row) => row.id === 'demo-pengaju')!;
    const notice = data.notifications.find((row) => row.kind === 'replacement')!;
    const request = data.requests.find((row) => row.id === notice.requestId)!;
    expect(replacementNoticeTarget(notice, data.requests, user)).toMatchObject({
      label: 'Tinjau penawaran',
      to: '/requests/request-23/replacement',
    });
    respondReplacement(
      request.id,
      request.revision,
      notice.proposalId!,
      'rejected',
      'Perlu alternatif lebih murah.',
    );
    expect(replacementNoticeTarget(notice, getSnapshot().requests, user)).toMatchObject({
      label: 'Lihat hasil penawaran',
      to: '/requests/request-23',
    });
    expect(
      pendingReplacement(
        getSnapshot().requests.find((row) => row.id === request.id)!,
        user,
      ),
    ).toBeUndefined();
  });
  it('creates typed proposal notifications for new Admin offers', () => {
    loginDemo('admin@gmail.com', 'admin123');
    const request = getSnapshot().requests.find((row) => row.id === 'request-19')!;
    proposeReplacement(request.id, request.revision, {
      url: 'https://example.test/new',
      unitPrice: request.unitPrice,
      reason: 'Stok lama habis.',
    });
    expect(getSnapshot().notifications[0]).toMatchObject({
      kind: 'replacement',
      requestId: request.id,
      proposalId: getSnapshot()
        .requests.find((row) => row.id === request.id)
        ?.replacements.at(-1)?.id,
    });
  });
});
