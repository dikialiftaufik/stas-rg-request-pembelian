import Decimal from 'decimal.js';
import { isPurchaseBlocked } from './purchase-policy';
import { createRabApi, downloadRabFileApi } from '../rab/api';
import {
  snapshotSchema,
  userInputSchema,
  researchInputSchema,
  requestInputSchema,
  requestTotal,
  researchUsed,
  rabItemRemainingQuantity,
  validateRequestDate,
  statusSchema,
  submissionStatusSchema,
  statusLabelMap,
  formatMoney,
  invoiceSchema,
  invoiceInputSchema,
  replacementInputSchema,
} from './model';
import type {
  DemoRequest,
  ReplacementProposal,
  DemoSnapshot,
  DemoUser,
  DemoResearch,
  RequestInput,
  UserInput,
  ResearchInput,
  RequestStatus,
  AttachmentRef,
  RabDocument,
  RabItemInput,
  ReplacementInput,
  SubmissionStatus,
} from './model';
import { createSeed, demoAccounts } from './seed';
import { allowedNextStatuses } from './request-workflow';
import { getAttachment, putAttachment, removeAttachment } from './attachment-db';
import { validateFile } from './file-validation';
import { upgradeDemo } from './upgrade-demo';
import { demoRabCsv } from './demo-rab';
import { downloadInvoiceFileApi } from '../requests/api';
import type { ApiNotification, ImportRequestsPayload, ImportRequestsResult } from '../requests/api';

const LEGACY_DEMO_STORAGE_KEY = 'stas-rg-demo-v1';
export const DEMO_STORAGE_KEY = 'stas-rg-live-v1';
let snapshot: DemoSnapshot | undefined;
const listeners = new Set<() => void>();

export function getSnapshot(): DemoSnapshot {
  if (!snapshot) {
    try {
      sessionStorage.removeItem(LEGACY_DEMO_STORAGE_KEY);
    } catch {
      /* Ignore storage removal errors in restricted environments. */
    }
    try {
      const saved = sessionStorage.getItem(DEMO_STORAGE_KEY);
      const parsed = saved ? snapshotSchema.parse(JSON.parse(saved) as unknown) : createSeed();
      snapshot = snapshotSchema.parse(upgradeDemo(parsed));
      if (snapshot.demoRevision !== parsed.demoRevision) {
        try {
          sessionStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(snapshot));
        } catch {
          /* Restricted storage retains the upgraded snapshot in memory. */
        }
      }
    } catch {
      snapshot = createSeed();
    }
  }
  return snapshot;
}

function publish(next: DemoSnapshot, strict = false, preserveRevision = false) {
  if (!preserveRevision) {
    const previous = new Map(snapshot?.requests.map((row) => [row.id, row]));
    next = {
      ...next,
      requests: next.requests.map((row) => {
        const old = previous.get(row.id);
        return old && old !== row ? { ...row, revision: old.revision + 1 } : row;
      }),
    };
  }
  if (strict) {
    try {
      sessionStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(snapshotSchema.parse(next)));
    } catch {
      throw new Error(
        'Data gagal disimpan. Periksa ruang dan izin penyimpanan browser lalu coba lagi.',
      );
    }
  }
  snapshot = next;
  try {
    sessionStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* Restricted storage falls back to memory for this page. */
  }
  listeners.forEach((listener) => listener());
}
export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function resetDemoState() {
  snapshot = undefined;
  publish(createSeed());
}
export function reloadDemoState() {
  snapshot = undefined;
  listeners.forEach((listener) => listener());
}

