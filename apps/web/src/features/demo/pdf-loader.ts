import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { fileBytes } from './attachment-db';

const resolvedWorkerUrl = workerUrl.includes('?') ? `${workerUrl}&v=2` : `${workerUrl}?v=2`;

export async function openPdf(file: Blob) {
  const pdf = await import('pdfjs-dist');
  pdf.GlobalWorkerOptions.workerSrc = resolvedWorkerUrl;
  return pdf.getDocument({ data: new Uint8Array(await fileBytes(file)) }).promise;
}
