import { clientEnvironment } from './environment';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const unauthorizedListeners = new Set<() => void>();
let sessionVersion = 0;
export function advanceApiSession() {
  sessionVersion++;
}
export function onUnauthorized(listener: () => void) {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (typeof payload === 'object' && payload !== null && 'message' in payload) {
    const message = payload.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (Array.isArray(message) && typeof message[0] === 'string') return message[0];
  }
  return fallback;
}

async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const requestSession = sessionVersion;
  const base = clientEnvironment.apiBaseUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${base}${normalizedPath}`, window.location.origin);
  const headers = new Headers(init?.headers);
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');
  if (typeof init?.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const timeout = AbortSignal.timeout(15_000);
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  let response: Response;
  try {
    response = await fetch(url, { ...init, headers, credentials: 'include', signal });
  } catch (cause) {
    if (timeout.aborted || (cause instanceof DOMException && cause.name === 'TimeoutError')) {
      throw new ApiError(0, 'Server terlalu lama merespons. Silakan coba lagi.');
    }
    if (init?.signal?.aborted) throw new ApiError(0, 'Permintaan dibatalkan.');
    throw new ApiError(0, 'Tidak dapat terhubung ke server API. Pastikan backend sedang berjalan.');
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      requestSession === sessionVersion &&
      !normalizedPath.startsWith('/auth/')
    ) {
      unauthorizedListeners.forEach((listener) => listener());
    }
    const payload: unknown = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      extractErrorMessage(payload, `Permintaan gagal (${String(response.status)}).`),
    );
  }
  return response;
}

export async function apiRequest<TResponse>(path: string, init?: RequestInit): Promise<TResponse> {
  const response = await apiFetch(path, init);
  if (response.status === 204) return undefined as TResponse;
  if (!(response.headers.get('content-type') ?? '').includes('json')) {
    throw new ApiError(502, 'Respons server API tidak valid. Silakan coba lagi.');
  }
  try {
    return (await response.json()) as TResponse;
  } catch {
    throw new ApiError(502, 'Respons server API tidak valid. Silakan coba lagi.');
  }
}

export async function apiBlob(path: string, init?: RequestInit): Promise<Blob> {
  const response = await apiFetch(path, init);
  return response.blob();
}