export function currentUser(data = getSnapshot()): DemoUser | null {
  if (!data.accountId) return null;
  return data.users.find((item) => item.id === data.accountId) ?? null;
}
export function setAuthenticatedUserSession(user: DemoUser) {
  const data = getSnapshot();
  const exists = data.users.some((item) => item.id === user.id);
  const nextUsers = exists
    ? data.users.map((item) => (item.id === user.id ? user : item))
    : [...data.users, user];
  publish({
    ...data,
    users: nextUsers,
    accountId: user.id,
    adminNoticeSeen: false,
  });
}
export function clearAuthenticatedUserSession() {
  const data = getSnapshot();
  const referencedUserIds = new Set(data.rabDocuments.map((doc) => doc.createdBy));
  const referencedResearchIds = new Set(data.rabDocuments.map((doc) => doc.researchId));
  publish(
    {
      ...data,
      accountId: null,
      adminNoticeSeen: false,
      users: data.users.filter((user) => referencedUserIds.has(user.id)),
      research: data.research.filter((item) => referencedResearchIds.has(item.id)),
      requests: [],
      notifications: [],
    },
    false,
    true,
  );
}
export function replaceAuthenticatedWorkspace(
  payload: {
    user: DemoUser;
    research: ReadonlyArray<DemoResearch>;
    users: ReadonlyArray<DemoUser>;
    participants: ReadonlyArray<DemoUser>;
    requests: ReadonlyArray<DemoRequest>;
    notifications: ReadonlyArray<ApiNotification>;
    rabDocuments?: ReadonlyArray<RabDocument>;
  },
  newLogin: boolean,
) {
  const previous = getSnapshot();
  const researchIds = new Set(payload.research.map((research) => research.id));
  const serverRabs = payload.rabDocuments ?? [];
  const migrated = new Set(serverRabs.map((doc) => doc.legacyDocumentId).filter(Boolean));
  const rabDocuments = [
    ...previous.rabDocuments.filter(
      (doc) => !doc.server && !migrated.has(doc.id) && researchIds.has(doc.researchId),
    ),
    ...serverRabs,
  ];
  const authors = new Set(rabDocuments.map((doc) => doc.createdBy));
  const users = new Map(
    [
      ...previous.users.filter((user) => authors.has(user.id)),
      ...payload.users,
      ...payload.participants,
      payload.user,
    ].map((user) => [user.id, toStoreUser(user)]),
  );
  const next = {
    ...previous,
    accountId: payload.user.id,
    adminNoticeSeen:
      !newLogin && previous.accountId === payload.user.id ? previous.adminNoticeSeen : false,
    users: [...users.values()],
    research: [...payload.research],
    rabDocuments,
    requests: payload.requests.map((request) => normalizeServerRequest(request)),
    notifications: payload.notifications.map((notice) => ({
      ...notice,
      kind: notice.kind ?? 'request',
      proposalId: notice.proposalId ?? null,
    })),
  };
  // Commit the complete validated workspace together; never mix accounts or partial API results.
  publish(snapshotSchema.parse(next), false, true);
}
export function syncResearchTypesFromServer(items: ReadonlyArray<DemoResearch>) {
  const data = getSnapshot();
  publish({
    ...data,
    research: [...items],
  });
}
export function syncSingleResearchTypeFromServer(item: DemoResearch) {
  const data = getSnapshot();
  const exists = data.research.some((entry) => entry.id === item.id);
  publish({
    ...data,
    research: exists
      ? data.research.map((entry) => (entry.id === item.id ? item : entry))
      : [...data.research, item],
  });
}
export function removeResearchTypeFromStore(id: string) {
  const data = getSnapshot();
  publish({
    ...data,
    research: data.research.filter((entry) => entry.id !== id),
  });
}
function toStoreUser(user: DemoUser): DemoUser {
  return {
    id: user.id,
    name: user.name,
    identifier: user.identifier,
    email: user.email,
    role: user.role,
    researchIds: [...user.researchIds],
    createdAt: user.createdAt,
  };
}
/** Mengganti daftar pengguna lokal dengan data database, tanpa membuang pemilik request lokal. */
export function syncUsersFromServer(items: ReadonlyArray<DemoUser>) {
  const data = getSnapshot();
  const serverIds = new Set(items.map((item) => item.id));
  const referencedIds = new Set(data.requests.map((request) => request.ownerId));
  const retained = data.users.filter(
    (user) => !serverIds.has(user.id) && referencedIds.has(user.id),
  );
  publish({ ...data, users: [...items.map(toStoreUser), ...retained] });
}
export function syncSingleUserFromServer(item: DemoUser) {
  const data = getSnapshot();
  const user = toStoreUser(item);
  const exists = data.users.some((entry) => entry.id === user.id);
  publish({
    ...data,
    users: exists
      ? data.users.map((entry) => (entry.id === user.id ? user : entry))
      : [...data.users, user],
  });
}
export function removeUserFromStore(id: string) {
  const data = getSnapshot();
  publish({ ...data, users: data.users.filter((entry) => entry.id !== id) }, false, true);
}

function normalizeServerRequest(item: DemoRequest): DemoRequest {
  return item;
}
export function syncRabsFromServer(items: RabDocument[]) {
  const data = getSnapshot();
  const migrated = new Set(items.map((item) => item.legacyDocumentId).filter(Boolean));
  const local = data.rabDocuments.filter((doc) => !doc.server && !migrated.has(doc.id));
  publish({ ...data, rabDocuments: [...local, ...items] }, false, true);
}
export function syncSingleRabFromServer(item: RabDocument) {
  const data = getSnapshot();
  publish(
    {
      ...data,
      rabDocuments: [
        ...data.rabDocuments
          .filter((doc) => doc.id !== item.id && doc.id !== item.legacyDocumentId)
          .map((doc) =>
            item.active && doc.researchId === item.researchId ? { ...doc, active: false } : doc,
          ),
        item,
      ],
    },
    false,
    true,
  );
}

export function syncRequestsFromServer(payload: {
  requests: ReadonlyArray<DemoRequest>;
  participants: ReadonlyArray<DemoUser>;
  notifications: ReadonlyArray<ApiNotification>;
}) {
  const data = getSnapshot();
  const participantMap = new Map(payload.participants.map((item) => [item.id, toStoreUser(item)]));
  const mergedUsers = data.users.map((existing) => participantMap.get(existing.id) ?? existing);
  const existingIds = new Set(mergedUsers.map((item) => item.id));
  for (const participant of participantMap.values()) {
    if (!existingIds.has(participant.id)) {
      mergedUsers.push(participant);
    }
  }
  publish(
    {
      ...data,
      users: mergedUsers,
      requests: payload.requests.map((item) => normalizeServerRequest(item)),
      notifications: payload.notifications.map((notice) => ({
        ...notice,
        kind: notice.kind ?? 'request',
        proposalId: notice.proposalId ?? null,
      })),
    },
    false,
    true,
  );
}

