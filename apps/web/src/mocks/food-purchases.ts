import { http, HttpResponse } from 'msw';
import { clientEnvironment } from '@/lib/environment';
import { foodPolicy, makeFoodDetail, toFoodSummary } from '@/features/food-purchases/fixtures';
import { computeTotals, validateSchedule } from '@/features/food-purchases/rules';
import {
  MAX_PDF_BYTES,
  foodClosingSchema,
  foodPurchasePayloadSchema,
  foodStatusInputSchema,
} from '@/features/food-purchases/schema';
import type { FoodPurchaseDetail, FoodPurchasePayload } from '@/features/food-purchases/schema';

// Server tiruan untuk Pembelian Makanan. Dipakai selama backend belum ada dan dibuang saat
// backend tersambung (kontrak: docs/backend/FOOD-PURCHASE-CONTRACT.md). Peran dan identitas
// diambil dari sesi nyata lewat /auth/me; data awal bertanda 'self' dianggap milik pengaju yang sedang login.

interface Actor {
  id: string;
  name: string;
  role: 'admin' | 'pengaju';
}
interface MockRecord {
  ownerId: string;
  detail: FoodPurchaseDetail;
}

const SELF = 'self';
const SAMPLE_OWNER = { id: 'mock-self', name: 'Pengaju Contoh' };
const OTHER_OWNER = { id: 'mock-other', name: 'Rina Putri' };
const now = () => new Date().toISOString();
const names = (count: number) =>
  Array.from({ length: count }, (_, index) => `Peserta ${index + 1}`);

function seedRecords(): MockRecord[] {
  const project = [{ id: 'mock-research', name: 'Smart Vest' }];
  const entry = (status: FoodPurchaseDetail['status'], reason: string | null = null) => ({
    status,
    actorName: 'Admin Contoh',
    at: '2026-12-10T05:00:00.000Z',
    reason,
  });
  return [
    {
      ownerId: SELF,
      detail: makeFoodDetail({
        id: 'food-1',
        owner: SAMPLE_OWNER,
        projects: project,
        agenda:
          'Rapat koordinasi implementasi sistem sensor tekanan terintegrasi lintas-laboratorium-dan-mitra-industri',
        participants: ['Ani Lestari', 'Budi Santoso', 'Citra Dewi'],
      }),
    },
    {
      ownerId: SELF,
      detail: makeFoodDetail({
        id: 'food-2',
        owner: SAMPLE_OWNER,
        projects: project,
        category: 'overtime',
        agenda: 'Pengujian lapangan akhir pekan',
        eventDate: '2026-12-12',
        startTime: '08:00',
        endTime: '15:00',
        participants: names(40),
        mealCount: 40,
        snackCount: 40,
        mealTotal: '1200000.00',
        snackTotal: '600000.00',
        grandTotal: '1800000.00',
        paymentMethod: 'reimburse',
        bankName: 'BCA',
        accountNumber: '0123456789',
        accountHolder: 'Pengaju Contoh',
        menuDetail: null,
        status: 'approved',
        revision: 1,
        history: [
          {
            status: 'pending_review',
            actorName: 'Pengaju Contoh',
            at: '2026-12-09T03:00:00.000Z',
            reason: null,
          },
          entry('approved'),
        ],
      }),
    },
    {
      ownerId: SELF,
      detail: makeFoodDetail({
        id: 'food-3',
        owner: SAMPLE_OWNER,
        projects: project,
        category: 'testing_reporting',
        agenda: 'Pengujian prototipe rompi cerdas',
        eventDate: '2026-12-10',
        startTime: '09:00',
        endTime: '13:00',
        participants: names(5),
        mealCount: 5,
        snackCount: 5,
        mealTotal: '150000.00',
        snackTotal: '75000.00',
        grandTotal: '225000.00',
        invoiceUrl: 'https://1drv.ms/f/contoh-invoice',
        documentation: {
          fileName: 'dokumentasi.pdf',
          size: 482113,
          uploadedAt: '2026-12-11T04:00:00.000Z',
        },
        status: 'completed',
        revision: 3,
        history: [
          {
            status: 'pending_review',
            actorName: 'Pengaju Contoh',
            at: '2026-12-07T03:00:00.000Z',
            reason: null,
          },
          entry('approved'),
          { ...entry('completed'), at: '2026-12-12T02:00:00.000Z' },
        ],
      }),
    },
    {
      ownerId: SELF,
      detail: makeFoodDetail({
        id: 'food-4',
        owner: SAMPLE_OWNER,
        projects: project,
        agenda: 'Rapat evaluasi bulanan',
        eventDate: '2026-12-09',
        startTime: '14:00',
        endTime: '15:30',
        status: 'rejected',
        rejectionReason: 'Anggaran pagu bulan ini sudah habis.',
        revision: 1,
        history: [
          {
            status: 'pending_review',
            actorName: 'Pengaju Contoh',
            at: '2026-12-08T03:00:00.000Z',
            reason: null,
          },
          entry('rejected', 'Anggaran pagu bulan ini sudah habis.'),
        ],
      }),
    },
    {
      ownerId: SELF,
      detail: makeFoodDetail({
        id: 'food-5',
        owner: SAMPLE_OWNER,
        projects: project,
        agenda: 'Rapat persiapan demo',
        eventDate: '2026-12-08',
        status: 'cancelled',
        revision: 1,
        history: [
          {
            status: 'pending_review',
            actorName: 'Pengaju Contoh',
            at: '2026-12-07T03:00:00.000Z',
            reason: null,
          },
          {
            status: 'cancelled',
            actorName: 'Pengaju Contoh',
            at: '2026-12-07T05:00:00.000Z',
            reason: null,
          },
        ],
      }),
    },
    {
      ownerId: OTHER_OWNER.id,
      detail: makeFoodDetail({
        id: 'food-6',
        owner: OTHER_OWNER,
        projects: [{ id: 'mock-research-2', name: 'E-Sniffer' }],
        agenda: 'Rapat sinkronisasi tim E-Sniffer',
        picName: 'Rina Putri',
        participants: names(8),
        mealCount: 8,
        snackCount: 8,
        mealTotal: '240000.00',
        snackTotal: '120000.00',
        grandTotal: '360000.00',
        history: [
          {
            status: 'pending_review',
            actorName: 'Rina Putri',
            at: '2026-12-16T02:00:00.000Z',
            reason: null,
          },
        ],
      }),
    },
  ];
}

