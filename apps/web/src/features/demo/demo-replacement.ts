import type { DemoRequest, DemoSnapshot, ReplacementProposal } from './model';

export const DEMO_REPLACEMENT_REQUEST = 'request-23';
export function demoReplacement(request: DemoRequest, at: string): ReplacementProposal {
  return {
    id: 'demo-replacement-rak-perangkat',
    previousUrl: request.url,
    previousUnitPrice: request.unitPrice,
    url: 'https://example.com/stas-rg/rak-perangkat-alternatif',
    unitPrice: '4900000',
    reason:
      'Contoh penawaran Admin: stok barang sebelumnya habis. Alternatif memiliki ukuran yang sama dan garansi resmi; periksa tautan serta harga sebelum menyetujui.',
    originStatus: 'approved',
    status: 'pending',
    createdBy: 'demo-admin',
    createdAt: at,
    respondedBy: null,
    respondedAt: null,
    response: '',
  };
}
export function demoReplacementNotice(
  request: DemoRequest,
  proposal: ReplacementProposal,
): DemoSnapshot['notifications'][number] {
  if (!request.ownerId) throw new Error('Fixture penawaran memerlukan Pengaju.');
  return {
    id: 'notice-demo-replacement',
    recipientId: request.ownerId,
    requestId: request.id,
    kind: 'replacement',
    proposalId: proposal.id,
    message: `Contoh penawaran pengganti ${request.item} perlu Anda tinjau.`,
    read: false,
    createdAt: proposal.createdAt,
  };
}