export function syncSingleRequestFromServer(item: DemoRequest) {
  const data = getSnapshot();
  const normalized = normalizeServerRequest(item);
  const exists = data.requests.some((entry) => entry.id === normalized.id);
  publish(
    {
      ...data,
      requests: exists
        ? data.requests.map((entry) => (entry.id === normalized.id ? normalized : entry))
        : [normalized, ...data.requests],
    },
    false,
    true,
  );
}

export function removeRequestFromStore(id: string) {
  const data = getSnapshot();
  publish(
    {
      ...data,
      requests: data.requests.filter((entry) => entry.id !== id),
    },
    false,
    true,
  );
}
export function loginDemo(identifierOrEmail: string, password: string) {
  const normalized = identifierOrEmail.trim().toLowerCase();
  const snapshot = getSnapshot();
  const account = demoAccounts.find((item) => {
    // Public fixture credentials; this helper never authenticates a server session.
    // eslint-disable-next-line security/detect-possible-timing-attacks
    if (item.password !== password) return false;
    if (item.email === normalized) return true;
    const user = snapshot.users.find((u) => u.id === item.id);
    return user?.identifier.toLowerCase() === normalized;
  });
  if (!account) return false;
  publish({ ...snapshot, accountId: account.id, adminNoticeSeen: false });
  return true;
}
export function logoutDemo() {
  publish({ ...getSnapshot(), accountId: null, adminNoticeSeen: false });
}
export function consumeAdminNotice() {
  requireUser(true);
  if (!getSnapshot().adminNoticeSeen) publish({ ...getSnapshot(), adminNoticeSeen: true });
}
function requireUser(adminOnly = false) {
  const user = currentUser();
  if (!user || (adminOnly && user.role !== 'admin'))
    throw new Error('Anda tidak memiliki akses untuk tindakan ini.');
  return user;
}
export function scopedRequests(data: DemoSnapshot, user: DemoUser) {
  return data.requests.filter(
    (item) => !item.deleted && (user.role === 'admin' || item.ownerId === user.id),
  );
}
export function visibleRequest(id: string) {
  const user = requireUser();
  const request = scopedRequests(getSnapshot(), user).find((item) => item.id === id);
  if (!request) throw new Error('Request tidak ditemukan atau tidak dapat diakses.');
  return request;
}
function notification(
  data: DemoSnapshot,
  recipientId: string | null | undefined,
  requestId: string,
  message: string,
  proposalId: string | null = null,
) {
  if (!recipientId) return data;
  return {
    ...data,
    notifications: [
      {
        id: crypto.randomUUID(),
        recipientId,
        requestId,
        kind: proposalId ? ('replacement' as const) : ('request' as const),
        proposalId,
        message,
        read: false,
        createdAt: new Date().toISOString(),
      },
      ...data.notifications,
    ],
  };
}