let records = seedRecords();
let uploaded = new Map<string, Blob>();
let counter = 100;
export function resetFoodPurchaseMocks() {
  records = seedRecords();
  uploaded = new Map();
  counter = 100;
}

const apiUrl = (path: string) =>
  new URL(`${clientEnvironment.apiBaseUrl.replace(/\/+$/, '')}${path}`, globalThis.location.origin);

async function currentActor(): Promise<Actor | null> {
  const response = await fetch(apiUrl('/auth/me'), { credentials: 'include' });
  if (!response.ok) return null;
  const body = (await response.json()) as { data: { user: Actor } };
  return body.data.user;
}

async function researchNames(): Promise<Map<string, string>> {
  const response = await fetch(apiUrl('/research-types'), { credentials: 'include' });
  if (!response.ok) return new Map();
  const body = (await response.json()) as { data: Array<{ id: string; name: string }> };
  return new Map(body.data.map((item) => [item.id, item.name]));
}

const fail = (status: number, message: string) => HttpResponse.json({ message }, { status });
const STALE = 'Data sudah berubah. Muat ulang halaman untuk melihat versi terbaru.';

function present(record: MockRecord, actor: Actor): FoodPurchaseDetail {
  if (record.ownerId !== SELF || actor.role !== 'pengaju') return record.detail;
  const owner = { id: actor.id, name: actor.name };
  return {
    ...record.detail,
    owner,
    picName: record.detail.picName === 'Pengaju Demo' ? actor.name : record.detail.picName,
    history: record.detail.history.map((item) =>
      item.actorName === SAMPLE_OWNER.name ? { ...item, actorName: actor.name } : item,
    ),
  };
}

const canSee = (record: MockRecord, actor: Actor) =>
  actor.role === 'admin' || record.ownerId === SELF || record.ownerId === actor.id;

type Handler = (context: {
  actor: Actor;
  request: Request;
  params: Record<string, string | readonly string[] | undefined>;
}) => Promise<Response> | Response;

function guarded(handler: Handler) {
  return async ({ request, params }: Parameters<Parameters<typeof http.get>[1]>[0]) => {
    const actor = await currentActor();
    if (!actor) return fail(401, 'Sesi tidak ditemukan.');
    return handler({ actor, request, params });
  };
}

function findVisible(params: Record<string, unknown>, actor: Actor) {
  const record = records.find((item) => item.detail.id === params.id);
  return record && canSee(record, actor) ? record : null;
}

function save(
  record: MockRecord,
  changes: Partial<FoodPurchaseDetail>,
  actor: Actor,
  reason?: string,
) {
  const status = changes.status ?? record.detail.status;
  const history =
    changes.status && changes.status !== record.detail.status
      ? [
          ...record.detail.history,
          { status, actorName: actor.name, at: now(), reason: reason ?? null },
        ]
      : record.detail.history;
  record.detail = {
    ...record.detail,
    ...changes,
    history,
    revision: record.detail.revision + 1,
  };
  return record.detail;
}

function applyPayload(payload: FoodPurchasePayload, projects: Map<string, string>) {
  const totals = computeTotals(payload, foodPolicy);
  return {
    projects: payload.researchIds.map((id) => ({ id, name: projects.get(id) ?? id })),
    otherProjectName: payload.otherProjectName || null,
    picName: payload.picName,
    picPhone: payload.picPhone,
    category: payload.category,
    categoryOther: payload.categoryOther || null,
    agenda: payload.agenda,
    eventDate: payload.eventDate,
    startTime: payload.startTime,
    endTime: payload.endTime,
    participants: payload.participants,
    mealCount: payload.mealCount,
    snackCount: payload.snackCount,
    mealRate: foodPolicy.mealRate,
    snackRate: foodPolicy.snackRate,
    ...totals,
    paymentMethod: payload.paymentMethod,
    bankName: payload.paymentMethod === 'reimburse' ? payload.bankName : null,
    accountNumber: payload.paymentMethod === 'reimburse' ? payload.accountNumber : null,
    accountHolder: payload.paymentMethod === 'reimburse' ? payload.accountHolder : null,
    menuDetail: payload.paymentMethod === 'admin_purchase' ? payload.menuDetail : null,
    notes: payload.notes,
    invoiceUrl: payload.invoiceUrl,
  } satisfies Partial<FoodPurchaseDetail>;
}

// Mengembalikan pesan galat bila payload tidak lolos kebijakan server.
function payloadProblem(raw: unknown): { payload: FoodPurchasePayload } | { message: string } {
  const parsed = foodPurchasePayloadSchema.safeParse(raw);
  if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? 'Data tidak valid.' };
  const payload = parsed.data;
  const violation = validateSchedule(payload, foodPolicy);
  if (violation) return { message: violation.message };
  if (
    payload.mealCount > payload.participants.length ||
    payload.snackCount > payload.participants.length
  ) {
    return { message: 'Jumlah pagu tidak boleh melebihi jumlah peserta.' };
  }
  return { payload };
}

const PDF_BYTES =
  '%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 144]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF';