export function saveRequest(
  input: RequestInput,
  id?: string,
  source?: { documentId: string; itemId: string },
  expectedRevision?: number,
) {
  const user = requireUser(Boolean(id));
  if (!id && user.role !== 'pengaju') throw new Error('Pembuatan request tersedia untuk Pengaju.');
  const data = getSnapshot();
  if (!id && user.researchIds.length !== 1)
    throw new Error(
      'Akun Pengaju harus mewakili tepat satu riset. Minta Admin memperbarui profil Anda.',
    );
  const values = requestInputSchema.parse(input);
  if (!id && values.researchId !== user.researchIds[0])
    throw new Error(
      'Riset pengajuan harus sesuai riset perwakilan akun. Muat ulang form atau hubungi Admin.',
    );
  const existing = id ? visibleRequest(id) : undefined;
  if (existing && expectedRevision !== undefined && existing.revision !== expectedRevision)
    throw new Error('Data sudah berubah. Muat ulang form sebelum menyimpan.');
  if (existing && replacementBlocked(existing))
    throw new Error('Tuntaskan penawaran pengganti sebelum mengedit barang.');
  if (
    existing &&
    existing.status !== 'pending_review' &&
    (values.url !== existing.url || values.unitPrice !== existing.unitPrice)
  )
    throw new Error(
      'Gunakan Ajukan link pengganti untuk mengubah tautan atau harga setelah persetujuan.',
    );
  const research = data.research.find((item) => item.id === values.researchId);
  if (!research || (user.role === 'pengaju' && !user.researchIds.includes(research.id)))
    throw new Error('Jenis riset tidak dapat digunakan.');
  if (
    (!existing || existing.requiredDate !== values.requiredDate) &&
    !validateRequestDate(values.requiredDate)
  )
    throw new Error('Tanggal kebutuhan harus H-3 hari kerja sampai maksimal 180 hari ke depan.');
  if (source) {
    const doc = visibleRab(source.documentId);
    const selected = doc.items.find((item) => item.id === source.itemId);
    if (!doc.active || doc.researchId !== values.researchId || !selected)
      throw new Error('Barang RAB tidak tersedia untuk riset ini. Pilih barang dari RAB aktif.');
    if (values.item !== selected.name || values.unit !== selected.unit)
      throw new Error('Nama dan satuan harus sesuai barang RAB yang dipilih. Pilih ulang barang.');
    const remaining = rabItemRemainingQuantity(data, doc.id, selected, id);
    if (values.quantity > remaining)
      throw new Error(
        remaining <= 0
          ? `Kuota barang "${selected.name}" pada RAB sudah habis (0 ${selected.unit} tersisa). Gunakan pengajuan Manual (barang di luar RAB).`
          : `Jumlah melebihi sisa kuota RAB (${remaining} ${selected.unit} tersisa dari ${selected.quantity} ${selected.unit}). Kurangi jumlah atau gunakan pengajuan Manual (barang di luar RAB).`,
      );
  }
  const request = existing
    ? {
        ...existing,
        ...values,
        rabDocumentId: existing.researchId === values.researchId ? existing.rabDocumentId : null,
        rabItemId: existing.researchId === values.researchId ? existing.rabItemId : null,
      }
    : {
        ...values,
        id: crypto.randomUUID(),
        ownerId: user.id,
        status: 'pending_review' as const,
        submissionStatus: 'not_submitted' as const,
        createdAt: new Date().toISOString(),
        deleted: false,
        statusHistory: [],
        replacements: [],
        revision: 0,
        invoice: null,
        fulfillment: null,
        rabDocumentId: source?.documentId ?? null,
        rabItemId: source?.itemId ?? null,
      };
  let next = {
    ...data,
    requests: existing
      ? data.requests.map((item) => (item.id === id ? request : item))
      : [request, ...data.requests],
  };
  if (next.research.some((item) => researchUsed(next, item.id).gt(item.allocated)))
    throw new Error('Perubahan melebihi alokasi dana riset.');
  next = notification(
    next,
    existing ? request.ownerId : 'demo-admin',
    request.id,
    `${request.item} ${existing ? 'diperbarui oleh Admin.' : 'menunggu persetujuan.'}`,
  );
  publish(next);
  return request.id;
}
export function deleteRequest(id: string, expectedRevision?: number) {
  requireUser(true);
  const request = visibleRequest(id);
  ensureRevision(request, expectedRevision);
  const data = getSnapshot();
  publish(
    notification(
      {
        ...data,
        requests: data.requests.map((item) => (item.id === id ? { ...item, deleted: true } : item)),
      },
      request.ownerId,
      id,
      `${request.item} dihapus dari daftar oleh Admin.`,
    ),
  );
}
export function cancelRequest(id: string, expectedRevision?: number) {
  const user = requireUser();
  const request = visibleRequest(id);
  ensureRevision(request, expectedRevision);
  if (user.role !== 'pengaju' || request.ownerId !== user.id || request.status !== 'pending_review')
    throw new Error('Hanya request sendiri yang menunggu persetujuan yang dapat dibatalkan.');
  const data = getSnapshot();
  publish(
    notification(
      {
        ...data,
        requests: data.requests.map((item) =>
          item.id === id
            ? {
                ...item,
                status: 'cancelled' as const,
                statusHistory: [
                  ...item.statusHistory,
                  {
                    from: item.status,
                    to: 'cancelled' as const,
                    actorId: user.id,
                    at: new Date().toISOString(),
                    reason: 'Dibatalkan oleh Pengaju.',
                  },
                ],
              }
            : item,
        ),
      },
      'demo-admin',
      id,
      `${request.item} dibatalkan oleh Pengaju.`,
    ),
  );
}

export function changeSubmissionStatus(input: {
  id: string;
  expectedStatus: SubmissionStatus;
  expectedRevision?: number;
  nextStatus: SubmissionStatus;
}) {
  requireUser(true);
  const request = visibleRequest(input.id);
  ensureRevision(request, input.expectedRevision);
  const nextStatus = submissionStatusSchema.parse(input.nextStatus);
  if (request.submissionStatus !== input.expectedStatus)
    throw new Error(
      'Status pengajuan sudah berubah. Tutup pilihan lalu buka kembali untuk melihat nilai terbaru.',
    );
  if (request.submissionStatus === nextStatus) return;
  const data = getSnapshot();
  publish(
    {
      ...data,
      requests: data.requests.map((item) =>
        item.id === request.id ? { ...item, submissionStatus: nextStatus } : item,
      ),
    },
    true,
  );
}

export async function changeRequestStatus(input: {
  id: string;
  expectedStatus: RequestStatus;
  expectedRevision?: number;
  nextStatus: RequestStatus;
  reason?: string;
}) {
  const user = requireUser(true);
  let request = visibleRequest(input.id);
  ensureRevision(request, input.expectedRevision);
  const revision = request.revision;
  if (replacementBlocked(request))
    throw new Error('Pembelian dijeda. Tuntaskan penawaran pengganti terlebih dahulu.');
  if (input.nextStatus === 'completed') {
    if (
      !request.invoice ||
      !invoiceSchema.safeParse(request.invoice).success ||
      !invoiceInputSchema.safeParse(request.invoice).success
    )
      throw new Error('Lengkapi invoice sebelum menyelesaikan Pembelian Barang.');
    const invoiceVersion = request.invoice.updatedAt;
    if (request.invoice.file) await getAttachment(request.invoice.file);
    request = visibleRequest(input.id);
    if (request.revision !== revision || request.invoice?.updatedAt !== invoiceVersion)
      throw new Error('Invoice berubah. Periksa invoice terbaru sebelum menyelesaikan request.');
    if (requireUser(true).id !== user.id)
      throw new Error('Sesi berubah. Buka kembali request untuk melanjutkan.');
  }
  const nextStatus = statusSchema.parse(input.nextStatus);
  if (request.status !== input.expectedStatus)
    throw new Error(
      'Status sudah berubah. Tutup lalu buka kembali form untuk melihat status terbaru.',
    );
  if (!allowedNextStatuses(request.status).includes(nextStatus))
    throw new Error('Perubahan status tidak diizinkan. Pilih tahapan berikutnya yang tersedia.');
  if (input.nextStatus === 'completed' && !request.invoice)
    throw new Error('Lengkapi invoice sebelum menyelesaikan Pembelian Barang.');
  const reason = input.reason?.trim() ?? '';
  if (nextStatus === 'rejected' && !reason)
    throw new Error('Jelaskan alasan penolakan agar Pengaju dapat menindaklanjuti.');
  const updated = {
    ...request,
    status: nextStatus,
    statusHistory: [
      ...request.statusHistory,
      {
        from: request.status,
        to: nextStatus,
        actorId: user.id,
        at: new Date().toISOString(),
        reason,
      },
    ],
  };
  const data = getSnapshot();
  const next = {
    ...data,
    requests: data.requests.map((item) => (item.id === request.id ? updated : item)),
  };
  const research = data.research.find((item) => item.id === request.researchId);
  if (!research || researchUsed(next, research.id).gt(research.allocated))
    throw new Error(
      'Alokasi dana riset tidak mencukupi. Periksa alokasi sebelum menyetujui request.',
    );
  publish(
    notification(
      next,
      request.ownerId,
      request.id,
      `${request.item}: ${statusLabelMap.get(nextStatus)}.${reason ? ` ${reason}` : ''}`,
    ),
  );
}

function ensureRevision(request: DemoRequest, expected?: number) {
  if (expected !== undefined && request.revision !== expected)
    throw new Error('Data sudah berubah. Muat ulang halaman sebelum melanjutkan.');
}
export function replacementBlocked(
  request: Pick<DemoRequest, 'replacements' | 'replacementCases'>,
) {
  return isPurchaseBlocked(request);
}
function replacementRequest(id: string, revision: number) {
  const request = visibleRequest(id);
  if (request.revision !== revision)
    throw new Error('Data sudah berubah. Muat ulang halaman dan periksa penawaran terbaru.');
  if (request.status !== 'approved' && request.status !== 'ordered')
    throw new Error('Penawaran pengganti hanya tersedia setelah disetujui dan sebelum pengiriman.');
  return request;
}
/** Historical fixture operation; live purchase changes must pass API authorization. */
export function proposeReplacement(id: string, expectedRevision: number, input: ReplacementInput) {
  if (import.meta.env.MODE !== 'test')
    throw new Error('Gunakan alur link pengganti melalui server.');
  const actor = requireUser(true);
  const request = replacementRequest(id, expectedRevision);
  if (request.replacements.at(-1)?.status === 'pending')
    throw new Error('Tunggu tanggapan Pengaju sebelum mengirim penawaran lain.');
  const values = replacementInputSchema.parse(input);
  if (
    values.url === request.url &&
    requestTotal({ unitPrice: values.unitPrice, quantity: 1 }).eq(request.unitPrice)
  )
    throw new Error('Ubah tautan atau harga untuk mengirim penawaran pengganti.');
  const proposal: ReplacementProposal = {
    ...values,
    id: crypto.randomUUID(),
    previousUrl: request.url,
    previousUnitPrice: request.unitPrice,
    originStatus: request.status as 'approved' | 'ordered',
    status: 'pending',
    createdBy: actor.id,
    createdAt: new Date().toISOString(),
    respondedBy: null,
    respondedAt: null,
    response: '',
  };
  const data = getSnapshot();
  publish(
    notification(
      {
        ...data,
        requests: data.requests.map((row) =>
          row.id === id ? { ...row, replacements: [...row.replacements, proposal] } : row,
        ),
      },
      request.ownerId,
      id,
      `Penawaran pengganti ${request.item} perlu Anda tinjau.`,
      proposal.id,
    ),
    true,
  );
}
export function respondReplacement(
  id: string,
  expectedRevision: number,
  proposalId: string,
  decision: 'accepted' | 'rejected',
  response = '',
) {
  if (import.meta.env.MODE !== 'test') throw new Error('Gunakan alur review melalui server.');
  const actor = requireUser();
  const request = replacementRequest(id, expectedRevision);
  if (actor.role !== 'pengaju' || actor.id !== request.ownerId)
    throw new Error('Hanya Pengaju pemilik yang dapat menanggapi penawaran.');
  const proposal = request.replacements.at(-1);
  if (!proposal || proposal.id !== proposalId || proposal.status !== 'pending')
    throw new Error('Penawaran ini sudah ditanggapi atau tidak tersedia.');
  if (!['accepted', 'rejected'].includes(decision))
    throw new Error('Pilihan tanggapan tidak valid.');
  if (decision === 'rejected' && !response.trim())
    throw new Error('Jelaskan alasan meminta alternatif lain.');
  if (response.length > 2000) throw new Error('Tanggapan maksimal 2.000 karakter.');
  const updated = {
    ...request,
    ...(decision === 'accepted' ? { url: proposal.url, unitPrice: proposal.unitPrice } : {}),
    replacements: request.replacements.map((item) =>
      item.id === proposalId
        ? {
            ...item,
            status: decision,
            response: response.trim(),
            respondedBy: actor.id,
            respondedAt: new Date().toISOString(),
          }
        : item,
    ),
  };
  const data = getSnapshot();
  const next = { ...data, requests: data.requests.map((row) => (row.id === id ? updated : row)) };
  const research = data.research.find((row) => row.id === request.researchId);
  if (
    decision === 'accepted' &&
    (!research || researchUsed(next, research.id).gt(research.allocated))
  )
    throw new Error(
      'Alokasi tidak mencukupi. Minta Admin memperbarui alokasi; penawaran belum disetujui.',
    );
  publish(
    notification(
      next,
      'demo-admin',
      id,
      `${request.item}: ${decision === 'accepted' ? 'penawaran pengganti disetujui.' : 'Pengaju meminta alternatif lain.'}`,
    ),
    true,
  );
}