export const foodPurchaseHandlers = [
  http.get(
    '*/api/v1/food-purchases/policy',
    guarded(() => HttpResponse.json({ data: foodPolicy })),
  ),

  http.get(
    '*/api/v1/food-purchases',
    guarded(({ actor }) => {
      const visible = records.filter((record) => canSee(record, actor));
      return HttpResponse.json({
        data: visible.map((record) => toFoodSummary(present(record, actor))),
        meta: { total: visible.length },
      });
    }),
  ),

  http.get(
    '*/api/v1/food-purchases/:id',
    guarded(({ actor, params }) => {
      const record = findVisible(params, actor);
      return record
        ? HttpResponse.json({ data: present(record, actor) })
        : fail(404, 'Pengajuan tidak ditemukan.');
    }),
  ),

  http.post(
    '*/api/v1/food-purchases',
    guarded(async ({ actor, request }) => {
      if (actor.role !== 'pengaju') return fail(403, 'Hanya Pengaju yang dapat membuat pengajuan.');
      const checked = payloadProblem(await request.json());
      if ('message' in checked) return fail(400, checked.message);
      counter += 1;
      const detail = makeFoodDetail({
        id: `food-${String(counter)}`,
        owner: { id: actor.id, name: actor.name },
        ...applyPayload(checked.payload, await researchNames()),
        documentation: null,
        rejectionReason: null,
        status: 'pending_review',
        revision: 0,
        createdAt: now(),
        history: [{ status: 'pending_review', actorName: actor.name, at: now(), reason: null }],
      });
      records.unshift({ ownerId: actor.id, detail });
      return HttpResponse.json({ data: detail }, { status: 201 });
    }),
  ),

  http.patch(
    '*/api/v1/food-purchases/:id/invoice-link',
    guarded(async ({ actor, request, params }) => {
      const record = findVisible(params, actor);
      if (!record) return fail(404, 'Pengajuan tidak ditemukan.');
      if (actor.role !== 'pengaju') return fail(403, 'Hanya Pengaju yang mengisi link invoice.');
      const body = (await request.json()) as { revision?: number; invoiceUrl?: string };
      if (body.revision !== record.detail.revision) return fail(409, STALE);
      if (!['pending_review', 'approved'].includes(record.detail.status)) {
        return fail(
          409,
          'Link invoice hanya dapat diubah saat menunggu persetujuan atau disetujui.',
        );
      }
      const parsed = foodClosingSchema.safeParse({ invoiceUrl: body.invoiceUrl });
      if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? 'Link tidak valid.');
      return HttpResponse.json({
        data: save(record, { invoiceUrl: parsed.data.invoiceUrl }, actor),
      });
    }),
  ),

  http.patch(
    '*/api/v1/food-purchases/:id',
    guarded(async ({ actor, request, params }) => {
      const record = findVisible(params, actor);
      if (!record) return fail(404, 'Pengajuan tidak ditemukan.');
      if (actor.role !== 'pengaju')
        return fail(403, 'Hanya Pengaju yang dapat mengedit pengajuan.');
      const { revision, ...rest } = (await request.json()) as { revision?: number };
      if (revision !== record.detail.revision) return fail(409, STALE);
      if (record.detail.status !== 'pending_review') {
        return fail(409, 'Pengajuan hanya dapat diedit saat menunggu persetujuan.');
      }
      const checked = payloadProblem(rest);
      if ('message' in checked) return fail(400, checked.message);
      return HttpResponse.json({
        data: save(record, applyPayload(checked.payload, await researchNames()), actor),
      });
    }),
  ),

  http.post(
    '*/api/v1/food-purchases/:id/cancel',
    guarded(async ({ actor, request, params }) => {
      const record = findVisible(params, actor);
      if (!record) return fail(404, 'Pengajuan tidak ditemukan.');
      if (actor.role !== 'pengaju')
        return fail(403, 'Hanya Pengaju yang dapat membatalkan pengajuan.');
      const body = (await request.json()) as { revision?: number };
      if (body.revision !== record.detail.revision) return fail(409, STALE);
      if (record.detail.status !== 'pending_review') {
        return fail(409, 'Hanya pengajuan yang menunggu persetujuan yang dapat dibatalkan.');
      }
      return HttpResponse.json({ data: save(record, { status: 'cancelled' }, actor) });
    }),
  ),

  http.post(
    '*/api/v1/food-purchases/:id/status',
    guarded(async ({ actor, request, params }) => {
      const record = findVisible(params, actor);
      if (!record) return fail(404, 'Pengajuan tidak ditemukan.');
      if (actor.role !== 'admin') return fail(403, 'Hanya Admin yang dapat mengubah status.');
      const body = (await request.json()) as Record<string, unknown>;
      const parsed = foodStatusInputSchema.safeParse({ reason: '', ...body });
      if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? 'Data tidak valid.');
      const { status, reason, revision } = parsed.data;
      if (revision !== record.detail.revision) return fail(409, STALE);
      const allowed: Record<string, string[]> = {
        pending_review: ['approved', 'rejected'],
        approved: ['completed'],
      };
      if (!allowed[record.detail.status]?.includes(status)) {
        return fail(409, 'Perubahan status ini tidak diizinkan dari tahap sekarang.');
      }
      if (status === 'completed' && (!record.detail.invoiceUrl || !record.detail.documentation)) {
        return fail(400, 'Link invoice dan dokumentasi harus lengkap sebelum diselesaikan.');
      }
      return HttpResponse.json({
        data: save(
          record,
          { status, rejectionReason: status === 'rejected' ? reason : null },
          actor,
          reason || undefined,
        ),
      });
    }),
  ),

  http.put(
    '*/api/v1/food-purchases/:id/documentation',
    guarded(async ({ actor, request, params }) => {
      const record = findVisible(params, actor);
      if (!record) return fail(404, 'Pengajuan tidak ditemukan.');
      if (actor.role !== 'pengaju') return fail(403, 'Hanya Pengaju yang mengunggah dokumentasi.');
      if (!['pending_review', 'approved'].includes(record.detail.status)) {
        return fail(
          409,
          'Dokumentasi hanya dapat diunggah saat menunggu persetujuan atau disetujui.',
        );
      }
      const file = (await request.formData()).get('file');
      if (!(file instanceof Blob)) return fail(400, 'File dokumentasi wajib diunggah.');
      if (file.type !== 'application/pdf') return fail(400, 'Dokumentasi harus berupa file PDF.');
      if (file.size > MAX_PDF_BYTES) return fail(400, 'Ukuran PDF maksimal 10 MB.');
      uploaded.set(record.detail.id, file);
      const fileName = file instanceof File ? file.name : 'dokumentasi.pdf';
      return HttpResponse.json({
        data: save(
          record,
          { documentation: { fileName, size: file.size, uploadedAt: now() } },
          actor,
        ),
      });
    }),
  ),

  http.get(
    '*/api/v1/food-purchases/:id/documentation',
    guarded(({ actor, params }) => {
      const record = findVisible(params, actor);
      if (!record?.detail.documentation) return fail(404, 'Dokumentasi belum diunggah.');
      return new HttpResponse(uploaded.get(record.detail.id) ?? new Blob([PDF_BYTES]), {
        headers: { 'Content-Type': 'application/pdf' },
      });
    }),
  ),
];