export function saveUser(input: UserInput, id?: string) {
  requireUser(true);
  const values = userInputSchema.parse(input);
  const data = getSnapshot();
  const existing = id ? data.users.find((item) => item.id === id) : undefined;
  if (id && !existing) throw new Error('Pengguna tidak ditemukan.');
  const account = demoAccounts.find((item) => item.id === id);
  if (account && (account.email !== values.email || account.role !== values.role))
    throw new Error('Email dan peran akun demo utama tidak dapat diubah.');
  if (
    data.users.some(
      (item) =>
        item.id !== id &&
        (item.email.toLowerCase() === values.email ||
          item.identifier.toLowerCase() === values.identifier.toLowerCase()),
    )
  )
    throw new Error('Email atau NIP/NIM sudah digunakan.');
  if (
    values.researchIds.some((researchId) => !data.research.some((item) => item.id === researchId))
  )
    throw new Error('Jenis riset tidak ditemukan.');
  const user = existing
    ? { ...existing, ...values }
    : { ...values, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
  publish({
    ...data,
    users: existing
      ? data.users.map((item) => (item.id === id ? user : item))
      : [...data.users, user],
  });
  return user.id;
}
export function deleteUser(id: string) {
  requireUser(true);
  const data = getSnapshot();
  if (demoAccounts.some((item) => item.id === id))
    throw new Error('Akun demo utama tidak dapat dihapus.');
  if (data.requests.some((item) => item.ownerId === id))
    throw new Error('Pengguna masih dirujuk oleh request dan tidak dapat dihapus.');
  publish({ ...data, users: data.users.filter((item) => item.id !== id) });
}
export function saveResearch(input: ResearchInput, id?: string) {
  requireUser(true);
  const values = researchInputSchema.parse(input);
  const data = getSnapshot();
  if (id && !data.research.some((item) => item.id === id))
    throw new Error('Jenis riset tidak ditemukan.');
  if (
    data.research.some(
      (item) => item.id !== id && item.name.toLowerCase() === values.name.toLowerCase(),
    )
  )
    throw new Error('Nama jenis riset sudah digunakan.');
  if (id && researchUsed(data, id).gt(values.allocated))
    throw new Error('Alokasi tidak boleh lebih kecil daripada dana yang digunakan.');
  const research = { ...values, id: id ?? crypto.randomUUID() };
  publish({
    ...data,
    research: id
      ? data.research.map((item) => (item.id === id ? research : item))
      : [...data.research, research],
  });
  return research.id;
}
export function deleteResearch(id: string) {
  requireUser(true);
  const data = getSnapshot();
  if (data.rabDocuments.some((doc) => doc.researchId === id))
    throw new Error('Riset masih memiliki dokumen RAB dan tidak dapat dihapus.');
  if (data.requests.some((item) => item.researchId === id))
    throw new Error('Jenis riset masih dirujuk oleh request dan tidak dapat dihapus.');
  if (data.users.some((item) => item.researchIds.includes(id)))
    throw new Error('Jenis riset masih memiliki perwakilan pengguna.');
  publish({ ...data, research: data.research.filter((item) => item.id !== id) });
}
export function markNotificationsRead(ids?: string[]) {
  const user = requireUser();
  const data = getSnapshot();
  publish({
    ...data,
    notifications: data.notifications.map((item) =>
      item.recipientId === user.id && (!ids || ids.includes(item.id))
        ? { ...item, read: true }
        : item,
    ),
  });
}
export function dashboardSummary(data: DemoSnapshot, user: DemoUser) {
  const requests = scopedRequests(data, user);
  return {
    total: requests.length,
    cancelled: requests.filter((item) => item.status === 'cancelled').length,
    approved: requests.filter((item) => item.status === 'approved').length,
    pending: requests.filter((item) => item.status === 'pending_review').length,
    value: requests.reduce(
      (sum, item) => sum.plus(requestTotal(item)),
      requestTotal({ quantity: 0, unitPrice: '0' }),
    ),
  };
}

export function scopedRabs(data: DemoSnapshot, user: DemoUser) {
  return data.rabDocuments.filter(
    (doc) => user.role === 'admin' || (doc.active && user.researchIds.includes(doc.researchId)),
  );
}
export function visibleRab(id: string) {
  const user = requireUser();
  const data = getSnapshot();
  const doc = data.rabDocuments.find((item) => item.id === id);
  const referencedByOwnRequest = data.requests.some(
    (request) => !request.deleted && request.ownerId === user.id && request.rabDocumentId === id,
  );
  if (
    !doc ||
    (user.role !== 'admin' &&
      !(doc.active && user.researchIds.includes(doc.researchId)) &&
      !referencedByOwnRequest)
  )
    throw new Error('RAB tidak ditemukan atau tidak dapat diakses.');
  return doc;
}
export function canManageInvoice(status: RequestStatus) {
  return ['approved', 'ordered', 'in_transit', 'delivered', 'completed'].includes(status);
}
export async function loadInvoiceFile(requestId: string) {
  const request = visibleRequest(requestId);
  if (!request.invoice?.file) throw new Error('Invoice belum memiliki file.');
  if (request.invoice.file.sessionId === 'server') {
    const blob = await downloadInvoiceFileApi(requestId);
    visibleRequest(requestId);
    return blob;
  }
  const blob = await getAttachment(request.invoice.file);
  visibleRequest(requestId);
  return blob;
}
export async function loadRabFile(documentId: string) {
  const doc = visibleRab(documentId);
  const blob =
    doc.sourceKind === 'demo'
      ? new Blob([demoRabCsv(doc.items)], { type: 'text/csv' })
      : doc.server
        ? await downloadRabFileApi(doc.id)
        : doc.source
          ? await getAttachment(doc.source)
          : (() => {
              throw new Error('File sumber belum tersedia.');
            })();
  visibleRab(documentId);
  return blob;
}
export async function saveInvoice(input: {
  requestId: string;
  file?: File | undefined;
  url: string;
  expectedUpdatedAt: string | null;
  expectedRevision?: number;
  number: string;
  amount: string;
  invoiceDate: string;
}) {
  const actor = requireUser(true);
  const original = visibleRequest(input.requestId);
  ensureRevision(original, input.expectedRevision);
  if (!canManageInvoice(original.status))
    throw new Error('Invoice dapat ditambahkan setelah request disetujui.');
  const metadata = invoiceInputSchema.safeParse(input);
  if (!metadata.success)
    throw new Error(metadata.error.issues[0]?.message ?? 'Lengkapi nominal dan tanggal invoice.');
  let stored: AttachmentRef | null = null;
  try {
    if (input.file)
      stored = await putAttachment(input.file, await validateFile(input.file, 'invoice'), actor.id);
    const user = requireUser(true);
    const request = visibleRequest(input.requestId);
    if (
      request.revision !== original.revision ||
      user.id !== actor.id ||
      !canManageInvoice(request.status)
    )
      throw new Error('Sesi atau status berubah. Buka kembali request.');
    if ((request.invoice?.updatedAt ?? null) !== input.expectedUpdatedAt)
      throw new Error('Invoice sudah berubah. Buka kembali dokumen terbaru.');
    const parsedInvoice = invoiceSchema.safeParse({
      ...metadata.data,
      file: stored ?? request.invoice?.file ?? null,
      url: input.url,
      updatedAt: new Date(
        Math.max(Date.now(), request.invoice ? Date.parse(request.invoice.updatedAt) + 1 : 0),
      ).toISOString(),
      updatedBy: user.id,
    });
    if (!parsedInvoice.success)
      throw new Error(
        parsedInvoice.error.issues[0]?.message ?? 'Periksa file atau tautan invoice.',
      );
    const invoice = parsedInvoice.data;
    const data = getSnapshot();
    publish(
      notification(
        {
          ...data,
          requests: data.requests.map((item) =>
            item.id === request.id ? { ...item, invoice } : item,
          ),
        },
        request.ownerId,
        request.id,
        `Invoice ${request.item} tersedia untuk dilihat.`,
      ),
      true,
    );
    if (stored && request.invoice?.file)
      void removeAttachment(request.invoice.file).catch(() => {
        /* A failed cleanup must not undo a committed invoice. */
      });
  } catch (cause) {
    if (stored) await removeAttachment(stored).catch(() => undefined);
    throw cause;
  }
}
function formatAllocatedDecimal(value: Decimal): string {
  return value
    .toDecimalPlaces(2)
    .toFixed(2)
    .replace(/\.00$/, '')
    .replace(/(\.\d)0$/, '$1');
}

export async function importRab(input: {
  researchId: string;
  name: string;
  file: File;
  items: RabItemInput[];
}) {
  const actor = requireUser(true);
  await validateFile(input.file, 'rab');
  const doc = await createRabApi(input);
  if (currentUser()?.id !== actor.id) throw new Error('Sesi berubah. Muat ulang data RAB.');
  const data = getSnapshot();
  const rabTotal = doc.items.reduce(
    (sum, item) => sum.plus(requestTotal(item)),
    new Decimal(0),
  );
  publish(
    {
      ...data,
      research: data.research.map((entry) =>
        entry.id === doc.researchId
          ? {
              ...entry,
              allocated: formatAllocatedDecimal(new Decimal(entry.allocated).plus(rabTotal)),
            }
          : entry,
      ),
      rabDocuments: [
        ...data.rabDocuments
          .filter((existing) => existing.id !== doc.id && existing.id !== doc.legacyDocumentId)
          .map((existing) =>
            doc.active && existing.researchId === doc.researchId
              ? { ...existing, active: false }
              : existing,
          ),
        doc,
      ],
    },
    false,
    true,
  );
  return doc.id;
}

/**
 * Menyimpan data Pembelian Barang hasil impor (misal CSV/Excel) ke dalam store lokal.
 */
export function importRequestsToStore(payload: ImportRequestsPayload): ImportRequestsResult {
  const actor = requireUser(true);
  const data = getSnapshot();
  const research = data.research.find((item) => item.id === payload.researchId);
  if (!research) {
    throw new Error('Jenis riset tujuan tidak ditemukan. Tambahkan jenis riset terlebih dahulu.');
  }

  const representative = data.users.find(
    (user) => user.role === 'pengaju' && user.researchIds.includes(payload.researchId),
  );
  const resolvedOwnerId =
    payload.ownerId !== undefined ? payload.ownerId : (representative?.id ?? null);

  const sourceLabel = payload.sourceName
    ? `Diimpor dari ${payload.sourceName}.`
    : 'Diimpor dari data historis.';
  let importTotal = new Decimal(0);
  let completedCount = 0;

  const newRequests: DemoRequest[] = payload.rows.map((row, index) => {
    const total = new Decimal(row.unitPrice).times(row.quantity);
    importTotal = importTotal.plus(total);
    if (row.completed) completedCount++;

    const createdAt = new Date(Date.parse(`${row.date}T05:00:00.000Z`) + index).toISOString();
    const notes = [sourceLabel, row.notes].filter(Boolean).join('\n');
    const id = `import-${Date.now()}-${index}-${crypto.randomUUID().slice(0, 8)}`;

    const request: DemoRequest = {
      id,
      ownerId: resolvedOwnerId,
      researchId: payload.researchId,
      item: row.item,
      unit: 'unit',
      quantity: row.quantity,
      unitPrice: row.unitPrice,
      requiredDate: row.date,
      url: row.url ?? '',
      notes,
      status: row.completed ? 'completed' : 'pending_review',
      submissionStatus: 'not_submitted',
      createdAt,
      deleted: false,
      revision: 0,
      rabDocumentId: null,
      rabItemId: null,
      invoice: row.completed
        ? {
            number: null,
            amount: row.invoiceAmount ?? total.toFixed(),
            invoiceDate: row.date,
            file: null,
            url: row.invoiceUrl ?? '',
            updatedAt: createdAt,
            updatedBy: actor.id,
          }
        : null,
      fulfillment: null,
      statusHistory: row.completed
        ? [
            {
              from: 'pending_review',
              to: 'completed',
              actorId: actor.id,
              at: createdAt,
              reason: sourceLabel,
            },
          ]
        : [],
      replacements: [],
    };
    return request;
  });

  const nextSnapshot: DemoSnapshot = {
    ...data,
    requests: [...newRequests, ...data.requests],
  };

  const warnings: string[] = [];
  const used = researchUsed(nextSnapshot, research.id);
  if (used.gt(research.allocated)) {
    warnings.push(
      `Komitmen riset ${research.name} kini ${formatMoney(used)} dan melebihi alokasi ${formatMoney(research.allocated)}. Perbarui alokasi riset bila diperlukan.`,
    );
  }

  publish(nextSnapshot, false, true);

  return {
    created: newRequests.length,
    completed: completedCount,
    pending: newRequests.length - completedCount,
    total: importTotal.toFixed(),
    warnings,
  };
}
